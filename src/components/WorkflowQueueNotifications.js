import React from 'react'
import { useLocation } from 'react-router-dom'
import { useAuthorization } from '../AuthorizationContext'
import QueueArrivalNotifications from './QueueArrivalNotifications'

const patientLabel = item => `${String(item.patientId).padStart(5, '0')} - ${item.patientName}`
const channels = [
  {
    name: 'vitals', route: /^\/vitals(?:\/.*)?$/i, permission: 'VITALS.ACCESS',
    storageKey: 'vitalsSeenTokenIds', path: 'Token/GetVitalsQueue',
    selectItems: queue => queue, itemKey: item => item.tokenId,
    toastPrefix: 'vitals-token', changeEvent: 'clinic:vitals-queue-changed',
    message: item => `New patient in vitals queue: ${patientLabel(item)}`,
  },
  {
    name: 'pharmacy', route: /^\/prescription-supplies(?:\/.*)?$/i, permission: 'PHARMACY.SUPPLIES',
    storageKey: 'pharmacySeenPrescriptionKeys', path: 'PharmacySupply/GetPrescriptions',
    selectItems: queue => queue.filter(item => item.canMoveToBilling === true),
    itemKey: item => item.key, toastPrefix: 'pharmacy-prescription', changeEvent: 'clinic:pharmacy-queue-changed',
    message: item => `New patient in pharmacy queue: ${patientLabel(item)}`,
  },
  {
    name: 'billing', route: /^\/billing(?:\/.*)?$/i, permission: 'BILLING.ACCESS',
    storageKey: 'billingSeenPendingIds', path: 'Billing/GetAll',
    selectItems: queue => queue.filter(item => String(item.paymentStatus).toLowerCase() === 'pending'),
    itemKey: item => item.billingId, toastPrefix: 'billing-patient', changeEvent: 'clinic:billing-queue-changed',
    message: item => `New patient in billing queue: ${patientLabel(item)}`,
  },
]

// Forms are modals within these routes; listeners stay mounted independently.
const WorkflowQueueNotifications = () => {
  const { pathname } = useLocation()
  const { hasPermission, isLoading } = useAuthorization()
  return <>{channels.map(channel => (
    <QueueArrivalNotifications key={channel.name} channel={channel}
      enabled={!isLoading && hasPermission(channel.permission) && channel.route.test(pathname)} />
  ))}</>
}

export default WorkflowQueueNotifications
