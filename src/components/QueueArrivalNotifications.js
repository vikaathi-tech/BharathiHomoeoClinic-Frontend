import { useEffect, useRef } from 'react'

import { toast } from 'react-toastify'
import { authenticatedRequest } from '../authenticatedRequest'

const storedIds = (storageKey) => {
  try {
    const ids = JSON.parse(sessionStorage.getItem(storageKey))
    return Array.isArray(ids) ? new Set(ids) : null
  } catch { return null }
}

// Keep polling independent of grid/form data hooks and route component lifetimes.
const QueueArrivalNotifications = ({ enabled, channel }) => {
  const { storageKey, path, selectItems, itemKey, message, toastPrefix, changeEvent } = channel
  const seen = useRef(storedIds(storageKey))
  const activeToasts = useRef(new Set())

  useEffect(() => {
    if (!enabled) return
    let stopped = false
    let inFlight = false
    let timer
    let request
    const toastIds = activeToasts.current
    const poll = async () => {
      if (stopped || inFlight) return
      window.clearTimeout(timer)
      inFlight = true
      request = new AbortController()
      const timeout = window.setTimeout(() => request.abort(), 15000)
      try {
        const response = await authenticatedRequest(path, {
          cache: 'no-store', signal: request.signal,
        })
        if (!response.ok) throw new Error('Unable to refresh queue.')
        const queue = await response.json()
        if (stopped || request.signal.aborted) return
        if (!Array.isArray(queue)) throw new Error('Invalid queue response.')
        const ready = selectItems(queue)
        if (seen.current !== null) {
          ready.filter(item => !seen.current.has(itemKey(item))).forEach(item => {
            const toastId = `${toastPrefix}-${itemKey(item)}`
            toastIds.add(toastId)
            toast.info(message(item), {
              toastId, autoClose: 8000,
              onClose: () => toastIds.delete(toastId),
            })
          })
        }
        const currentIds = new Set(ready.map(itemKey))
        const changed = seen.current !== null && (seen.current.size !== currentIds.size || [...currentIds].some(id => !seen.current.has(id)))
        seen.current = currentIds
        if (changed && changeEvent) window.dispatchEvent(new Event(changeEvent))
        try { sessionStorage.setItem(storageKey, JSON.stringify([...seen.current])) } catch { /* In-memory deduplication still works. */ }
      } catch {
        // Preserve the last successful baseline through transient network/auth errors.
      } finally {
        window.clearTimeout(timeout)
        inFlight = false
        if (!stopped) timer = window.setTimeout(poll, 5000)
      }
    }
    const refresh = () => { if (document.visibilityState !== 'hidden') poll() }
    poll()
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      stopped = true
      window.clearTimeout(timer)
      request?.abort()
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', refresh)
      toastIds.forEach(id => toast.dismiss(id))
      toastIds.clear()
    }
  }, [enabled, storageKey, path, selectItems, itemKey, message, toastPrefix, changeEvent])

  return null
}

export default QueueArrivalNotifications


