import { createVideoPlayer } from 'expo-video';

const PROBE_TIMEOUT_MS = 10_000;
const MS_PER_SECOND = 1000;

const known = new Map<string, number>();
const probing = new Map<string, Promise<number>>();
let queue: Promise<unknown> = Promise.resolve();

function probe(path: string): Promise<number> {
  return new Promise(resolve => {
    const player = createVideoPlayer({ uri: path });
    player.muted = true;
    const finish = (seconds: number) => {
      clearTimeout(timer);
      subscription.remove();
      player.release();
      resolve(Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * MS_PER_SECOND) : 0);
    };
    const timer = setTimeout(() => finish(0), PROBE_TIMEOUT_MS);
    const subscription = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') finish(player.duration);
      if (status === 'error') finish(0);
    });
  });
}

export function knownAudioDuration(path: string): number {
  return known.get(path) ?? 0;
}

export function loadAudioDuration(path: string): Promise<number> {
  const duration = known.get(path);
  if (duration) return Promise.resolve(duration);
  const current = probing.get(path);
  if (current) return current;

  const next = queue
    .then(() => probe(path))
    .catch(() => 0)
    .then(milliseconds => {
      if (milliseconds > 0) known.set(path, milliseconds);
      probing.delete(path);
      return milliseconds;
    });
  queue = next;
  probing.set(path, next);
  return next;
}
