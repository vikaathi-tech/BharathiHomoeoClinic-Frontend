import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import AppointmentTimePicker from './AppointmentTimePicker'
import { authenticatedRequest } from '../authenticatedRequest'
jest.mock('../authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))
test('in-person time selection warns about occupied appointments and excludes the edited appointment', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  authenticatedRequest.mockResolvedValue({ ok: true, json: async () => ({ booked: true, message: 'This time overlaps an existing online or in-person appointment. Choose another time.' }) })
  const host = document.createElement('div'), root = createRoot(host)
  try {
    await act(async () => root.render(<AppointmentTimePicker doctorId={2} date="2026-11-01" value="09:00" appointmentId={42} onChange={() => {}} />))
    expect(authenticatedRequest).toHaveBeenCalledWith('Appointment/CheckAvailability?doctorId=2&date=2026-11-01&time=09%3A00&excludeAppointmentId=42', expect.any(Object))
    expect(host.querySelector('[role="alert"]').textContent).toContain('online or in-person')
    authenticatedRequest.mockResolvedValue({ ok: true, json: async () => ({ booked: false }) })
    await act(async () => root.render(<AppointmentTimePicker doctorId={2} date="2026-11-01" value="10:00" appointmentId={42} onChange={() => {}} />))
    expect(host.querySelector('[role="alert"]')).toBeNull()
  } finally { await act(async () => root.unmount()) }
})
