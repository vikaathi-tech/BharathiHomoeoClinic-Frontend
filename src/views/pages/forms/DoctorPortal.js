import React from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import OnlineAppointmentPortal from '../../../components/OnlineAppointmentPortal'

export default function DoctorPortal() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const appointmentId = Number(params.get('appointmentId'))
  return Number.isInteger(appointmentId) && appointmentId > 0
    ? <OnlineAppointmentPortal appointmentId={appointmentId} onClose={() => navigate('/tokens')} />
    : <div className="alert alert-info">Open an online appointment from the consultation grid.</div>
}
