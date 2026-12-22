import React, { useState } from 'react'
import { CAlert, CButton } from '@coreui/react'
import { useFetchData } from '../../../Api'
import { PostData } from '../../../ApiPost'
import EntityCrudTable from './EntityCrudTable'
import AppointmentSlotPicker from '../../../components/AppointmentSlotPicker'
import AppointmentTimePicker from '../../../components/AppointmentTimePicker'

const formatOpNumber = (patientId) => String(patientId).padStart(5, '0')
const today = () => {
  const date = new Date()
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
  return date.toISOString().slice(0, 10)
}

const Appointment = () => {
  const [movingId, setMovingId] = useState(null)
  const [message, setMessage] = useState(null)
  const [decidingId, setDecidingId] = useState(null)
  const [chatUrl, setChatUrl] = useState('')
  const { datalist: patients } = useFetchData('Patient', 'GetAll')
  const { datalist: staff } = useFetchData('Staff', 'GetAll')
  const doctors = staff.filter((item) => item.designationName?.toLowerCase().includes('doctor'))

  const decide = async (appointment, action, refresh) => {
    if (decidingId !== null) return
    setDecidingId(appointment.appointmentId)
    setMessage(null)
    setChatUrl('')
    const chat = appointment.onlinePlatform === 'whatsapp' ? window.open('about:blank', '_blank') : null
    if (chat) chat.opener = null
    try {
      const result = await PostData('OnlineAppointment', `${appointment.appointmentId}/${action}`, {})
      if (result.whatsappUrl) {
        const url = new URL(result.whatsappUrl)
        if (url.protocol !== 'https:' || url.hostname !== 'wa.me') throw new Error('Invalid WhatsApp chat link.')
        setChatUrl(url.href)
        if (chat) chat.location.href = url.href
      } else { chat?.close() }
      await refresh()
      setMessage({ color: 'success', text: `Appointment ${action === 'Approve' ? 'approved' : 'rejected'}. Patient notification queued.` })
    } catch (error) {
      chat?.close()
      setMessage({ color: 'danger', text: error.message || 'Unable to update the appointment.' })
    } finally { setDecidingId(null) }
  }

  const moveToVitals = async (appointment, refresh) => {
    if (movingId !== null || appointment.isTokenActive) return
    setMovingId(appointment.appointmentId)
    setMessage(null)
    try {
      await PostData('Appointment', `MoveToVitals/${appointment.appointmentId}`, {})
      await refresh()
      setMessage({ color: 'success', text: `Token ${appointment.tokenNumber} activated and moved to the vitals queue.` })
    } catch (error) {
      setMessage({ color: 'danger', text: error.message || 'Unable to move the appointment to vitals.' })
    } finally {
      setMovingId(null)
    }
  }

  return <>
    {message && <CAlert color={message.color} dismissible onClose={() => setMessage(null)}>{message.text}</CAlert>}
    {chatUrl && <div className="mb-3"><a href={chatUrl} target="_blank" rel="noopener noreferrer">Open patient WhatsApp chat</a><small className="ms-2 text-body-secondary">Send the prepared appointment update from your WhatsApp account.</small></div>}
    <EntityCrudTable
      controller="Appointment"
      title="Appointment"
      idKey="appointmentId"
      refreshInterval={10000}
      canEdit={appointment => appointment.modeOfAppointment !== 'Online'}
      onCreate={async data => {
        if (data.modeOfAppointment !== 'Online') return PostData('Appointment', 'AddAppointment', data)
        if (!data.appointmentTime) throw new Error('Select an available online appointment slot.')
        if (!data.consent) throw new Error('Confirm patient consent for booking notifications.')
        if (data.onlinePlatform !== 'whatsapp' && !data.email?.trim()) throw new Error('Enter the patient email for the video conference invitation.')
        return PostData('OnlineAppointment', 'Book', { patientId: data.patientId, doctorId: data.doctorId, date: data.appointmentDate, time: data.appointmentTime, email: data.email, consent: data.consent, onlinePlatform: data.onlinePlatform || 'jitsi' })
      }}
      columns={[
        { key: 'date', label: 'Appointment Date', value: (item) => item.appointmentDate },
        { key: 'time', label: 'Time', value: (item) => item.appointmentTime },
        { key: 'modeOfAppointment', label: 'Mode of Appointment', value: (item) => item.modeOfAppointment === 'Online' ? 'Online' : 'In Person' },
        { key: 'token', label: 'Token No', value: (item) => item.tokenNumber },
        { key: 'patient', label: 'Patient Name', value: (item) => item.patientName },
        { key: 'doctor', label: 'Consulting Doctor', value: (item) => item.doctorName },
        { key: 'status', label: 'Status', value: (item) => item.bookingStatus === 'cancelled' ? 'Cancelled' : item.bookingStatus === 'declined' ? 'Rejected' : item.isClosed ? 'Closed' : item.bookingStatus === 'pending' ? 'Pending approval' : item.bookingStatus === 'approved' ? 'Approved' : item.isTokenActive ? 'In Vitals Queue' : 'Booked' },
      ]}
      fields={[
        {
          key: 'patientId',
          label: 'Patient',
          type: 'number',
          options: patients.map((item) => ({
            value: item.patientId,
            label: `${formatOpNumber(item.patientId)} - ${item.firstName} ${item.lastName}`.trim(),
          })),
        },
        {
          key: 'doctorId',
          label: 'Consulting Doctor',
          type: 'number',
          options: doctors.map((item) => ({ value: item.staffId, label: `${item.firstName} ${item.lastName}`.trim() })),
          updateValue: (form, value) => ({ ...form, doctorId: value, appointmentTime: '' }),
        },
        { key: 'appointmentDate', label: 'Appointment Date', type: 'date', updateValue: (form, value) => ({ ...form, appointmentDate: value, appointmentTime: '' }) },
        { key: 'modeOfAppointment', label: 'Mode of Consultation', defaultValue: 'InPerson', visible: (_, editingId) => editingId === null,
          options: [{ value: 'InPerson', label: 'In-Person' }, { value: 'Online', label: 'Online' }], updateValue: (form, value) => ({ ...form, modeOfAppointment: value, appointmentTime: '' }) },
        { key: 'appointmentTime', label: 'Appointment Time', type: 'time', visible: form => form.modeOfAppointment !== 'Online',
          render: (form, setForm, editingId) => <AppointmentTimePicker doctorId={form.doctorId} date={form.appointmentDate} value={form.appointmentTime} appointmentId={editingId} onChange={time => setForm(current => ({ ...current, appointmentTime: time }))} /> },
        { key: 'slotPicker', width: 12, required: false, visible: form => form.modeOfAppointment === 'Online',
          render: (form, setForm) => <AppointmentSlotPicker doctorId={form.doctorId} date={form.appointmentDate} value={form.appointmentTime} onChange={time => setForm(current => ({ ...current, appointmentTime: time }))} /> },
        { key: 'email', label: 'Patient email (required for video conference)', type: 'email', required: false, visible: form => form.modeOfAppointment === 'Online' },
        { key: 'onlinePlatform', label: 'Online consultation', defaultValue: 'jitsi', visible: form => form.modeOfAppointment === 'Online', options: [{ value: 'jitsi', label: 'Video conference' }, { value: 'whatsapp', label: 'WhatsApp call' }] },
        { key: 'consent', label: 'Patient agrees to online booking and email/WhatsApp appointment updates', type: 'checkbox', defaultValue: false, visible: form => form.modeOfAppointment === 'Online' },
      ]}
      renderRowActions={(appointment, { refresh }) => {
        if (appointment.modeOfAppointment === 'Online') return appointment.bookingStatus === 'pending' && !appointment.isClosed
          ? <div className="d-flex gap-1">
            <CButton size="sm" color="success" disabled={decidingId !== null} onClick={() => decide(appointment, 'Approve', refresh)}>Approve</CButton>
            <CButton size="sm" color="danger" disabled={decidingId !== null} onClick={() => decide(appointment, 'Reject', refresh)}>Reject</CButton>
          </div>
          : <small className="text-body-secondary">{appointment.isClosed ? 'Closed' : appointment.bookingStatus === 'approved' ? 'Approved · Auto-moves to consultation at slot time' : 'Auto-moves to consultation at slot time'}</small>
        const canMove = !appointment.isClosed
          && !appointment.isTokenActive
          && appointment.appointmentDate === today()
        return <CButton
          color="primary"
          variant="ghost"
          className="grid-action-blue"
          size="sm"
          disabled={!canMove || movingId !== null}
          title={appointment.isTokenActive
            ? 'Already moved to vitals'
            : appointment.appointmentDate !== today()
              ? "Only today's appointments can be moved"
              : 'Move to vitals'}
          onClick={() => moveToVitals(appointment, refresh)}
        >
          {movingId === appointment.appointmentId ? 'Moving...' : appointment.isTokenActive ? 'In Vitals' : 'Move to Vitals'}
        </CButton>
      }}
    />
  </>
}

export default Appointment
