export type RecordedPlatform = 'ios' | 'android';

export function normalizeRecordedPath(path: string, platform: RecordedPlatform): string {
  if (platform === 'ios') return path.replace('file://', '');
  return path.replace(/\/\/+/g, '/');
}

export function recordedFileName(sequence: number, extension: 'm4a' | 'wav' | 'aac'): string {
  return `audio-${sequence}.${extension}`;
}

export function playbackUri(cleanPath: string, platform: RecordedPlatform): string {
  return platform === 'ios' ? `file://${cleanPath}` : cleanPath;
}
