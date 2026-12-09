import { ALL_STATUS_FILTER, TaskStatus } from '@modules/tasks/_types';
import { buildQueryParams } from './buildQueryParams';

describe('buildQueryParams', () => {
  it('maps empty filters and no sort to nulls', () => {
    expect(
      buildQueryParams(1, 10, null, 'asc', {
        name: '',
        status: ALL_STATUS_FILTER,
        insertedOn: '',
      }),
    ).toEqual({
      page: 1,
      size: 10,
      sort: null,
      name: null,
      status: null,
      insertedOn: null,
    });
  });

  it('maps populated filters and sort', () => {
    expect(
      buildQueryParams(2, 20, 'name', 'desc', {
        name: 'abc',
        status: TaskStatus.DONE,
        insertedOn: '2024-01-01',
      }),
    ).toEqual({
      page: 2,
      size: 20,
      sort: 'name,desc',
      name: 'abc',
      status: TaskStatus.DONE,
      insertedOn: '2024-01-01',
    });
  });
});
