import { useCallback, useEffect, useMemo, useRef } from "react";

export interface DebouncedCallback<A extends unknown[]> {
  /** Schedules the call, replacing any pending one. */
  run: (...args: A) => void;
  /** Drops the pending call, if any. */
  cancel: () => void;
  /** Runs the pending call now, if any. */
  flush: () => void;
}

/**
 * Delays `callback` until calls have stopped for `delayMs`. Unlike `useDebounce`, which
 * debounces a value, this debounces an action (e.g. writing a search term to the URL),
 * and the pending call can be cancelled or flushed. Pending calls are dropped on unmount.
 */
export function useDebouncedCallback<A extends unknown[]>(
  callback: (...args: A) => void,
  delayMs = 300,
): DebouncedCallback<A> {
  const callbackRef = useRef(callback);
  const timerRef = useRef<number | undefined>(undefined);
  const pendingArgsRef = useRef<A | undefined>(undefined);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  const cancel = useCallback(() => {
    window.clearTimeout(timerRef.current);
    timerRef.current = undefined;
    pendingArgsRef.current = undefined;
  }, []);

  const flush = useCallback(() => {
    const args = pendingArgsRef.current;
    cancel();
    if (args) callbackRef.current(...args);
  }, [cancel]);

  useEffect(() => cancel, [cancel]);

  const run = useCallback(
    (...args: A) => {
      window.clearTimeout(timerRef.current);
      pendingArgsRef.current = args;
      timerRef.current = window.setTimeout(flush, delayMs);
    },
    [flush, delayMs],
  );

  return useMemo(() => ({ run, cancel, flush }), [run, cancel, flush]);
}
