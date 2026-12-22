import { matchesQuery, searchCountLabel, searchSnippet, searchStamp } from '../searchResultModel';

const NOW = new Date(2026, 11, 22, 16, 0);
const seconds = (date: Date) => date.getTime() / 1000;

describe('searchResultModel', () => {
  it('marks a full page as having more results', () => {
    const items = [{ id: 1 }] as never[];
    expect(searchCountLabel({ items, hasMore: true, isLoading: false, hasError: false })).toBe(
      '1+',
    );
    expect(searchCountLabel({ items, hasMore: false, isLoading: false, hasError: false })).toBe(
      '1',
    );
  });

  it('hides the count without a first page', () => {
    expect(
      searchCountLabel({ items: [], hasMore: false, isLoading: true, hasError: false }),
    ).toBeUndefined();
    expect(searchCountLabel({ items: [], hasMore: false, isLoading: false, hasError: false })).toBe(
      '0',
    );
    expect(
      searchCountLabel({ items: [], hasMore: false, isLoading: false, hasError: true }),
    ).toBeUndefined();
  });

  it('starts a long message near the match', () => {
    const lead = 'palavra '.repeat(12);
    const snippet = searchSnippet(`${lead}proposta final`, 'PROPOSTA');
    expect(snippet.startsWith('…')).toBe(true);
    expect(snippet).toContain('proposta final');
    expect(snippet.length).toBeLessThan(lead.length);
  });

  it('keeps the message whole when the match is early or missing', () => {
    expect(searchSnippet('Oi,\n Helena', 'helena')).toBe('Oi, Helena');
    expect(searchSnippet('Sem relação', 'helena')).toBe('Sem relação');
  });

  it('shows time today, day this year and year before that', () => {
    expect(searchStamp(seconds(new Date(2026, 11, 22, 9, 5)), 'pt_BR', NOW)).toBe('09:05');
    expect(searchStamp(seconds(new Date(2026, 9, 3)), 'pt_BR', NOW)).toBe('03 out');
    expect(searchStamp(seconds(new Date(2025, 9, 3)), 'pt_BR', NOW)).toBe('03 out 2025');
    expect(searchStamp(0, 'pt_BR', NOW)).toBe('');
  });

  it('does not match a missing value', () => {
    expect(matchesQuery(undefined, 'a')).toBe(false);
    expect(matchesQuery('Ana@exemplo.com', 'ana')).toBe(true);
  });
});
