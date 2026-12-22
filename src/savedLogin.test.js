import { getSavedLogin, saveLoginPreference } from './savedLogin'

beforeEach(() => { localStorage.clear(); delete window.PasswordCredential; Object.defineProperty(navigator, 'credentials', { configurable: true, value: undefined }) })

test('only username and opt-in are persisted; password goes to browser manager', async () => {
  const store = jest.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'credentials', { configurable: true, value: { store } })
  window.PasswordCredential = function (options) { Object.assign(this, options) }
  await saveLoginPreference('doctor', 'secret-password', true)
  expect(getSavedLogin()).toEqual({ username: 'doctor', savePassword: true })
  expect(JSON.stringify(localStorage)).not.toContain('secret-password')
  expect(store.mock.calls[0][0]).toMatchObject({ id: 'doctor', password: 'secret-password' })
})

test('opting out removes preference and disables silent credential selection', async () => {
  const preventSilentAccess = jest.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'credentials', { configurable: true, value: { preventSilentAccess } })
  await saveLoginPreference('doctor', 'secret', true)
  await saveLoginPreference('doctor', 'secret', false)
  expect(getSavedLogin().savePassword).toBe(false)
  expect(preventSilentAccess).toHaveBeenCalled()
})

test('unsupported or declined password storage does not block login', async () => {
  window.PasswordCredential = function (options) { Object.assign(this, options) }
  Object.defineProperty(navigator, 'credentials', { configurable: true, value: { store: jest.fn().mockRejectedValue(new Error('Declined')) } })
  await expect(saveLoginPreference('doctor', 'secret', true)).resolves.toBeUndefined()
  expect(getSavedLogin().username).toBe('doctor')
})
