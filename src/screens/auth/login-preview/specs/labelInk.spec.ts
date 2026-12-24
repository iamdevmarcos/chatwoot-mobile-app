import { labelInk } from '../labelInk';

describe('labelInk', () => {
  it('writes white on dark labels and black on bright ones', () => {
    expect(labelInk('#9020FF')).toBe('#FFFFFF');
    expect(labelInk('#00FF2A')).toBe('#0C0C0C');
    expect(labelInk('#FFF3B0')).toBe('#0C0C0C');
  });

  it('falls back to black when the color is not a hex value', () => {
    expect(labelInk('purple')).toBe('#0C0C0C');
  });
});
