import { useEffect } from 'react'

// Refresh only the grid data; form/modal state remains owned by its page.
export default function useQueueGridRefresh(stage, refresh) {
  useEffect(() => {
    const event = `clinic:${stage}-queue-changed`
    const update = () => refresh()
    window.addEventListener(event, update)
    return () => window.removeEventListener(event, update)
  }, [stage, refresh])
}
