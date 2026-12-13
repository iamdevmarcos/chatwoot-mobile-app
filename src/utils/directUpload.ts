import { AxiosError, isAxiosError } from 'axios';
import * as FileSystem from 'expo-file-system/legacy';
import ReactNativeBlobUtil from 'react-native-blob-util';

import { apiService } from '@/services/APIService';
import type { AttachmentFile } from '@/store/conversation/conversationTypes';

const FILE_URI_PREFIX = 'file://';
const CONTENT_URI_PREFIX = 'content://';
const HTTP_OK = 200;
const HTTP_REDIRECT = 300;
const TRANSPORT_FAILURE =
  /network request failed|unable to resolve host|failed to connect|timed out|timeout|connection reset|software caused connection abort|connection was lost|appears to be offline/i;
const MD5_HEX_LENGTH = 32;
const HEX_DIGEST = /^[0-9a-f]+$/;
const BASE64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const DEFAULT_CONTENT_TYPE = 'application/octet-stream';
const UPLOAD_FAILED = 'Não foi possível enviar o arquivo.';

type DirectUploadResponse = {
  signed_id?: string;
  direct_upload?: {
    url?: string;
    headers?: Record<string, string>;
  };
};

type UploadFailure = Error & {
  response: { data: { errors: string[] } };
};

export function md5HexToBase64(hex: string): string {
  const normalized = hex.toLowerCase();
  const pairs = normalized.match(/.{2}/g);
  if (!HEX_DIGEST.test(normalized) || normalized.length !== MD5_HEX_LENGTH || !pairs) {
    throw uploadFailure(UPLOAD_FAILED);
  }

  const bytes = pairs.map(pair => parseInt(pair, 16));
  let encoded = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const first = bytes[index] ?? 0;
    const second = bytes[index + 1];
    const third = bytes[index + 2];
    encoded += BASE64_ALPHABET[first >> 2];
    encoded += BASE64_ALPHABET[((first & 0x03) << 4) | ((second ?? 0) >> 4)];
    encoded +=
      second === undefined ? '=' : BASE64_ALPHABET[((second & 0x0f) << 2) | ((third ?? 0) >> 6)];
    encoded += third === undefined ? '=' : BASE64_ALPHABET[third & 0x3f];
  }
  return encoded;
}

function uploadFailure(message: string): UploadFailure {
  const error = new Error(message) as UploadFailure;
  error.response = { data: { errors: [message] } };
  return error;
}

function storagePath(uri: string): string {
  if (!uri.startsWith(FILE_URI_PREFIX)) return uri;
  return decodeURI(uri.slice(FILE_URI_PREFIX.length));
}

function uploadTargetUri(uri: string): string {
  if (uri.startsWith(FILE_URI_PREFIX) || uri.startsWith(CONTENT_URI_PREFIX)) return uri;
  return `${FILE_URI_PREFIX}${uri}`;
}

async function fileForUpload(uri: string): Promise<{ uri: string; temporary: boolean }> {
  const target = uploadTargetUri(uri);
  if (!target.startsWith(CONTENT_URI_PREFIX)) return { uri: target, temporary: false };

  const cache = FileSystem.cacheDirectory;
  if (!cache) throw uploadFailure(UPLOAD_FAILED);
  const destination = `${cache}direct-upload-${Date.now()}`;
  await FileSystem.copyAsync({ from: target, to: destination });
  return { uri: destination, temporary: true };
}

function transportError(error: unknown): AxiosError | null {
  if (isAxiosError(error)) return error.response ? null : error;
  const message = error instanceof Error ? error.message : '';
  if (!TRANSPORT_FAILURE.test(message)) return null;
  return new AxiosError(message);
}

function stringHeaders(headers: Record<string, string> | undefined): Record<string, string> {
  if (!headers) return {};
  return Object.fromEntries(Object.entries(headers).map(([name, value]) => [name, String(value)]));
}

export async function uploadFileToStorage(
  conversationId: number,
  file: AttachmentFile,
): Promise<string> {
  const prepared = await fileForUpload(file.uri);
  try {
    const path = storagePath(prepared.uri);
    const info = await ReactNativeBlobUtil.fs.stat(path);
    const checksum = md5HexToBase64(await ReactNativeBlobUtil.fs.hash(path, 'md5'));
    const response = await apiService.post<DirectUploadResponse>(
      `conversations/${conversationId}/direct_uploads`,
      {
        blob: {
          filename: file.fileName,
          byte_size: Number(info.size),
          checksum,
          content_type: file.type || DEFAULT_CONTENT_TYPE,
        },
      },
    );

    const signedId = response.data.signed_id;
    const upload = response.data.direct_upload;
    if (!signedId || !upload?.url) {
      throw uploadFailure(UPLOAD_FAILED);
    }

    try {
      const result = await FileSystem.uploadAsync(upload.url, prepared.uri, {
        httpMethod: 'PUT',
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
        sessionType: FileSystem.FileSystemSessionType.FOREGROUND,
        headers: stringHeaders(upload.headers),
      });
      if (result.status < HTTP_OK || result.status >= HTTP_REDIRECT) {
        throw uploadFailure(UPLOAD_FAILED);
      }
    } catch (error) {
      if ((error as UploadFailure).response) throw error;
      const dropped = transportError(error);
      if (dropped) throw dropped;
      throw uploadFailure(UPLOAD_FAILED);
    }

    return signedId;
  } finally {
    if (prepared.temporary) {
      await FileSystem.deleteAsync(prepared.uri, { idempotent: true }).catch(() => undefined);
    }
  }
}
