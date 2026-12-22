import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import AccountSettings from './AccountSettings'
import { useAuthorization } from '../../AuthorizationContext'
import { authenticatedRequest } from '../../authenticatedRequest'

jest.mock('../../AuthorizationContext', () => ({ useAuthorization: jest.fn() }))
jest.mock('../../authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))
let root, host
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  window.matchMedia = jest.fn(() => ({ matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn() }))
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
  authenticatedRequest.mockReset()
  useAuthorization.mockReturnValue({ hasPermission: code => code === 'ADMIN.ACCESS' })
})
afterEach(async () => { await act(async () => root.unmount()); host.remove() })
const render = () => act(async () => root.render(<AccountSettings visible onClose={() => {}} />))
const button = () => [...document.querySelectorAll('button')].find(item => item.textContent === 'DB Backup')

test('admin can request an emailed backup with progress and success feedback', async () => {
  let finish
  authenticatedRequest.mockReturnValue(new Promise(resolve => { finish = resolve }))
  await render()
  await act(async () => button().click())
  expect(authenticatedRequest).toHaveBeenCalledWith('DatabaseBackup/Send', { method: 'POST' })
  expect(document.body.textContent).toContain('Backing up and sending…')
  expect([...document.querySelectorAll('button')].find(item => item.textContent.includes('Backing up')).disabled).toBe(true)
  await act(async () => finish({ ok: true, json: async () => ({ message: 'Backup ZIP sent.' }) }))
  expect(document.body.textContent).toContain('Backup ZIP sent.')
  expect(button().disabled).toBe(false)
})

test('backup failures are visible and the action can be retried', async () => {
  authenticatedRequest.mockResolvedValue({ ok: false, json: async () => ({ message: 'A database backup is already running.' }) })
  await render()
  await act(async () => button().click())
  expect(document.body.textContent).toContain('A database backup is already running.')
  expect(button().disabled).toBe(false)
})

test('backup is hidden without admin permission', async () => {
  useAuthorization.mockReturnValue({ hasPermission: () => false })
  await render()
  expect(button()).toBeUndefined()
  expect(authenticatedRequest).not.toHaveBeenCalled()
})
