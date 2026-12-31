import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking } from 'react-native';
import { Camera } from 'expo-camera';
import * as MediaLibrary from 'expo-media-library/legacy';

const PHOTOS_ONLY: MediaLibrary.GranularPermission[] = ['photo'];
const PHOTOS_AND_VIDEOS: MediaLibrary.GranularPermission[] = ['photo', 'video'];

export type CameraAccess = 'checking' | 'granted' | 'denied';
export type PhotosAccess = 'checking' | 'all' | 'limited' | 'denied';

export function photosAccessFrom(
  permission: Pick<MediaLibrary.PermissionResponse, 'granted' | 'accessPrivileges'>,
): PhotosAccess {
  if (permission.accessPrivileges === 'limited') return 'limited';
  return permission.granted ? 'all' : 'denied';
}

async function askForCamera(): Promise<CameraAccess> {
  const current = await Camera.getCameraPermissionsAsync();
  const answer =
    !current.granted && current.canAskAgain
      ? await Camera.requestCameraPermissionsAsync()
      : current;
  return answer.granted ? 'granted' : 'denied';
}

async function readCamera(): Promise<CameraAccess> {
  return (await Camera.getCameraPermissionsAsync()).granted ? 'granted' : 'denied';
}

async function missesOnlyVideos(answer: MediaLibrary.PermissionResponse): Promise<boolean> {
  if (photosAccessFrom(answer) === 'all') return false;
  return photosAccessFrom(await MediaLibrary.getPermissionsAsync(false, PHOTOS_ONLY)) === 'all';
}

export async function askForPhotosOnce(): Promise<PhotosAccess> {
  const current = await MediaLibrary.getPermissionsAsync(false, PHOTOS_AND_VIDEOS);
  const undecided = current.status === MediaLibrary.PermissionStatus.UNDETERMINED;
  const ask = undecided || (await missesOnlyVideos(current));
  return photosAccessFrom(
    ask ? await MediaLibrary.requestPermissionsAsync(false, PHOTOS_AND_VIDEOS) : current,
  );
}

async function readPhotos(): Promise<PhotosAccess> {
  return photosAccessFrom(await MediaLibrary.getPermissionsAsync(false, PHOTOS_AND_VIDEOS));
}

export function useCaptureAccess() {
  const [camera, setCamera] = useState<CameraAccess>('checking');
  const [photos, setPhotos] = useState<PhotosAccess>('checking');
  const asked = useRef(false);

  useEffect(() => {
    let active = true;
    const ask = async () => {
      const cameraAnswer = await askForCamera().catch((): CameraAccess => 'denied');
      if (active) setCamera(cameraAnswer);
      const photosAnswer = await askForPhotosOnce().catch((): PhotosAccess => 'denied');
      if (active) setPhotos(photosAnswer);
      asked.current = true;
    };
    const refresh = async () => {
      if (!asked.current) return;
      const [cameraNow, photosNow] = await Promise.all([readCamera(), readPhotos()]);
      if (!active) return;
      setCamera(cameraNow);
      setPhotos(photosNow);
    };
    void ask();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void refresh().catch(() => undefined);
    });
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const allowPhotos = useCallback(async () => {
    const current = await MediaLibrary.getPermissionsAsync(false, PHOTOS_AND_VIDEOS);
    if (!current.granted && !current.canAskAgain) {
      await Linking.openSettings();
      return;
    }
    setPhotos(
      photosAccessFrom(await MediaLibrary.requestPermissionsAsync(false, PHOTOS_AND_VIDEOS)),
    );
  }, []);

  return { camera, photos, allowPhotos };
}
