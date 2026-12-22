import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import OnlineAppointmentPortal from './OnlineAppointmentPortal'
import { authenticatedRequest } from '../authenticatedRequest'
import { PostData } from '../ApiPost'
jest.mock('../authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))
jest.mock('../ApiPost', () => ({ PostData: jest.fn() }))
jest.mock('@coreui/react', () => {
  const React = require('react')
  const box = ({ children }) => <div>{children}</div>
  return { CModal: box, CModalBody: box, CModalFooter: box, CModalHeader: box, CModalTitle: box, CAlert: box, CSpinner: box, CButton: ({ children, onClick, disabled }) => <button onClick={onClick} disabled={disabled}>{children}</button> }
})

let root, host
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  jest.clearAllMocks()
  host = document.createElement('div'); root = createRoot(host)
})
afterEach(async () => { await act(async () => root.unmount()) })
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
const load = async (changes = {}) => {
  authenticatedRequest.mockResolvedValue({ ok: true, json: async () => ({ name: 'Patient A', date: today(), time: '10:00', status: 'approved', online_platform: 'jitsi', ...changes }) })
  await act(async () => root.render(<OnlineAppointmentPortal appointmentId={22} onClose={jest.fn()} />))
}

test('loads the selected booking through HMS and opens its video without a portal login', async () => {
  await load()
  expect(authenticatedRequest).toHaveBeenCalledWith('OnlineAppointment/GetByAppointment/22', expect.any(Object))
  expect(host.textContent).toContain('Patient A')
  const meeting = { opener: {}, location: { href: '' }, close: jest.fn() }
  const open = jest.spyOn(window, 'open').mockReturnValue(meeting)
  PostData.mockResolvedValue({ url: 'https://meet.jit.si/vhc-test' })
  try {
    await act(async () => [...host.querySelectorAll('button')].find(b => b.textContent === 'Start video consultation').click())
    expect(PostData).toHaveBeenCalledWith('OnlineAppointment', 'Start/22', {})
    expect(meeting.location.href).toBe('https://meet.jit.si/vhc-test')
    expect(meeting.opener).toBeNull()
  } finally { open.mockRestore() }
})

test.each([{ status: 'pending' }, { isClosed: true }, { date: '2000-01-01' }])('does not start unavailable appointments: %j', async changes => {
  await load(changes)
  expect([...host.querySelectorAll('button')].find(b => b.textContent === 'Start video consultation').disabled).toBe(true)
})

test('shows server errors when a meeting is not prepared and closes the blank window', async () => {
  await load()
  const meeting = { location: {}, close: jest.fn() }
  const open = jest.spyOn(window, 'open').mockReturnValue(meeting)
  PostData.mockRejectedValue(new Error('The video meeting is not prepared yet.'))
  try {
    await act(async () => [...host.querySelectorAll('button')].find(b => b.textContent === 'Start video consultation').click())
    expect(host.textContent).toContain('The video meeting is not prepared yet.')
    expect(meeting.close).toHaveBeenCalled()
  } finally { open.mockRestore() }
})
