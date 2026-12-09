import { formatDateTime } from './formatDateTime';

describe('formatDateTime', () => {
  it.each([null, undefined, ''])('returns dash for %p', (value) => {
    expect(formatDateTime(value)).toBe('-');
  });

  it('formats an ISO string using locale medium date and short time', () => {
    const iso = '2024-03-05T10:15:00Z';
    const expected = new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    expect(formatDateTime(iso)).toBe(expected);
  });
});
