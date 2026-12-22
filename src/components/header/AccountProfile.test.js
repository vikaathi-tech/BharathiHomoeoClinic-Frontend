import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import AccountProfile from './AccountProfile'
import AppHeaderDropdown from './AppHeaderDropdown'
import { useAuthorization } from '../../AuthorizationContext'
import { authenticatedRequest } from '../../authenticatedRequest'

jest.mock('../../AuthorizationContext', () => ({ useAuthorization: jest.fn() }))
jest.mock('../../authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))
let root, host
const refreshProfile = jest.fn()
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  window.matchMedia = jest.fn(() => ({ matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn(), addListener: jest.fn(), removeListener: jest.fn() }))
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
  authenticatedRequest.mockReset(); refreshProfile.mockClear()
})
afterEach(async () => { await act(async () => root.unmount()); host.remove() })

test.each([false, true])('profile details and photo upload, existing photo %s', async hasPhoto => {
  useAuthorization.mockReturnValue({ account: { firstName: 'Test', lastName: 'Doctor', userName: 'doctor', email: 'doctor@example.com', roleName: 'Doctor', hasPhoto }, refreshProfile })
  authenticatedRequest.mockResolvedValue({ ok: true })
  await act(async () => root.render(<AccountProfile visible onClose={() => {}} />))
  expect(document.body.textContent).toContain('doctor@example.com')
  expect(document.body.textContent).toContain(hasPhoto ? 'Change Photo' : 'Add Photo')
  const input = document.querySelector('input[type="file"]')
  Object.defineProperty(input, 'files', { configurable: true, value: [new File(['image'], 'photo.png', { type: 'image/png' })] })
  await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })))
  expect(authenticatedRequest).toHaveBeenCalledWith('Auth/profile/photo', expect.objectContaining({ method: 'POST', body: expect.any(FormData) }))
  expect(refreshProfile).toHaveBeenCalledTimes(1)
  expect(document.body.textContent).toContain('Profile photo saved.')
})

test('invalid photo is rejected before upload', async () => {
  useAuthorization.mockReturnValue({ account: {}, refreshProfile })
  await act(async () => root.render(<AccountProfile visible onClose={() => {}} />))
  const input = document.querySelector('input[type="file"]')
  Object.defineProperty(input, 'files', { value: [new File(['text'], 'text.txt', { type: 'text/plain' })] })
  await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })))
  expect(authenticatedRequest).not.toHaveBeenCalled()
  expect(document.body.textContent).toContain('up to 2 MB')
})

test('account dropdown contains only Profile, Settings and Logout', async () => {
  useAuthorization.mockReturnValue({ account: { firstName: 'Test' }, refreshProfile })
  await act(async () => root.render(<AppHeaderDropdown />))
  await act(async () => host.querySelector('[aria-label="Account menu"]').click())
  expect([...document.querySelectorAll('.dropdown-item')].map(item => item.textContent)).toEqual(['Profile', 'Settings', 'Logout'])
  await act(async () => [...document.querySelectorAll('.dropdown-item')].find(item => item.textContent === 'Profile').click())
  expect(document.querySelector('[role="dialog"] .modal-title').textContent).toBe('My Profile')
})

test('photo upload displays progress and retains retry after a server error', async () => {
  useAuthorization.mockReturnValue({ account: {}, refreshProfile })
  let release
  authenticatedRequest.mockImplementation(() => new Promise(resolve => { release = resolve }))
  await act(async () => root.render(<AccountProfile visible onClose={() => {}} />))
  const input = document.querySelector('input[type="file"]')
  Object.defineProperty(input, 'files', { value: [new File(['image'], 'photo.png', { type: 'image/png' })] })
  await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })))
  expect(document.body.textContent).toContain('Uploading...')
  expect(input.disabled).toBe(true)
  await act(async () => release({ ok: false, json: async () => ({ message: 'Upload rejected' }) }))
  expect(document.body.textContent).toContain('Upload rejected')
  expect(input.disabled).toBe(false)
  expect(refreshProfile).not.toHaveBeenCalled()
})
