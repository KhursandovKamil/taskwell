import { act, renderHook } from '@testing-library/react';
import useCallbackDebounce from './useCallbackDebounce';

describe('useCallbackDebounce', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('calls onEvent immediately and onTimeout after ms', () => {
    const onEvent = jest.fn();
    const onTimeout = jest.fn();
    const { result } = renderHook(() =>
      useCallbackDebounce<string>({ onEvent, onTimeout, ms: 300 }, []),
    );
    act(() => result.current('a'));
    expect(onEvent).toHaveBeenCalledWith('a');
    expect(onTimeout).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(299));
    expect(onTimeout).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(1));
    expect(onTimeout).toHaveBeenCalledWith('a');
  });

  it('resets the timer and only fires with the last value', () => {
    const onTimeout = jest.fn();
    const { result } = renderHook(() =>
      useCallbackDebounce<string>({ onTimeout, ms: 300 }, []),
    );
    act(() => result.current('a'));
    act(() => jest.advanceTimersByTime(200));
    act(() => result.current('b'));
    act(() => jest.advanceTimersByTime(200));
    expect(onTimeout).not.toHaveBeenCalled();
    act(() => jest.advanceTimersByTime(100));
    expect(onTimeout).toHaveBeenCalledTimes(1);
    expect(onTimeout).toHaveBeenCalledWith('b');
  });

  it('works without onEvent', () => {
    const onTimeout = jest.fn();
    const { result } = renderHook(() =>
      useCallbackDebounce<number>({ onTimeout, ms: 10 }, []),
    );
    act(() => result.current(1));
    act(() => jest.advanceTimersByTime(10));
    expect(onTimeout).toHaveBeenCalledWith(1);
  });
});
