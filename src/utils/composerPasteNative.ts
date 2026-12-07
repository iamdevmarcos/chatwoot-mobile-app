import { requireOptionalNativeModule } from 'expo-modules-core';

import type { PasteItem } from '@/utils/composerPaste';

type PasteEvent = {
  items?: PasteItem[];
};

type ComposerPasteModule = {
  addListener: (event: 'onPaste', listener: (event: PasteEvent) => void) => { remove: () => void };
};

export function subscribeComposerPaste(onItems: (items: PasteItem[]) => void): () => void {
  const native = requireOptionalNativeModule<ComposerPasteModule>('ComposerPaste');
  if (!native || typeof native.addListener !== 'function') {
    return () => undefined;
  }
  const subscription = native.addListener('onPaste', event => {
    onItems(event.items ?? []);
  });
  return () => subscription.remove();
}
