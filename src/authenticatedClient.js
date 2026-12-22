// One coordinator for every protected web request. JWT decoding schedules refresh;
// signature validation and authorization remain the server's responsibility.
export function createAuthenticatedClient({ baseUrl, storage, fetchImpl, now = Date.now, withRefreshLock = action => action(), onExpired = () => {} }) {
  let refreshing = null
  const base = baseUrl.replace(/\/+$/, '')
  const session = () => ({ accessToken: storage.getItem('accessToken'), refreshToken: storage.getItem('refreshToken') })
  const same = (left, right) => left.accessToken === right.accessToken && left.refreshToken === right.refreshToken
  const expired = () => new Error('Session expired. Please login again.')
  const needsRefresh = token => {
    if (!token) return true
    try {
      const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
      const { exp } = JSON.parse(atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')))
      return !Number.isFinite(exp) || exp * 1000 <= now() + 5000
    } catch { return true }
  }
  const clearSession = expected => {
    if (expected && !same(session(), expected)) return
    storage.removeItem('accessToken')
    storage.removeItem('refreshToken')
    storage.removeItem('refreshTokenExpiry')
    onExpired()
  }
  const refresh = snapshot => {
    if (refreshing && same(refreshing.snapshot, snapshot)) return refreshing.promise
    const flight = { snapshot }
    refreshing = flight
    flight.promise = Promise.resolve().then(() => withRefreshLock(async () => {
      const current = session()
      // Another tab/request may already have refreshed while we waited for the lock.
      if (!same(current, snapshot)) {
        if (current.accessToken && !needsRefresh(current.accessToken)) return current
        throw expired()
      }
      if (!snapshot.refreshToken) { clearSession(snapshot); throw expired() }
      const response = await fetchImpl(`${base}/Auth/refreshtoken`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken: snapshot.refreshToken }),
      })
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) { clearSession(snapshot); throw expired() }
        throw new Error(`Unable to renew your session (${response.status}). Please retry.`)
      }
      const tokens = await response.json()
      if (!tokens?.accessToken || !tokens?.refreshToken?.token) throw new Error('Invalid session refresh response. Please sign in again.')
      // A pending refresh must not restore a session after logout or overwrite a new login.
      if (!same(session(), snapshot)) throw expired()
      storage.setItem('accessToken', tokens.accessToken)
      storage.setItem('refreshToken', tokens.refreshToken.token)
      storage.setItem('refreshTokenExpiry', tokens.refreshToken.expiryDate || '')
      return session()
    })).finally(() => { if (refreshing === flight) refreshing = null })
    return flight.promise
  }
  return {
    clearSession: () => clearSession(),
    async request(path, options = {}) {
      const url = /^https?:\/\//i.test(path) ? path : `${base}/${path.replace(/^\/+/, '')}`
      if (!url.startsWith(`${base}/`)) throw new Error('Authenticated requests must use the clinic API.')
      let tokens = session()
      if (refreshing && same(refreshing.snapshot, tokens)) tokens = await refreshing.promise
      else if (needsRefresh(tokens.accessToken)) tokens = await refresh(tokens)
      const send = auth => fetchImpl(url, {
        ...options,
        headers: {
          ...(options.body && !(typeof FormData !== 'undefined' && options.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
          ...options.headers, Authorization: `Bearer ${auth.accessToken}`,
        },
      })
      let response = await send(tokens)
      if (response.status === 401) {
        const latest = session()
        tokens = !same(latest, tokens) && !needsRefresh(latest.accessToken) ? latest : await refresh(latest)
        response = await send(tokens)
        if (response.status === 401) { clearSession(tokens); throw expired() }
      }
      return response
    },
  }
}
