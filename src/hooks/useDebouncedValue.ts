import { useEffect, useState } from 'react'

/**
 * Returns a debounced copy of `value`. The debounced value updates only after
 * `delayMs` have passed without any new updates to `value` — useful for
 * throttling expensive operations (e.g. live preview API calls) tied to
 * fast-changing input.
 */
export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const handle = window.setTimeout(() => setDebounced(value), delayMs)
    return () => window.clearTimeout(handle)
  }, [value, delayMs])

  return debounced
}
