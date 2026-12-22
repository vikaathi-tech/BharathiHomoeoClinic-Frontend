import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import Login from './Login'
import { saveLoginPreference } from '../../../savedLogin'

jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }), { virtual: true })
jest.mock('react-toastify', () => ({ toast: { success: jest.fn() } }))
jest.mock('../../../savedLogin', () => ({
  getSavedLogin: () => ({ username: 'doctor', savePassword: true }),
  getSavedPassword: async () => 'saved-password',
  saveLoginPreference: jest.fn(),
}))

test('show/hide password is visible and save preference is applied only on successful login', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  const host = document.createElement('div'); document.body.appendChild(host)
  const root = createRoot(host)
  const originalFetch = global.fetch
  global.fetch = jest.fn().mockResolvedValueOnce({ ok: false, status: 401, text: async () => JSON.stringify({ message: 'Invalid credentials' }) })
    .mockResolvedValueOnce({ ok: true, text: async () => JSON.stringify({ accessToken: 'access', refreshToken: { token: 'refresh', expiryDate: 'later' }, errorMsg: null }) })
  saveLoginPreference.mockClear()
  try {
    await act(async () => root.render(<Login />))
    const password = host.querySelector('#login-password')
    expect(password.type).toBe('password')
    expect(password.value).toBe('saved-password')
    await act(async () => host.querySelector('[aria-label="Show password"]').click())
    expect(password.type).toBe('text')
    await act(async () => host.querySelector('[aria-label="Hide password"]').click())
    expect(password.type).toBe('password')
    expect(host.querySelector('#save-password').checked).toBe(true)
    await act(async () => host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
    expect(saveLoginPreference).not.toHaveBeenCalled()
    await act(async () => host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
    expect(JSON.parse(global.fetch.mock.calls[1][1].body)).toEqual({ UserName: 'doctor', Password: 'saved-password' })
    expect(saveLoginPreference).toHaveBeenCalledWith('doctor', 'saved-password', true)
  } finally { await act(async () => root.unmount()); host.remove(); global.fetch = originalFetch }
})
