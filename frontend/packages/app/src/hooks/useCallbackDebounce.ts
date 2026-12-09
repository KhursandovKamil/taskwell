import { useCallback, useRef } from 'react';

export default function useCallbackDebounce<T>(
  {
    onEvent,
    onTimeout,
    ms,
  }: {
    onEvent?: (param: T) => void;
    onTimeout: (param: T) => void;
    ms: number;
  },
  deps: Array<any>,
) {
  const dependencies = [...deps, ms];
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const ref = useCallback((param: T) => {
    if (onEvent) onEvent(param);

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = setTimeout(() => {
      if (onTimeout) onTimeout(param);
    }, ms);
  }, dependencies);

  return ref;
}
