import {
  captureEnabled,
  captureGlyph,
  joinStrategy,
  previewGlyph,
  showsPreviewControl,
} from '../recordingPhase';

describe('recording controls', () => {
  it('shows pause while capturing and the microphone once the take is held', () => {
    expect(captureGlyph('recording')).toBe('pause');
    expect(captureGlyph('starting')).toBe('pause');
    expect(captureGlyph('paused')).toBe('microphone');
    expect(captureGlyph('playing')).toBe('microphone');
    expect(captureEnabled('starting')).toBe(false);
    expect(captureEnabled('paused')).toBe(true);
  });

  it('shows the preview control only after the recording is paused', () => {
    expect(showsPreviewControl('recording')).toBe(false);
    expect(showsPreviewControl('paused')).toBe(true);
    expect(previewGlyph('paused')).toBe('play');
    expect(previewGlyph('playing')).toBe('pause');
  });

  it('joins a resumed preview by container and leaves a single take untouched', () => {
    expect(joinStrategy(1, 'aac')).toBe('single');
    expect(joinStrategy(2, 'aac')).toBe('aac');
    expect(joinStrategy(2, 'm4a')).toBe('m4a');
    expect(joinStrategy(0, 'm4a')).toBe('single');
  });
});
