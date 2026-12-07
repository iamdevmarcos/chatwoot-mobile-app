import { messageShouldCollapse } from '../messageCollapse';

describe('messageShouldCollapse', () => {
  it('leaves a short message open', () => {
    expect(messageShouldCollapse('Oi, tudo certo?')).toBe(false);
    expect(messageShouldCollapse('linha\n'.repeat(8).trimEnd())).toBe(false);
  });

  it('collapses a message that runs long', () => {
    expect(messageShouldCollapse('linha\n'.repeat(9))).toBe(true);
    expect(messageShouldCollapse('a'.repeat(360))).toBe(true);
  });

  it('ignores empty text', () => {
    expect(messageShouldCollapse('   \n')).toBe(false);
  });
});
