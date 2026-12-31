import { type RefObject, useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { Camera, type CameraView } from 'expo-camera';
import type { Asset } from 'react-native-image-picker';

import { assetFromRecording } from './cameraAsset';

export const MAX_RECORDING_SECONDS = 60;
export const MIN_RECORDING_MS = 1000;
export const IOS_MODE_SETTLE_MS = 500;
const MAX_RECORDING_BYTES = 16_000_000;
const ANDROID_READY_TIMEOUT_MS = 3000;

export type RecordingPhase = 'idle' | 'preparing' | 'recording';
type MicrophoneAnswer = 'granted' | 'denied' | 'just-asked';

async function askForMicrophone(): Promise<MicrophoneAnswer> {
  const current = await Camera.getMicrophonePermissionsAsync();
  if (current.granted) return 'granted';
  if (!current.canAskAgain) return 'denied';
  await Camera.requestMicrophonePermissionsAsync();
  return 'just-asked';
}

type HoldToRecordOptions = {
  cameraRef: RefObject<CameraView | null>;
  onRecorded: (video: Asset) => void;
  onFailed: () => void;
};

export function useHoldToRecord({ cameraRef, onRecorded, onFailed }: HoldToRecordOptions) {
  const [phase, setPhase] = useState<RecordingPhase>('idle');
  const [muted, setMuted] = useState(false);
  const mounted = useRef(true);
  const active = useRef(false);
  const held = useRef(false);
  const startedAt = useRef<number | null>(null);
  const stopTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const resolveReady = useRef<(() => void) | null>(null);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      held.current = false;
      clearTimeout(stopTimer.current);
    };
  }, []);

  const videoModeReady = () =>
    new Promise<void>((resolve, reject) => {
      if (Platform.OS === 'ios') {
        setTimeout(resolve, IOS_MODE_SETTLE_MS);
        return;
      }
      const timeout = setTimeout(
        () => reject(new Error('camera-not-ready')),
        ANDROID_READY_TIMEOUT_MS,
      );
      resolveReady.current = () => {
        clearTimeout(timeout);
        resolve();
      };
    });

  const record = async (): Promise<Asset | null> => {
    const microphone = await askForMicrophone();
    if (microphone === 'just-asked' || !held.current) return null;
    const ready = videoModeReady();
    setMuted(microphone === 'denied');
    setPhase('preparing');
    await ready;
    if (!held.current) return null;
    const recording = cameraRef.current?.recordAsync({
      maxDuration: MAX_RECORDING_SECONDS,
      maxFileSize: MAX_RECORDING_BYTES,
      ...(Platform.OS === 'ios' ? { codec: 'avc1' as const } : null),
    });
    startedAt.current = Date.now();
    setPhase('recording');
    const video = await recording;
    if (!video) throw new Error('recording-unavailable');
    return assetFromRecording(video.uri);
  };

  const hold = async () => {
    if (active.current) return;
    active.current = true;
    held.current = true;
    try {
      const video = await record();
      if (video && mounted.current) onRecorded(video);
    } catch {
      if (mounted.current) onFailed();
    } finally {
      clearTimeout(stopTimer.current);
      startedAt.current = null;
      resolveReady.current = null;
      active.current = false;
      if (mounted.current) setPhase('idle');
    }
  };

  const release = () => {
    held.current = false;
    if (startedAt.current === null) return;
    const remaining = MIN_RECORDING_MS - (Date.now() - startedAt.current);
    clearTimeout(stopTimer.current);
    stopTimer.current = setTimeout(
      () => cameraRef.current?.stopRecording(),
      Math.max(0, remaining),
    );
  };

  const markCameraReady = useCallback(() => resolveReady.current?.(), []);

  return { phase, muted, hold, release, markCameraReady };
}
