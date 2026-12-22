import React from 'react'
import { useLocation } from 'react-router-dom'
import { useAuthorization } from '../AuthorizationContext'
import QueueArrivalNotifications from './QueueArrivalNotifications'

const channel = {
  storageKey: 'consultationSeenVitalsIds', path: 'Vitals/GetConsultationQueue',
  selectItems: queue => queue.filter(item => item.isDone),
  itemKey: item => item.vitalsId, toastPrefix: 'consultation-vitals',
  message: item => `New patient ready for consultation: ${String(item.patientId).padStart(5, '0')} - ${item.patientName}`,
}

const ConsultationQueueNotifications = () => {
  const { pathname } = useLocation()
  const { hasPermission, isLoading } = useAuthorization()
  const screen = /^\/tokens\/?$/i.test(pathname) || /^\/caseDetails\/[^/]+(?:\/edit)?\/?$/i.test(pathname)
  return <QueueArrivalNotifications enabled={!isLoading && hasPermission('CONSULTATION.ACCESS') && screen} channel={channel} />
}

export default ConsultationQueueNotifications
