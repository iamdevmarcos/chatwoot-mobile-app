import axios from 'axios';

import { apiService } from '@/services/APIService';
import { md5HexToBase64, uploadFileToStorage } from '@/utils/directUpload';
import type { AttachmentFile } from '@/store/conversation/conversationTypes';

jest.mock('@/services/APIService', () => ({
  apiService: { post: jest.fn() },
}));

jest.mock('react-native-blob-util', () => ({
  fs: {
    stat: jest.fn(),
    hash: jest.fn(),
  },
}));

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  copyAsync: jest.fn(),
  deleteAsync: jest.fn(),
  uploadAsync: jest.fn(),
  FileSystemUploadType: { BINARY_CONTENT: 0 },
  FileSystemSessionType: { FOREGROUND: 1 },
}));

const ReactNativeBlobUtil = jest.requireMock('react-native-blob-util') as {
  fs: { stat: jest.Mock; hash: jest.Mock };
};

const FileSystem = jest.requireMock('expo-file-system/legacy') as {
  copyAsync: jest.Mock;
  deleteAsync: jest.Mock;
  uploadAsync: jest.Mock;
};

const file: AttachmentFile = {
  uri: 'file:///cache/photo.jpg',
  type: 'image/jpeg',
  fileName: 'photo.jpg',
};

describe('md5HexToBase64', () => {
  it('matches the checksum ActiveStorage expects', () => {
    expect(md5HexToBase64('d41d8cd98f00b204e9800998ecf8427e')).toBe('1B2M2Y8AsgTpgAmY7PhCfg==');
  });

  it('rejects a checksum that is not a hex digest', () => {
    expect(() => md5HexToBase64('not-a-digest')).toThrow('Não foi possível enviar o arquivo.');
  });
});

describe('uploadFileToStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    ReactNativeBlobUtil.fs.stat.mockResolvedValue({ size: 1200 });
    ReactNativeBlobUtil.fs.hash.mockResolvedValue('d41d8cd98f00b204e9800998ecf8427e');
    FileSystem.copyAsync.mockResolvedValue(undefined);
    FileSystem.deleteAsync.mockResolvedValue(undefined);
  });

  it('asks the api for an upload url and puts the file there', async () => {
    (apiService.post as jest.Mock).mockResolvedValue({
      data: {
        signed_id: 'signed-id',
        direct_upload: {
          url: 'https://storage.example/upload',
          headers: { 'Content-MD5': '1B2M2Y8AsgTpgAmY7PhCfg==' },
        },
      },
    });
    FileSystem.uploadAsync.mockResolvedValue({ status: 200 });

    await expect(uploadFileToStorage(4, file)).resolves.toBe('signed-id');

    expect(apiService.post).toHaveBeenCalledWith('conversations/4/direct_uploads', {
      blob: {
        filename: 'photo.jpg',
        byte_size: 1200,
        checksum: '1B2M2Y8AsgTpgAmY7PhCfg==',
        content_type: 'image/jpeg',
      },
    });
    expect(FileSystem.uploadAsync).toHaveBeenCalledWith(
      'https://storage.example/upload',
      'file:///cache/photo.jpg',
      expect.objectContaining({
        httpMethod: 'PUT',
        headers: { 'Content-MD5': '1B2M2Y8AsgTpgAmY7PhCfg==' },
      }),
    );
  });

  it('copies a content uri before uploading and removes the copy', async () => {
    (apiService.post as jest.Mock).mockResolvedValue({
      data: {
        signed_id: 'signed-id',
        direct_upload: { url: 'https://storage.example/upload', headers: {} },
      },
    });
    FileSystem.uploadAsync.mockResolvedValue({ status: 200 });

    await uploadFileToStorage(4, { ...file, uri: 'content://media/photo' });

    expect(FileSystem.copyAsync).toHaveBeenCalledWith({
      from: 'content://media/photo',
      to: expect.stringMatching(/^file:\/\/\/cache\/direct-upload-\d+$/),
    });
    expect(ReactNativeBlobUtil.fs.stat).toHaveBeenCalledWith(
      expect.stringMatching(/^\/cache\/direct-upload-\d+$/),
    );
    expect(FileSystem.deleteAsync).toHaveBeenCalledWith(
      expect.stringMatching(/^file:\/\/\/cache\/direct-upload-\d+$/),
      { idempotent: true },
    );
  });

  it('fails the message when storage rejects the upload', async () => {
    (apiService.post as jest.Mock).mockResolvedValue({
      data: {
        signed_id: 'signed-id',
        direct_upload: { url: 'https://storage.example/upload', headers: {} },
      },
    });
    FileSystem.uploadAsync.mockResolvedValue({ status: 403 });

    await expect(uploadFileToStorage(4, file)).rejects.toMatchObject({
      response: { data: { errors: ['Não foi possível enviar o arquivo.'] } },
    });
  });

  it('treats a dropped connection as a transport error', async () => {
    (apiService.post as jest.Mock).mockResolvedValue({
      data: {
        signed_id: 'signed-id',
        direct_upload: { url: 'https://storage.example/upload', headers: {} },
      },
    });
    FileSystem.uploadAsync.mockRejectedValue(new Error('Unable to resolve host'));

    await expect(uploadFileToStorage(4, file)).rejects.toBeInstanceOf(axios.AxiosError);
  });

  it('does not pretend the phone is offline when the file cannot be read', async () => {
    (apiService.post as jest.Mock).mockResolvedValue({
      data: {
        signed_id: 'signed-id',
        direct_upload: { url: 'https://storage.example/upload', headers: {} },
      },
    });
    FileSystem.uploadAsync.mockRejectedValue(new Error('File does not exist'));

    await expect(uploadFileToStorage(4, file)).rejects.toMatchObject({
      response: { data: { errors: ['Não foi possível enviar o arquivo.'] } },
    });
    await expect(uploadFileToStorage(4, file)).rejects.not.toBeInstanceOf(axios.AxiosError);
  });
});
