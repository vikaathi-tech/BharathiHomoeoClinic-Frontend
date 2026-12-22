import React, { useEffect, useState } from 'react'
import { CButton } from '@coreui/react'
import { authenticatedRequest } from '../authenticatedRequest'

export default function AppointmentSlotPicker({ doctorId, date, value, onChange }) {
  const [slots, setSlots] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    const abort = new AbortController()
    setSlots([]); setError('')
    if (!doctorId || !date) return () => abort.abort()
    setLoading(true)
    authenticatedRequest(`OnlineAppointment/Availability?doctorId=${encodeURIComponent(doctorId)}&date=${encodeURIComponent(date)}`, { signal: abort.signal })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.message || 'Unable to load appointment slots.'); if (!abort.signal.aborted) setSlots(data.slotDetails || []) })
      .catch(error => { if (!abort.signal.aborted) setError(error.message) })
      .finally(() => { if (!abort.signal.aborted) setLoading(false) })
    return () => abort.abort()
  }, [doctorId, date])
  return <fieldset className="mb-3"><legend className="fs-6">Online appointment slot</legend>
    <p className="small text-body-secondary">All times are in IST. Booked slots cannot be selected.</p>
    {!doctorId || !date ? <p>Select a doctor and appointment date first.</p> : loading ? <p role="status">Loading slots…</p> : error ? <p className="text-danger" role="alert">{error}</p> : <>
      <div className="d-flex flex-wrap gap-2">{slots.map(slot => <CButton type="button" key={slot.start} color={slot.booked ? 'secondary' : 'primary'} variant={value === slot.start ? undefined : 'outline'} disabled={slot.booked} aria-pressed={value === slot.start} onClick={() => onChange(slot.start)}>
        {slot.start}–{slot.end} · {slot.booked ? 'Booked' : 'Available'}
      </CButton>)}</div>
      {!slots.length && <p>No upcoming slots are available for this date.</p>}
    </>}
  </fieldset>
}
