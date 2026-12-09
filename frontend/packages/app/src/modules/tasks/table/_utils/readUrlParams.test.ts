import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from '@consts/pagination';
import { readUrlParams } from './readUrlParams';

const setSearch = (search: string) =>
  window.history.replaceState(null, '', `/tasks${search}`);

describe('readUrlParams', () => {
  afterEach(() => setSearch(''));

  it('returns defaults when no params', () => {
    setSearch('');

    expect(readUrlParams()).toEqual({
      page: 1,
      size: DEFAULT_PAGE_SIZE,
      sortField: null,
      sortDir: 'asc',
    });
  });

  it('reads valid params', () => {
    const size = PAGE_SIZE_OPTIONS[PAGE_SIZE_OPTIONS.length - 1];
    setSearch(`?page=4&size=${size}&sort=updatedOn,desc`);

    expect(readUrlParams()).toEqual({
      page: 4,
      size,
      sortField: 'updatedOn',
      sortDir: 'desc',
    });
  });

  it.each(['0', '-2', 'abc'])('falls back to page 1 for %s', (page) => {
    setSearch(`?page=${page}`);

    expect(readUrlParams().page).toBe(1);
  });

  it('falls back to default size for unsupported size', () => {
    setSearch('?size=7777');

    expect(readUrlParams().size).toBe(DEFAULT_PAGE_SIZE);
  });

  it.each(['sort=bogus,asc', 'sort=name,up', 'sort=name'])(
    'ignores invalid sort %s',
    (sort) => {
      setSearch(`?${sort}`);

      expect(readUrlParams()).toMatchObject({
        sortField: null,
        sortDir: 'asc',
      });
    },
  );
});
