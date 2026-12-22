import React, { useEffect, useState } from 'react'
import { CFormInput, CFormLabel } from '@coreui/react'
import { authenticatedRequest } from '../authenticatedRequest'

export default function AppointmentTimePicker({ doctorId, date, value, onChange, appointmentId }) {
  const [message, setMessage] = useState('')
  useEffect(() => {
    const abort = new AbortController()
    setMessage('')
    if (!doctorId || !date || !value) return () => abort.abort()
    const query = new URLSearchParams({ doctorId, date, time: value, excludeAppointmentId: appointmentId || 0 })
    authenticatedRequest('Appointment/CheckAvailability?' + query, { signal: abort.signal })
      .then(async response => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || 'Unable to check appointment availability.')
        if (!abort.signal.aborted) setMessage(data.booked ? data.message || 'This time is already booked. Choose another time.' : '')
      })
      .catch(error => { if (!abort.signal.aborted) setMessage(error.message) })
    return () => abort.abort()
  }, [doctorId, date, value, appointmentId])
  return <div className="mb-3">
    <CFormLabel htmlFor="inperson-appointment-time">Appointment Time</CFormLabel>
    <CFormInput id="inperson-appointment-time" type="time" required value={value || ''} onChange={event => onChange(event.target.value)} invalid={Boolean(message)} aria-describedby={message ? 'appointment-time-alert' : undefined} />
    {message && <div id="appointment-time-alert" role="alert" className="text-danger mt-2">{message}</div>}
  </div>
}
