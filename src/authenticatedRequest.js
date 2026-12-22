import config from './Config.json'
import { createAuthenticatedClient } from './authenticatedClient'

const client = createAuthenticatedClient({
  baseUrl: config.API_URL,
  storage: localStorage,
  fetchImpl: (...args) => fetch(...args),
  withRefreshLock: action => navigator.locks?.request
    ? navigator.locks.request('clinic-session-refresh', action)
    : action(),
  onExpired: () => window.dispatchEvent(new Event('authChanged')),
})

export const authenticatedRequest = (path, options) => client.request(path, options)
export const clearSession = () => client.clearSession()
