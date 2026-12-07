import { useEffect, useRef, useState } from "react"

/**
 * Loads data for the current `key` and exposes { data, error, loading }.
 * Loading is derived (the result belongs to an older key) rather than set
 * inside the effect, so changing filters or retrying never triggers a
 * synchronous cascading render. Responses for stale keys are ignored.
 *
 * @template T
 * @param {string} key - changes whenever the request should be re-run
 * @param {() => Promise<T>} load - called with the latest inputs for `key`
 * @returns {{ data: T|null, error: string, loading: boolean, setData: (fn: (data: T) => T) => void }}
 */
export function useApiResource(key, load) {
  const [result, setResult] = useState({ key: null, data: null, error: "" })

  // Always call the latest `load` (it closes over the current inputs) while
  // only re-running when `key` changes.
  const loadRef = useRef(load)
  useEffect(() => {
    loadRef.current = load
  })

  useEffect(() => {
    let cancelled = false
    loadRef.current()
      .then((data) => {
        if (!cancelled) setResult({ key, data, error: "" })
      })
      .catch((err) => {
        if (!cancelled) setResult((prev) => ({ key, data: prev.data, error: err.message }))
      })
    return () => {
      cancelled = true
    }
  }, [key])

  const setData = (fn) => setResult((prev) => ({ ...prev, data: fn(prev.data) }))

  return { data: result.data, error: result.key === key ? result.error : "", loading: result.key !== key, setData }
}
