import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import AppointmentSlots from './AppointmentSlots'
import { authenticatedRequest } from '../../../authenticatedRequest'
jest.mock('../../../authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))

function input(node, value) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(node, value)
  node.dispatchEvent(new Event('input', { bubbles: true }))
}
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  authenticatedRequest.mockReset()
})

test('copy Monday across the row, clear weekend cells, and save only weekday times', async () => {
  authenticatedRequest.mockResolvedValueOnce({ ok: true, json: async () => ({ durationMinutes: 30, rows: [] }) })
  authenticatedRequest.mockResolvedValueOnce({ ok: true, json: async () => ({}) })
  const host = document.createElement('div'); document.body.appendChild(host)
  const root = createRoot(host)
  try {
    await act(async () => root.render(<AppointmentSlots />))
    await act(async () => input(host.querySelector('[aria-label="Monday start time 1"]'), '09:30'))
    const checkbox = host.querySelector('[aria-label="Mark All row 1"]')
    await act(async () => checkbox.click())
    for (const day of ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']) {
      expect(host.querySelector(`[aria-label="${day} start time 1"]`).value).toBe('09:30')
    }
    expect(checkbox.checked).toBe(true)
    await act(async () => host.querySelector('[aria-label="Clear Saturday time 1"]').click())
    await act(async () => host.querySelector('[aria-label="Clear Sunday time 1"]').click())
    expect(checkbox.checked).toBe(false)
    expect(host.querySelector('[aria-label="Monday start time 1"]').value).toBe('09:30')
    expect(host.querySelector('[aria-label="Saturday start time 1"]').value).toBe('')
    expect(host.querySelector('[aria-label="Sunday start time 1"]').value).toBe('')
    await act(async () => host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
    expect(JSON.parse(authenticatedRequest.mock.calls[1][1].body).rows).toEqual([
      { sunday: null, monday: '09:30:00', tuesday: '09:30:00', wednesday: '09:30:00', thursday: '09:30:00', friday: '09:30:00', saturday: null },
    ])
    expect(host.querySelector('[aria-label="Remove slot row 1"]').textContent).toBe('−')
    await act(async () => host.querySelector('[aria-label="Remove slot row 1"]').click())
    expect(host.querySelectorAll('tbody tr')).toHaveLength(1)
    expect(host.querySelector('[aria-label="Monday start time 1"]').value).toBe('')
  } finally { await act(async () => root.unmount()); host.remove() }
})

test('weekly headers, Enter adds/focuses the next day row, and save converts duration to minutes', async () => {
  authenticatedRequest.mockResolvedValueOnce({ ok: true, json: async () => ({ durationMinutes: 30, rows: [{ monday: '09:00:00' }] }) })
  authenticatedRequest.mockResolvedValueOnce({ ok: true, json: async () => ({ message: 'Saved' }) })
  const host = document.createElement('div'); document.body.appendChild(host)
  const root = createRoot(host)
  try {
    await act(async () => root.render(<AppointmentSlots />))
    expect([...host.querySelectorAll('th')].map((cell) => cell.textContent).slice(0, 7)).toEqual(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'])
    const monday = host.querySelector('[aria-label="Monday start time 2"]')
    await act(async () => input(monday, '10:00'))
    expect(host.querySelector('[aria-label="Monday start time 3"]')).not.toBeNull()
    await act(async () => monday.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })))
    expect(document.activeElement).toBe(host.querySelector('[aria-label="Monday start time 3"]'))
    await act(async () => input(host.querySelector('#slot-duration'), '00:45'))
    await act(async () => host.querySelector('form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })))
    const [path, options] = authenticatedRequest.mock.calls[1]
    expect(path).toBe('AppointmentSlot/Save')
    expect(JSON.parse(options.body)).toEqual({ durationMinutes: 45, rows: [
      { sunday: null, monday: '09:00:00', tuesday: null, wednesday: null, thursday: null, friday: null, saturday: null },
      { sunday: null, monday: '10:00:00', tuesday: null, wednesday: null, thursday: null, friday: null, saturday: null },
    ] })
    expect(host.textContent).toContain('Appointment slots saved')
  } finally { await act(async () => root.unmount()); host.remove() }
})

test('failed load cannot overwrite the schedule with an empty form', async () => {
  authenticatedRequest.mockRejectedValue(new Error('Unable to load schedule'))
  const host = document.createElement('div'); const root = createRoot(host)
  try {
    await act(async () => root.render(<AppointmentSlots />))
    expect(host.querySelector('form')).toBeNull()
    expect(host.textContent).toContain('Retry loading schedule')
  } finally { await act(async () => root.unmount()) }
})
