import { useCallback, useEffect, useRef, useState } from 'react';
import * as MediaLibrary from 'expo-media-library/legacy';

import type { RecentPhoto } from './cameraAsset';
import type { PhotosAccess } from './useCaptureAccess';

const PAGE_SIZE = 40;

export function useRecentPhotos(access: PhotosAccess) {
  const readable = access === 'all' || access === 'limited';
  const [photos, setPhotos] = useState<RecentPhoto[]>([]);
  const cursor = useRef<string | undefined>(undefined);
  const latestRequest = useRef(0);
  const loading = useRef(false);

  const load = useCallback(async (after?: string) => {
    latestRequest.current += 1;
    const request = latestRequest.current;
    loading.current = true;
    try {
      const page = await MediaLibrary.getAssetsAsync({
        first: PAGE_SIZE,
        after,
        mediaType: MediaLibrary.MediaType.photo,
        sortBy: MediaLibrary.SortBy.creationTime,
      });
      if (request !== latestRequest.current) return;
      cursor.current = page.hasNextPage ? page.endCursor : undefined;
      setPhotos(current => (after ? [...current, ...page.assets] : page.assets));
    } catch {
      if (request === latestRequest.current && !after) setPhotos([]);
    } finally {
      if (request === latestRequest.current) loading.current = false;
    }
  }, []);

  useEffect(() => {
    if (!readable) {
      setPhotos([]);
      return undefined;
    }
    void load();
    const subscription = MediaLibrary.addListener(() => void load());
    return () => {
      latestRequest.current += 1;
      subscription.remove();
    };
  }, [readable, access, load]);

  const loadMore = useCallback(() => {
    if (cursor.current && !loading.current) void load(cursor.current);
  }, [load]);

  const chooseMore = useCallback(async () => {
    await MediaLibrary.presentPermissionsPickerAsync(['photo']);
    await load();
  }, [load]);

  return { photos, loadMore, chooseMore };
}
