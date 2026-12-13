import type { Asset } from 'react-native-image-picker';

import { assetWithinUploadLimit } from '@/utils/conversationMediaPicker';

export type PasteItem = {
  uri: string;
  mimeType: string;
  fileName: string;
  fileSize: number;
};

export type PasteImport =
  | { status: 'accepted'; assets: Asset[] }
  | { status: 'too-large' }
  | { status: 'empty' };

const FALLBACK_MIME = 'application/octet-stream';
const FALLBACK_NAME = 'arquivo';

export function importPastedItems(items: PasteItem[], limitMb: number): PasteImport {
  const assets: Asset[] = [];
  let tooLarge = false;

  for (const item of items) {
    if (!item.uri) {
      continue;
    }
    const asset: Asset = {
      uri: item.uri,
      type: item.mimeType || FALLBACK_MIME,
      fileName: item.fileName || FALLBACK_NAME,
      fileSize: item.fileSize,
    };
    if (!assetWithinUploadLimit(asset, limitMb)) {
      tooLarge = true;
      continue;
    }
    assets.push(asset);
  }

  if (assets.length > 0) {
    return { status: 'accepted', assets };
  }
  if (tooLarge) {
    return { status: 'too-large' };
  }
  return { status: 'empty' };
}
