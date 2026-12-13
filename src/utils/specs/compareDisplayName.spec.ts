import { compareDisplayName } from '../compareDisplayName';

describe('compareDisplayName', () => {
  it('orders digits before letters', () => {
    const names = ['Honda - Radar Motos', '1. CriaChat', 'EMC LTDA', '0. Cria Chat'];
    expect([...names].sort(compareDisplayName)).toEqual([
      '0. Cria Chat',
      '1. CriaChat',
      'EMC LTDA',
      'Honda - Radar Motos',
    ]);
  });

  it('ignores letter case and treats a missing name as empty', () => {
    expect(compareDisplayName('alfa', 'Alfa')).toBe(0);
    expect(compareDisplayName(null, 'a')).toBeLessThan(0);
  });
});
