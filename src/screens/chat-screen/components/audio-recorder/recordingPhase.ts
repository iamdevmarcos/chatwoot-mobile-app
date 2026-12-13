export type CapturePhase = 'starting' | 'recording' | 'paused' | 'playing';

export function showsPreviewControl(phase: CapturePhase): boolean {
  return phase === 'paused' || phase === 'playing';
}

export function previewGlyph(phase: CapturePhase): 'play' | 'pause' {
  return phase === 'playing' ? 'pause' : 'play';
}

export function captureGlyph(phase: CapturePhase): 'pause' | 'microphone' {
  return phase === 'recording' || phase === 'starting' ? 'pause' : 'microphone';
}

export function captureEnabled(phase: CapturePhase): boolean {
  return phase !== 'starting';
}

export type JoinStrategy = 'single' | 'aac' | 'm4a';

export function joinStrategy(count: number, extension: string): JoinStrategy {
  if (count <= 1) return 'single';
  if (extension === 'aac') return 'aac';
  return 'm4a';
}
