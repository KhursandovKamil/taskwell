import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from './pagination';

describe('DEFAULT_PAGE_SIZE', () => {
  it('is 20', () => {
    expect(DEFAULT_PAGE_SIZE).toBe(20);
  });
});

describe('PAGE_SIZE_OPTIONS', () => {
  it('is 10, 20, 50, 100, 200', () => {
    expect(PAGE_SIZE_OPTIONS).toEqual([10, 20, 50, 100, 200]);
  });

  it('includes the default page size', () => {
    expect(PAGE_SIZE_OPTIONS).toContain(DEFAULT_PAGE_SIZE);
  });
});
