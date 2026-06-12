import { useEffect, useRef } from 'react';

// Runs `effect` after `value` has been stable for `delayMs`.
export function useDebouncedEffect<T>(value: T, delayMs: number, effect: (v: T) => void): void {
  const handlerRef = useRef(effect);
  handlerRef.current = effect;

  useEffect(() => {
    const id = setTimeout(() => handlerRef.current(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
}
