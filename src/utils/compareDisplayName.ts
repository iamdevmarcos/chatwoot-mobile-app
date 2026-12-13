export const compareDisplayName = (left?: string | null, right?: string | null) =>
  (left || '').localeCompare(right || '', 'pt', { numeric: true, sensitivity: 'base' });
