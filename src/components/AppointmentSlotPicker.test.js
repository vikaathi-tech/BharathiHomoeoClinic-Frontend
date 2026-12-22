import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import AppointmentSlotPicker from './AppointmentSlotPicker'
import { authenticatedRequest } from '../authenticatedRequest'
jest.mock('../authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))
test('available slots are selectable, booked slots are disabled, and selections use the scheduled start time', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  authenticatedRequest.mockResolvedValue({ ok: true, json: async () => ({ slotDetails: [{ start: '09:00', end: '09:30', booked: true }, { start: '10:00', end: '10:30', booked: false }] }) })
  const host = document.createElement('div'), root = createRoot(host), onChange = jest.fn()
  try {
    await act(async () => root.render(<AppointmentSlotPicker doctorId={1} date="2026-11-01" value="" onChange={onChange} />))
    expect(authenticatedRequest).toHaveBeenCalledWith('OnlineAppointment/Availability?doctorId=1&date=2026-11-01', expect.any(Object))
    const buttons = host.querySelectorAll('button')
    expect(buttons[0].disabled).toBe(true)
    expect(buttons[0].textContent).toContain('Booked')
    await act(async () => buttons[1].click())
    expect(onChange).toHaveBeenCalledWith('10:00')
  } finally { await act(async () => root.unmount()) }
})
