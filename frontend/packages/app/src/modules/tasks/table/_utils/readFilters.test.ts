import { ALL_STATUS_FILTER, TaskStatus } from '@modules/tasks/_types';
import { STORAGE_KEY, initialFilters } from '@modules/tasks/table/_consts';
import { readFilters } from './readFilters';

describe('readFilters', () => {
  beforeEach(() => localStorage.clear());

  it('returns initial filters when nothing is stored', () => {
    expect(readFilters()).toBe(initialFilters);
  });

  it('reads stored filters', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        name: 'x',
        status: TaskStatus.DONE,
        insertedOn: '2024-01-01',
      }),
    );

    expect(readFilters()).toEqual({
      name: 'x',
      status: TaskStatus.DONE,
      insertedOn: '2024-01-01',
    });
  });

  it('sanitizes invalid field values', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ name: 1, status: 'NOPE', insertedOn: null }),
    );

    expect(readFilters()).toEqual({
      name: '',
      status: ALL_STATUS_FILTER,
      insertedOn: '',
    });
  });

  it.each(['[]', 'null', '5'])('returns initial for stored %s', (raw) => {
    localStorage.setItem(STORAGE_KEY, raw);

    expect(readFilters()).toBe(initialFilters);
  });
});
