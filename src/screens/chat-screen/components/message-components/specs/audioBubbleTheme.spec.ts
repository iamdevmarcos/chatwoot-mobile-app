import { MESSAGE_VARIANTS } from '@/constants';

import { audioControlTheme, audioControlsAreLight } from '../audioBubbleTheme';

describe('audioControlsAreLight', () => {
  it('keeps ink dark on the white incoming bubble', () => {
    expect(audioControlsAreLight(MESSAGE_VARIANTS.USER, false)).toBe(false);
    expect(audioControlTheme(MESSAGE_VARIANTS.USER, false).trackColor).toBe('bg-gray-800');
    expect(audioControlTheme(MESSAGE_VARIANTS.USER, false).iconColor).toBe('#1C1C1E');
  });

  it('keeps ink dark on the green outgoing bubble', () => {
    expect(audioControlsAreLight(MESSAGE_VARIANTS.AGENT, false)).toBe(false);
    expect(audioControlTheme(MESSAGE_VARIANTS.AGENT, false).buttonClass).toBe('bg-blackA-A7');
  });

  it('uses a light track on dark bubbles', () => {
    expect(audioControlsAreLight(MESSAGE_VARIANTS.USER, true)).toBe(true);
    expect(audioControlTheme(MESSAGE_VARIANTS.USER, true).trackColor).toBe('bg-whiteA-A8');
    expect(audioControlTheme(MESSAGE_VARIANTS.AGENT, true).buttonClass).toBe('bg-whiteA-A11');
  });

  it('uses light controls on the red error bubble in either appearance', () => {
    expect(audioControlsAreLight(MESSAGE_VARIANTS.ERROR, false)).toBe(true);
    expect(audioControlsAreLight(MESSAGE_VARIANTS.ERROR, true)).toBe(true);
    expect(audioControlTheme(MESSAGE_VARIANTS.ERROR, false).failureColor).toBe('text-white');
  });

  it('does not switch the amber unsupported bubble to a light track in dark mode', () => {
    expect(audioControlsAreLight(MESSAGE_VARIANTS.UNSUPPORTED, true)).toBe(false);
    expect(audioControlTheme(MESSAGE_VARIANTS.UNSUPPORTED, true).trackColor).toBe('bg-gray-800');
  });
});
