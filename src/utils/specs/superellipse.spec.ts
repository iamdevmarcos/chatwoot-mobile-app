import { generateSuperellipsePath } from '@/utils/superellipse';

describe('#generateSuperellipsePath', () => {
  it('closes a path that touches the right edge of the box', () => {
    const path = generateSuperellipsePath(100, 40);

    expect(path.startsWith('M 100 20')).toBe(true);
    expect(path.endsWith('Z')).toBe(true);
    expect(path.includes(' L ')).toBe(true);
  });

  it('returns an empty path when a side is not positive', () => {
    expect(generateSuperellipsePath(0, 40)).toBe('');
    expect(generateSuperellipsePath(100, -1)).toBe('');
  });
});
