import {
  COLOR_BRAND,
  COLOR_ON_BRAND,
  COLOR_SIDEBAR,
  COLOR_UNREAD,
  semanticColor,
  textLinkColor,
} from '../brandColors';

describe('brandColors', () => {
  it('uses platform brand teal from product tokens', () => {
    expect(COLOR_BRAND).toBe('#34A085');
    expect(COLOR_ON_BRAND).toBe('#FFFFFF');
    expect(COLOR_SIDEBAR).toBe('#083F3A');
    expect(COLOR_UNREAD).toBe('#25D366');
  });

  it('resolves semantic colors per theme', () => {
    expect(semanticColor('text', false)).toBe('#1C2024');
    expect(semanticColor('text', true)).toBe('#EDEEF0');
    expect(textLinkColor(false)).toBe('#086DE0');
    expect(textLinkColor(true)).toBe('#7EB6FF');
  });
});