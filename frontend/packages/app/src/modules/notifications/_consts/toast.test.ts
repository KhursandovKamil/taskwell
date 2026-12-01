import { MAX_TOASTS, AUTO_CLOSE_MS, TOAST_EXIT_MS } from './toast';

describe('toast constants', () => {
  it('MAX_TOASTS is 5', () => {
    expect(MAX_TOASTS).toBe(5);
  });

  it('AUTO_CLOSE_MS is 2000 (2 seconds)', () => {
    expect(AUTO_CLOSE_MS).toBe(2000);
  });

  it('TOAST_EXIT_MS is 300 (exit animation)', () => {
    expect(TOAST_EXIT_MS).toBe(300);
  });
});
