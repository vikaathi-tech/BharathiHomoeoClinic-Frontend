import { createAuthenticatedClient } from './authenticatedClient'

const jwt = exp => `header.${btoa(JSON.stringify({ exp }))}.signature`
const response = (status, data) => ({ status, ok: status >= 200 && status < 300, json: async () => data })
const setup = (exp = 1) => {
  const values = new Map([['accessToken', jwt(exp)], ['refreshToken', 'old-refresh']])
  const storage = { getItem: key => values.get(key), setItem: (key, value) => values.set(key, value), removeItem: key => values.delete(key) }
  const fetchImpl = jest.fn()
  const onExpired = jest.fn()
  const client = createAuthenticatedClient({ baseUrl: 'https://clinic/api', storage, fetchImpl, now: () => 100000, onExpired })
  const renewed = response(200, { accessToken: jwt(1000), refreshToken: { token: 'new-refresh' } })
  return { client, storage, fetchImpl, onExpired, renewed }
}

test('three expired-token requests refresh once before sending API calls', async () => {
  const { client, fetchImpl, renewed } = setup()
  fetchImpl.mockResolvedValueOnce(renewed).mockResolvedValue(response(200, []))
  await Promise.all(['Billing', 'ConsultationFee', 'Procedure'].map(path => client.request(path)))
  expect(fetchImpl).toHaveBeenCalledTimes(4)
  expect(fetchImpl.mock.calls[0][0]).toMatch(/Auth\/refreshtoken$/)
  fetchImpl.mock.calls.slice(1).forEach(([, options]) => expect(options.headers.Authorization).toBe(`Bearer ${jwt(1000)}`))
})

test('late 401 reuses the token already refreshed by another request', async () => {
  const { client, fetchImpl, renewed } = setup(500)
  let release
  const delayed = new Promise(resolve => { release = resolve })
  fetchImpl.mockImplementation((url, options) => {
    if (url.endsWith('refreshtoken')) return Promise.resolve(renewed)
    if (options.headers.Authorization === `Bearer ${jwt(500)}`) return url.endsWith('slow') ? delayed : Promise.resolve(response(401))
    return Promise.resolve(response(200))
  })
  const slow = client.request('slow')
  await client.request('fast')
  release(response(401))
  await slow
  expect(fetchImpl.mock.calls.filter(([url]) => url.endsWith('refreshtoken'))).toHaveLength(1)
})

test.each([401, 403, 500])('refresh status %s expires only rejected sessions', async status => {
  const { client, fetchImpl, storage, onExpired } = setup()
  fetchImpl.mockResolvedValue(response(status))
  await expect(client.request('Billing')).rejects.toThrow(status === 500 ? 'Please retry' : 'Session expired')
  expect(onExpired).toHaveBeenCalledTimes(status === 500 ? 0 : 1)
  expect(Boolean(storage.getItem('refreshToken'))).toBe(status === 500)
})

test('logout while refresh is pending cannot restore credentials', async () => {
  const { client, fetchImpl, storage, renewed } = setup()
  let release
  fetchImpl.mockImplementation(() => new Promise(resolve => { release = resolve }))
  const pending = client.request('Billing')
  await Promise.resolve()
  client.clearSession()
  release(renewed)
  await expect(pending).rejects.toThrow('Session expired')
  expect(storage.getItem('accessToken')).toBeUndefined()
})

test.each(['POST', 'PUT', 'DELETE'])('%s retries preserve JSON bodies', async method => {
  const { client, fetchImpl, renewed } = setup(500)
  fetchImpl.mockResolvedValueOnce(response(401)).mockResolvedValueOnce(renewed).mockResolvedValueOnce(response(200))
  await client.request('CaseHistory/SaveDetails', { method, body: '{"pastHistory":"Saved"}' })
  expect(fetchImpl.mock.calls[2][1]).toMatchObject({ method, body: '{"pastHistory":"Saved"}', headers: { 'Content-Type': 'application/json' } })
})

test('attachment requests keep browser-generated multipart headers', async () => {
  const { client, fetchImpl } = setup(500)
  fetchImpl.mockResolvedValue(response(200))
  const body = new FormData()
  body.append('file', new Blob(['test']), 'test.txt')
  await client.request('CaseHistory/UploadInvestigationAttachment', { method: 'POST', body })
  expect(fetchImpl.mock.calls[0][1].body).toBe(body)
  expect(fetchImpl.mock.calls[0][1].headers['Content-Type']).toBeUndefined()
})

test('a second 401 ends the session without an infinite retry', async () => {
  const { client, fetchImpl, renewed, onExpired } = setup(500)
  fetchImpl.mockResolvedValueOnce(response(401)).mockResolvedValueOnce(renewed).mockResolvedValueOnce(response(401))
  await expect(client.request('Billing')).rejects.toThrow('Session expired')
  expect(fetchImpl).toHaveBeenCalledTimes(3)
  expect(onExpired).toHaveBeenCalledTimes(1)
})

test('permission denial does not revoke the session', async () => {
  const { client, fetchImpl, onExpired } = setup(500)
  fetchImpl.mockResolvedValue(response(403))
  expect((await client.request('Billing')).status).toBe(403)
  expect(onExpired).not.toHaveBeenCalled()
})

test('two tabs sharing the refresh lock rotate credentials only once', async () => {
  const { storage, renewed } = setup()
  let queue = Promise.resolve()
  const withRefreshLock = action => {
    const next = queue.then(action)
    queue = next.catch(() => {})
    return next
  }
  const fetchImpl = jest.fn(async url => url.endsWith('refreshtoken') ? renewed : response(200))
  const makeTab = () => createAuthenticatedClient({ baseUrl: 'https://clinic/api', storage, fetchImpl, now: () => 100000, withRefreshLock })
  await Promise.all([makeTab().request('Billing'), makeTab().request('Procedure')])
  expect(fetchImpl.mock.calls.filter(([url]) => url.endsWith('refreshtoken'))).toHaveLength(1)
})

test('a failed network refresh retains credentials for retry', async () => {
  const { client, fetchImpl, storage, renewed, onExpired } = setup()
  fetchImpl.mockRejectedValueOnce(new Error('Network unavailable'))
  await expect(client.request('Billing')).rejects.toThrow('Network unavailable')
  expect(storage.getItem('refreshToken')).toBe('old-refresh')
  expect(onExpired).not.toHaveBeenCalled()
  fetchImpl.mockResolvedValueOnce(renewed).mockResolvedValueOnce(response(200))
  expect((await client.request('Billing')).ok).toBe(true)
})
