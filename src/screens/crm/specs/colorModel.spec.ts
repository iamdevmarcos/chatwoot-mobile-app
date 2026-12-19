import { hexTint } from '../colorModel';

describe('hexTint', () => {
  it('turns a long hex into rgba', () => {
    expect(hexTint('#E5484D', 0.1, 'x')).toBe('rgba(229, 72, 77, 0.1)');
  });

  it('expands a short hex', () => {
    expect(hexTint('#0f0', 0.5, 'x')).toBe('rgba(0, 255, 0, 0.5)');
  });

  it('falls back for other formats', () => {
    expect(hexTint('hsl(0, 0%, 0%)', 0.1, 'grey')).toBe('grey');
    expect(hexTint('', 0.1, 'grey')).toBe('grey');
  });
});
