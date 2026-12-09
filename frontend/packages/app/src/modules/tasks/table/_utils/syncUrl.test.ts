import { DEFAULT_PAGE_SIZE } from '@consts/pagination';
import { syncUrl } from './syncUrl';

describe('syncUrl', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/tasks');
  });

  it('leaves the url clean for default values', () => {
    syncUrl(1, DEFAULT_PAGE_SIZE, null, 'asc');

    expect(window.location.pathname + window.location.search).toBe('/tasks');
  });

  it('writes non-default page, size and sort', () => {
    syncUrl(3, DEFAULT_PAGE_SIZE + 1, 'status', 'desc');

    const params = new URLSearchParams(window.location.search);

    expect(params.get('page')).toBe('3');
    expect(params.get('size')).toBe(String(DEFAULT_PAGE_SIZE + 1));
    expect(params.get('sort')).toBe('status,desc');
  });
});
