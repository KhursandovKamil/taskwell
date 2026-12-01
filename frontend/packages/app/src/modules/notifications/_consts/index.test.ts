import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from './index';
import {
  DEFAULT_PAGE_SIZE as SHARED_DEFAULT_PAGE_SIZE,
  PAGE_SIZE_OPTIONS as SHARED_PAGE_SIZE_OPTIONS,
} from '@consts/pagination';

describe('notifications module pagination consts', () => {
  it('imports the shared default page size (no local copy)', () => {
    expect(DEFAULT_PAGE_SIZE).toBe(SHARED_DEFAULT_PAGE_SIZE);
    expect(DEFAULT_PAGE_SIZE).toBe(20);
  });

  it('imports the shared page size options (no local copy)', () => {
    expect(PAGE_SIZE_OPTIONS).toBe(SHARED_PAGE_SIZE_OPTIONS);
    expect(PAGE_SIZE_OPTIONS).toEqual([10, 20, 50, 100, 200]);
  });
});
