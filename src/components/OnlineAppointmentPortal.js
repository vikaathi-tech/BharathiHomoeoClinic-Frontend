import React, { useEffect, useState } from 'react'
import { CAlert, CButton, CModal, CModalBody, CModalFooter, CModalHeader, CModalTitle, CSpinner } from '@coreui/react'
import { authenticatedRequest } from '../authenticatedRequest'
import { PostData } from '../ApiPost'

const OnlineAppointmentPortal = ({ appointmentId, onClose }) => {
  const [booking, setBooking] = useState(null)
  const [error, setError] = useState('')
  const [starting, setStarting] = useState(false)
  useEffect(() => {
    const abort = new AbortController()
    setBooking(null)
    setError('')
    authenticatedRequest(`OnlineAppointment/GetByAppointment/${appointmentId}`, { signal: abort.signal })
      .then(async (response) => {
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || 'Unable to load online appointment.')
        if (!abort.signal.aborted) setBooking(data)
      })
      .catch((failure) => { if (!abort.signal.aborted) setError(failure.message || 'Unable to load online appointment.') })
    return () => abort.abort()
  }, [appointmentId])

  const start = async () => {
    if (starting) return
    // Open synchronously so browsers do not block the consultation window after the API call.
    const meeting = window.open('about:blank', '_blank')
    if (meeting) meeting.opener = null
    setStarting(true)
    setError('')
    try {
      if (!meeting) throw new Error('Please allow pop-ups to start the online consultation.')
      const result = await PostData('OnlineAppointment', `Start/${appointmentId}`, {})
      const url = new URL(result.url)
      if (url.protocol !== 'https:' || !['meet.jit.si', 'wa.me'].includes(url.hostname)) throw new Error('Invalid consultation link.')
      meeting.location.href = url.href
    } catch (failure) {
      meeting?.close()
      setError(failure.message || 'Unable to start online consultation.')
    } finally { setStarting(false) }
  }

  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())
  const canStart = booking?.status === 'approved' && booking.date === today && !booking.isClosed
  const details = booking ? [
    ['Patient', booking.name], ['Reference', booking.reference], ['Doctor', booking.doctor],
    ['Date', booking.date], ['Time', `${booking.time} IST`], ['Status', booking.status],
    ['Consultation', booking.online_platform === 'whatsapp' ? 'WhatsApp call' : 'Video conference'],
    ['Mobile', `+91${booking.mobile}`], ['Email', booking.email], ['Notes', booking.message],
    ['Reason for rejection', booking.decline_notes],
  ] : []
  return <CModal visible onClose={onClose} size="lg" aria-labelledby="online-portal-title">
    <CModalHeader><CModalTitle id="online-portal-title">Doctor portal · Online appointment</CModalTitle></CModalHeader>
    <CModalBody>
      {error && <CAlert color="danger" role="alert">{error}</CAlert>}
      {!booking && !error && <div role="status"><CSpinner size="sm" /> Loading appointment…</div>}
      {booking && <>
        <table className="table table-striped table-bordered"><tbody>
          {details.filter(([, value]) => value).map(([label, value]) => <tr key={label}><th scope="row" style={{ width: '32%' }}>{label}</th><td style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{value}</td></tr>)}
        </tbody></table>
        {!canStart && <p className="text-body-secondary">The consultation can be opened on its appointment date after approval.</p>}
      </>}
    </CModalBody>
    <CModalFooter>
      <CButton color="secondary" onClick={onClose}>Close</CButton>
      {booking && <CButton color="primary" disabled={!canStart || starting} onClick={start}>
        {starting ? 'Opening…' : booking.online_platform === 'whatsapp' ? 'Start WhatsApp call' : 'Start video consultation'}
      </CButton>}
    </CModalFooter>
  </CModal>
}

export default OnlineAppointmentPortal
