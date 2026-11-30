import { describe, it, expect } from 'vitest';
import { sortTasksByUpdatedOnDesc } from '@modules/dashboard/_slices/dashboardSlice';
import type { TaskListDTO } from '@modules/dashboard/_types';

function makeTask(overrides: Partial<TaskListDTO>): TaskListDTO {
  return {
    id: 1,
    name: 'Task',
    description: '',
    status: 'TODO',
    createdOn: '2024-01-01T00:00:00Z',
    updatedOn: '2024-01-01T00:00:00Z',
    ...overrides,
  } as TaskListDTO;
}

describe('sortTasksByUpdatedOnDesc', () => {
  it('sorts by updatedOn descending (most recent first)', () => {
    const items = [
      makeTask({ id: 1, updatedOn: '2024-01-01T10:00:00Z' }),
      makeTask({ id: 2, updatedOn: '2024-01-01T12:00:00Z' }),
      makeTask({ id: 3, updatedOn: '2024-01-01T11:00:00Z' }),
    ];

    const result = sortTasksByUpdatedOnDesc(items);

    expect(result.map((t) => t.id)).toEqual([2, 3, 1]);
  });

  it('sinks missing, null, and empty-string updatedOn to the bottom', () => {
    const items = [
      makeTask({ id: 1, updatedOn: '2024-01-01T12:00:00Z' }),
      makeTask({ id: 2, updatedOn: '' as unknown as string }),
      makeTask({ id: 3, updatedOn: null as unknown as string }),
      makeTask({ id: 4, updatedOn: undefined as unknown as string }),
    ];

    const result = sortTasksByUpdatedOnDesc(items);

    expect(result[0].id).toBe(1);
    expect(result.slice(1).map((t) => t.id)).toEqual([2, 3, 4]);
  });

  it('treats invalid date strings as oldest (sink to bottom)', () => {
    const items = [
      makeTask({ id: 1, updatedOn: 'not-a-date' }),
      makeTask({ id: 2, updatedOn: '2024-01-01T12:00:00Z' }),
      makeTask({ id: 3, updatedOn: 'also-invalid' }),
    ];

    const result = sortTasksByUpdatedOnDesc(items);

    expect(result[0].id).toBe(2);
    expect(result.map((t) => t.id)).toEqual([2, 1, 3]);
  });

  it('keeps relative order for equal updatedOn (stable)', () => {
    const items = [
      makeTask({ id: 1, updatedOn: '2024-01-01T12:00:00Z' }),
      makeTask({ id: 2, updatedOn: '2024-01-01T12:00:00Z' }),
      makeTask({ id: 3, updatedOn: '2024-01-01T12:00:00Z' }),
    ];

    const result = sortTasksByUpdatedOnDesc(items);

    expect(result.map((t) => t.id)).toEqual([1, 2, 3]);
  });

  it('does not mutate the input array', () => {
    const items = [
      makeTask({ id: 1, updatedOn: '2024-01-01T10:00:00Z' }),
      makeTask({ id: 2, updatedOn: '2024-01-01T12:00:00Z' }),
      makeTask({ id: 3, updatedOn: '2024-01-01T11:00:00Z' }),
    ];
    const before = items.map((t) => ({ ...t }));

    sortTasksByUpdatedOnDesc(items);

    expect(items).toEqual(before);
  });

  it('returns an empty array for empty input', () => {
    expect(sortTasksByUpdatedOnDesc([])).toEqual([]);
  });

  it('handles a single element', () => {
    const items = [makeTask({ id: 1, updatedOn: '2024-01-01T12:00:00Z' })];
    expect(sortTasksByUpdatedOnDesc(items)).toEqual(items);
  });
});
