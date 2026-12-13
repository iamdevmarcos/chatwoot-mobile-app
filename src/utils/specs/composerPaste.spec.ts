import { MAXIMUM_FILE_UPLOAD_SIZE } from '@/constants';

import { importPastedItems } from '../composerPaste';

const ONE_MEGABYTE = 1024 * 1024;

describe('importPastedItems', () => {
  it('turns a pasted image, video and document into attachments', () => {
    const result = importPastedItems(
      [
        {
          uri: 'file:///tmp/foto.jpg',
          mimeType: 'image/jpeg',
          fileName: 'foto.jpg',
          fileSize: ONE_MEGABYTE,
        },
        {
          uri: 'file:///tmp/clip.mp4',
          mimeType: 'video/mp4',
          fileName: 'clip.mp4',
          fileSize: 4 * ONE_MEGABYTE,
        },
        {
          uri: 'file:///tmp/contrato.pdf',
          mimeType: 'application/pdf',
          fileName: 'contrato.pdf',
          fileSize: 200_000,
        },
      ],
      MAXIMUM_FILE_UPLOAD_SIZE,
    );

    expect(result.status).toBe('accepted');
    if (result.status !== 'accepted') {
      return;
    }
    expect(result.assets).toEqual([
      {
        uri: 'file:///tmp/foto.jpg',
        type: 'image/jpeg',
        fileName: 'foto.jpg',
        fileSize: ONE_MEGABYTE,
      },
      {
        uri: 'file:///tmp/clip.mp4',
        type: 'video/mp4',
        fileName: 'clip.mp4',
        fileSize: 4 * ONE_MEGABYTE,
      },
      {
        uri: 'file:///tmp/contrato.pdf',
        type: 'application/pdf',
        fileName: 'contrato.pdf',
        fileSize: 200_000,
      },
    ]);
  });

  it('rejects a paste that is over the upload limit', () => {
    const result = importPastedItems(
      [
        {
          uri: 'file:///tmp/grande.mp4',
          mimeType: 'video/mp4',
          fileName: 'grande.mp4',
          fileSize: (MAXIMUM_FILE_UPLOAD_SIZE + 1) * ONE_MEGABYTE,
        },
      ],
      MAXIMUM_FILE_UPLOAD_SIZE,
    );

    expect(result).toEqual({ status: 'too-large' });
  });

  it('ignores a paste entry without a file', () => {
    const result = importPastedItems(
      [
        {
          uri: '',
          mimeType: 'image/png',
          fileName: 'vazia.png',
          fileSize: 100,
        },
      ],
      MAXIMUM_FILE_UPLOAD_SIZE,
    );

    expect(result).toEqual({ status: 'empty' });
  });
});
