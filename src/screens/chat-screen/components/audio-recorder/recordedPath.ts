export type RecordedPlatform = 'ios' | 'android';

export function normalizeRecordedPath(path: string, platform: RecordedPlatform): string {
  const withoutScheme = path.replace(/^file:\/+/, '/');
  if (platform === 'ios') return withoutScheme;
  return withoutScheme.replace(/\/{2,}/g, '/');
}

export type RecordedExtension = 'm4a' | 'wav' | 'aac';

export function recordedFileName(sequence: number, extension: RecordedExtension): string {
  return `audio-${sequence}.${extension}`;
}

export function recordedTakeName(
  sequence: number,
  take: number,
  extension: RecordedExtension,
): string {
  return `audio-${sequence}-${take}.${extension}`;
}

export function isRecorderPath(value: string): boolean {
  return value.startsWith('file:') || value.startsWith('/');
}

export function playbackUri(cleanPath: string, platform: RecordedPlatform): string {
  return platform === 'ios' ? `file://${cleanPath}` : cleanPath;
}
