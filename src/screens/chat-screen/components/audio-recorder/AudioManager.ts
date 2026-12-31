/**
 * This code was taken from https://github.com/GetStream/react-native-samples/blob/main/projects/WhatsAppClone/src/utils/AudioManager.ts
 * All credits goes the Awesome Developer [@vanGalilea](https://github.com/vanGalilea/vanGalilea)
 */

import AudioRecorderPlayer, { PlayBackType } from 'react-native-audio-recorder-player';

import { NORMAL_SPEED } from './playbackSpeed';

export type Callback = (args: { status: AudioStatus; data?: PlayBackType }) => void;

type Path = string | undefined;

export enum AudioStatus {
  PLAYING = 'PLAYING',
  STARTED = 'STARTED',
  PAUSED = 'PAUSED',
  RESUMED = 'RESUMED',
  STOPPED = 'STOPPED',
}

let audioRecorderPlayer: AudioRecorderPlayer | undefined;
let currentPath: Path;
let currentCallback: Callback = () => {};
let currentPosition = 0;
let cutOff = false;
let latestStart = 0;
let speed = NORMAL_SPEED;
let playing = false;

// Interrupted playback can report premature completion.
const CUT_OFF_GAP_MS = 1500;
const START_TIMEOUT_MS = 20000;

const startWithinTimeout = (player: AudioRecorderPlayer, path: string) => {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error('Playback took too long to start')),
      START_TIMEOUT_MS,
    );
  });
  return Promise.race([player.startPlayer(path), timeout]).finally(() => clearTimeout(timer));
};

const applySpeed = async () => {
  await audioRecorderPlayer?.setPlaybackSpeed(speed).catch(() => undefined);
};

const play = async (path: string, from = 0): Promise<boolean> => {
  cutOff = false;
  const player = new AudioRecorderPlayer();
  audioRecorderPlayer = player;
  try {
    await startWithinTimeout(player, path);
    if (audioRecorderPlayer !== player) return false;
    if (from > 0) await player.seekToPlayer(from);
    if (speed !== NORMAL_SPEED) await applySpeed();
  } catch (error) {
    if (!(await releasePlayer(player))) return false;
    currentPosition = 0;
    throw error;
  }
  if (audioRecorderPlayer !== player) return false;
  playing = true;
  player.addPlayBackListener(async e => {
    if (audioRecorderPlayer !== player) return;
    if (e.isFinished || e.currentPosition === e.duration) {
      if (currentPosition > 0 && e.duration - currentPosition > CUT_OFF_GAP_MS * speed) {
        const stoppedAt = currentPosition;
        if (!(await releasePlayer(player))) return;
        currentPosition = stoppedAt;
        cutOff = true;
        currentCallback({ status: AudioStatus.PAUSED, data: { ...e, currentPosition: stoppedAt } });
        return;
      }
      currentCallback({
        status: AudioStatus.STOPPED,
        data: e,
      });
      await closePlayer();
    } else {
      currentPosition = e.currentPosition;
      currentCallback({
        status: AudioStatus.PLAYING,
        data: e,
      });
    }
  });
  return true;
};

const releasePlayer = async (player: AudioRecorderPlayer) => {
  await player.stopPlayer().catch(() => {});
  player.removePlayBackListener();
  if (audioRecorderPlayer !== player) return false;
  audioRecorderPlayer = undefined;
  playing = false;
  return true;
};

const closePlayer = async () => {
  const player = audioRecorderPlayer;
  audioRecorderPlayer = undefined;
  playing = false;
  cutOff = false;
  currentPosition = 0;
  currentCallback({ status: AudioStatus.STOPPED });
  if (player) await releasePlayer(player);
};

export const startPlayer = async (path: string, callback: Callback, from = 0): Promise<boolean> => {
  latestStart += 1;
  const start = latestStart;
  const origin = Number.isFinite(from) && from > 0 ? from : 0;
  if (currentPath !== path) {
    const closing = closePlayer();
    currentPath = path;
    currentCallback = callback;
    await closing;
    if (start !== latestStart) return false;
  }
  currentCallback = callback;

  if (audioRecorderPlayer && origin > 0) {
    currentPosition = origin;
    await audioRecorderPlayer.seekToPlayer(origin);
    await resumePlayer();
    return true;
  }

  const shouldBeResumed = currentPath === path && currentPosition > 0;

  if (shouldBeResumed) {
    await resumePlayer();
    return true;
  }

  currentPosition = origin;
  if (!(await play(path, origin))) return false;
  currentCallback({
    status: AudioStatus.STARTED,
  });
  return true;
};

export const pausePlayer = async () => {
  playing = false;
  await audioRecorderPlayer?.pausePlayer();
  currentCallback({ status: AudioStatus.PAUSED });
};

export const resumePlayer = async () => {
  if (!audioRecorderPlayer && currentPath && cutOff) {
    await play(currentPath, currentPosition);
  } else {
    await audioRecorderPlayer?.resumePlayer();
    playing = audioRecorderPlayer !== undefined;
    await applySpeed();
  }
  currentCallback({ status: AudioStatus.RESUMED });
};

export const setPlayerSpeed = async (next: number) => {
  speed = next;
  if (playing) await applySpeed();
};

export const seekTo = async (position: number) => {
  if (!audioRecorderPlayer || !Number.isFinite(position) || position < 0) return false;
  currentPosition = position;
  await audioRecorderPlayer.seekToPlayer(position);
  currentCallback({ status: AudioStatus.PLAYING });
  return true;
};

export const stopPlayer = async () => {
  latestStart += 1;
  await closePlayer();
};

export const stopPlayerFor = async (path: string) => {
  if (currentPath !== path) return false;
  await stopPlayer();
  return true;
};
