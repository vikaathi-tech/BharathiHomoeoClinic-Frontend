import { authenticatedRequest } from './authenticatedRequest'
import { useState, useEffect, useCallback, useRef } from 'react'

// Share only requests that are currently running; never cache clinical data
// across navigation, mutations or sessions.
const pendingReads = new Map()
const loadData = (path, sharePending) => {
    const key = JSON.stringify([path, localStorage.getItem('accessToken'), localStorage.getItem('refreshToken')])
    if (sharePending && pendingReads.has(key)) return pendingReads.get(key)
    const pending = (async () => {
        const response = await authenticatedRequest(path)
        if (!response.ok) {
            let message = `Unable to load data (${response.status}).`
            try {
                const error = await response.json()
                message = error.detail || error.message || error.title || message
            } catch { /* Keep the status fallback for non-JSON responses. */ }
            throw new Error(message)
        }
        return response.json()
    })().finally(() => { if (pendingReads.get(key) === pending) pendingReads.delete(key) })
    pendingReads.set(key, pending)
    return pending
}

export function useFetchData(Controller, Action, enabled = true) {
    const [datalist, setDataList] = useState([])
    const [isLoading, setIsLoading] = useState(enabled)
    const [fetchError, setFetchError] = useState(null)
    const loadedPath = useRef(null)
    const generation = useRef(0)
    const path = `${Controller}/${Action}`
    const fetchItems = useCallback(async (sharePending = false) => {
        if (!enabled) return
        const requestGeneration = ++generation.current
        // Polling and explicit refreshes keep the current grid visible.
        setIsLoading(loadedPath.current !== path)
        setFetchError(null)
        try {
            // Explicit refresh after a mutation must not join a read begun
            // before the mutation. Only automatic mount loads are shared.
            const data = await loadData(path, sharePending === true)
            if (requestGeneration !== generation.current) return
            loadedPath.current = path
            setDataList(data)
        } catch (error) {
            if (requestGeneration === generation.current) setFetchError(error.message)
        } finally {
            if (requestGeneration === generation.current) setIsLoading(false)
        }
    }, [path, enabled])

    useEffect(() => {
        if (enabled) fetchItems(true)
        else { setIsLoading(false); setFetchError(null) }
        return () => { generation.current += 1 }
    }, [enabled, fetchItems])

    return { datalist, isLoading, fetchError, fetchItems }
}
