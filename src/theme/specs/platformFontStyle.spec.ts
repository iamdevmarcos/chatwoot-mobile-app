import { FONT, PLATFORM_LETTER_SPACING } from '../fontPreset';
import { platformFontStyle } from '../platformFontStyle';

const titleTracking = { letterSpacing: PLATFORM_LETTER_SPACING };
const bodyTracking = { letterSpacing: 0 };

describe('platformFontStyle', () => {
  it('uses Instrument Sans at the default tracking for text with no face', () => {
    expect(platformFontStyle(undefined, false)).toEqual({
      fontFamily: FONT.regular,
      ...bodyTracking,
    });
    expect(platformFontStyle({ fontSize: 15 }, false)).toEqual({
      fontSize: 15,
      fontFamily: FONT.regular,
      ...bodyTracking,
    });
  });

  it('keeps medium text on Instrument Sans and sends bold text to Bricolage', () => {
    expect(platformFontStyle({ fontWeight: '500' }, false)).toEqual({
      fontFamily: FONT.medium,
      ...bodyTracking,
    });
    expect(platformFontStyle({ fontWeight: 'bold' }, false)).toEqual({
      fontFamily: FONT.title,
      ...titleTracking,
    });
    expect(platformFontStyle({ fontWeight: '600', color: '#111' }, false)).toEqual({
      color: '#111',
      fontFamily: FONT.title,
      ...titleTracking,
    });
  });

  it('leaves nested text alone so it can inherit', () => {
    const style = { fontSize: 16 };
    expect(platformFontStyle(style, true)).toBe(style);
  });

  it('gives nested weighted text its own face and drops the weight', () => {
    expect(platformFontStyle({ fontWeight: '600', color: '#111' }, true)).toEqual({
      color: '#111',
      fontFamily: FONT.title,
      ...titleTracking,
    });
    expect(platformFontStyle({ fontWeight: '500' }, true)).toEqual({
      fontFamily: FONT.medium,
      ...bodyTracking,
    });
    expect(platformFontStyle({ fontFamily: 'System', fontSize: 13 }, true)).toEqual({
      fontSize: 13,
      fontFamily: FONT.regular,
      ...bodyTracking,
    });
  });

  it('tightens titles and keeps smaller text at 0', () => {
    expect(
      platformFontStyle({ fontFamily: FONT.title, fontWeight: '600', fontSize: 28 }, false),
    ).toEqual({
      fontFamily: FONT.title,
      fontSize: 28,
      ...titleTracking,
    });
    expect(platformFontStyle({ fontFamily: FONT.titleSoft, fontSize: 22 }, false)).toEqual({
      fontFamily: FONT.titleSoft,
      fontSize: 22,
      ...titleTracking,
    });
    expect(platformFontStyle({ fontFamily: FONT.regular, fontSize: 14 }, false)).toEqual({
      fontFamily: FONT.regular,
      fontSize: 14,
      ...bodyTracking,
    });
  });

  it('replaces an existing tracking value on the new fonts', () => {
    expect(platformFontStyle({ fontFamily: FONT.regular, letterSpacing: -0.2 }, false)).toEqual({
      fontFamily: FONT.regular,
      ...bodyTracking,
    });
    expect(platformFontStyle({ fontFamily: FONT.title, letterSpacing: 0 }, false)).toEqual({
      fontFamily: FONT.title,
      ...titleTracking,
    });
    expect(platformFontStyle({ letterSpacing: 1 }, true)).toEqual(bodyTracking);
  });

  it('replaces the system face and leaves any other face', () => {
    expect(platformFontStyle({ fontFamily: 'System', fontWeight: '500' }, false)).toEqual({
      fontFamily: FONT.medium,
      ...bodyTracking,
    });
    const style = { fontFamily: 'Menlo', fontSize: 12, letterSpacing: 0.4 };
    expect(platformFontStyle(style, false)).toBe(style);
  });

  it('does not flatten an animated style', () => {
    const animated = { viewDescriptors: {}, fontSize: 18 };
    expect(platformFontStyle(animated, false)).toEqual([
      { fontFamily: FONT.regular },
      animated,
      bodyTracking,
    ]);
    expect(platformFontStyle(animated, true)).toEqual([animated, bodyTracking]);
  });
});
