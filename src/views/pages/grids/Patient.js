import React, { useEffect, useMemo, useState } from 'react'
import CIcon from '@coreui/icons-react'
import { cilMagnifyingGlass } from '@coreui/icons'
import {
  CAlert,
  CButton,
  CCard,
  CCardBody,
  CCardTitle,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
} from '@coreui/react'
import { useFetchData } from '../../../Api'
import { PostData } from '../../../ApiPost'
import EntityCrudTable from './EntityCrudTable'

const formatOpNumber = (patientId) => String(patientId).padStart(5, '0')
const patientName = (patient) => `${patient.firstName || ''} ${patient.lastName || ''}`.trim()
const tokenQueues = [
  ['vitalQueue', 'Vitals Queue'],
  ['billingQueue', 'Billing Queue'],
  ['consultationQueue', 'Consultation Queue'],
  ['pharmacyQueue', 'Pharmacy Queue'],
]
const formatDateTime = (value) => value ? new Date(value).toLocaleString() : 'N/A'
const calculateAge = (dob) => {
  if (!dob) return ''
  const birthDate = new Date(`${dob}T00:00:00`)
  if (Number.isNaN(birthDate.getTime())) return ''
  const today = new Date()
  let age = today.getFullYear() - birthDate.getFullYear()
  const birthdayPending = today.getMonth() < birthDate.getMonth()
    || (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate())
  if (birthdayPending) age -= 1
  return age >= 0 ? age : ''
}

const Patients = ({ admittedOnly = false }) => {
  const [viewingPatient, setViewingPatient] = useState(null)
  const [issuingPatientId, setIssuingPatientId] = useState(null)
  const [transitionPatientId, setTransitionPatientId] = useState(null)
  const [tokenMessage, setTokenMessage] = useState(null)
  const { datalist: genders } = useFetchData('Gender', 'GetAll')
  const { datalist: maritalStatuses } = useFetchData('MaritalStatus', 'GetAll')
  const { datalist: activeTokens, isLoading: tokensLoading, fetchItems: fetchTokens } = useFetchData('Token', 'GetOpen')
  const { datalist: admissions, isLoading: admissionsLoading, fetchItems: fetchAdmissions } = useFetchData('Admission', 'GetInPatients')
  const queueStatusByPatientId = useMemo(
    () => {
      const statuses = new Map()
      activeTokens.forEach((token) => {
        const queues = tokenQueues.filter(([key]) => token[key]).map(([, label]) => label)
        if (!token.isActive && queues.length === 0) return
        const patientId = String(token.patientId)
        const patientQueues = statuses.get(patientId) || new Set()
        queues.forEach((queue) => patientQueues.add(queue))
        statuses.set(patientId, patientQueues)
      })
      return new Map(Array.from(statuses, ([patientId, queues]) => [
        patientId, Array.from(queues).join(', ') || 'Awaiting Queue',
      ]))
    },
    [activeTokens],
  )
  const admissionByPatientId = useMemo(
    () => new Map(admissions.map((admission) => [admission.patientId, admission])),
    [admissions],
  )

  useEffect(() => {
    const tokenInterval = window.setInterval(fetchTokens, 10000)
    const admissionInterval = window.setInterval(fetchAdmissions, 10000)
    const refreshAdmissionState = () => {
      if (document.visibilityState === 'visible') fetchAdmissions()
    }
    window.addEventListener('focus', refreshAdmissionState)
    window.addEventListener('billing-payment-completed', refreshAdmissionState)
    document.addEventListener('visibilitychange', refreshAdmissionState)
    return () => {
      window.clearInterval(tokenInterval)
      window.clearInterval(admissionInterval)
      window.removeEventListener('focus', refreshAdmissionState)
      window.removeEventListener('billing-payment-completed', refreshAdmissionState)
      document.removeEventListener('visibilitychange', refreshAdmissionState)
    }
  }, [fetchAdmissions, fetchTokens])

  const issueToken = async (patient) => {
    if (issuingPatientId !== null || queueStatusByPatientId.has(String(patient.patientId))) return
    setIssuingPatientId(patient.patientId)
    setTokenMessage(null)
    try {
      const token = await PostData('Token', 'AddToken', { patientId: patient.patientId })
      await fetchTokens()
      setTokenMessage({
        color: 'success',
        text: `Token ${token.tokenNumber} issued for ${patientName(patient)} and added to the ${token.vitalQueue ? 'vitals' : 'consultation'} queue.`,
      })
    } catch (error) {
      setTokenMessage({ color: 'danger', text: error.message || 'Unable to issue token.' })
    } finally {
      setIssuingPatientId(null)
    }
  }

  const runAdmissionAction = async (patient, action, refreshPatients) => {
    if ((!patient.isAdmitted && !admissionByPatientId.has(patient.patientId)) || transitionPatientId !== null) return
    setTransitionPatientId(patient.patientId)
    setTokenMessage(null)
    try {
      await PostData('Admission', action, { patientId: patient.patientId })
      await Promise.all([fetchAdmissions(), refreshPatients()])
      setTokenMessage({
        color: 'success',
        text: action === 'Discharge'
          ? `${patientName(patient)} discharged and room released.`
          : `${patientName(patient)} moved to billing.`,
      })
    } catch (error) {
      setTokenMessage({ color: 'danger', text: error.message || `Unable to ${action === 'Discharge' ? 'discharge patient' : 'move patient to billing'}.` })
    } finally {
      setTransitionPatientId(null)
    }
  }

  const viewingAdmission = viewingPatient ? admissionByPatientId.get(viewingPatient.patientId) : null

  return <>
    {tokenMessage && (
      <CAlert color={tokenMessage.color} dismissible onClose={() => setTokenMessage(null)}>
        {tokenMessage.text}
      </CAlert>
    )}
    <EntityCrudTable
      controller="Patient"
      className="data-grid patient-grid"
      title="Patient"
      idKey="patientId"
      hideDeleteAction={admittedOnly}
      hideAddAction={admittedOnly}
      filterItems={admittedOnly ? (patient) => patient.isAdmitted || admissionByPatientId.has(patient.patientId) : undefined}
      columns={[
        { key: 'opNo', label: 'OP No', value: (item) => formatOpNumber(item.patientId) },
        { key: 'name', label: 'Name', value: (item) => `${item.firstName} ${item.lastName}`.trim() },
        { key: 'age', label: 'Age', value: (item) => item.age ?? (calculateAge(item.dob) || 'N/A') },
        { key: 'contact', label: 'Contact', value: (item) => item.primaryContactNo },
        { key: 'address', label: 'Address', value: (item) => [item.addressLine1, item.addressLine2, item.pinCode].filter(Boolean).join(', ') },
      ]}
      fields={[
        { key: 'firstName', label: 'First Name' },
        { key: 'lastName', label: 'Last Name', required: false },
        { key: 'addressLine1', label: 'Address Line 1' },
        { key: 'addressLine2', label: 'Address Line 2', required: false },
        { key: 'pinCode', label: 'Pin Code', type: 'number', required: false, width: 4 },
        {
          key: 'genderId', label: 'Gender', type: 'number', width: 4,
          options: genders.map((item) => ({ value: item.genderId, label: item.sex })),
        },
        {
          key: 'maritalStatusId', label: 'Marital Status', type: 'number', width: 4,
          options: maritalStatuses.map((item) => ({ value: item.maritalStatusId, label: item.status })),
        },
        {
          key: 'dob', label: 'Date of Birth', type: 'date', required: false,
          updateValue: (current, value) => ({ ...current, dob: value, age: value ? calculateAge(value) : '' }),
        },
        { key: 'age', label: 'Age', type: 'number', required: false, readOnly: (current) => Boolean(current.dob) },
        { key: 'primaryContactNo', label: 'Primary Contact No' },
        { key: 'secondaryContactNumber', label: 'Secondary Contact No', required: false },
        { key: 'attenderName', label: 'Attender Name', required: false },
        { key: 'attenderRelationship', label: 'Attender Relationship', required: false },
      ]}
      renderRowActions={(patient, { refresh }) => {
        const queueStatus = queueStatusByPatientId.get(String(patient.patientId))
        const hasActiveToken = Boolean(queueStatus)
        const admission = admissionByPatientId.get(patient.patientId) || {
          patientId: patient.patientId,
          hasBilling: Boolean(patient.hasBilling),
          hasBillingQueue: Boolean(patient.hasBillingQueue),
          isPaymentCompleted: Boolean(patient.isPaymentCompleted),
        }
        const isAdmitted = admissionByPatientId.has(patient.patientId) || patient.isAdmitted
        const isIssuing = issuingPatientId === patient.patientId
        const isTransitioning = transitionPatientId === patient.patientId
        return <>
          <CButton
            color="primary"
            variant="ghost"
            size="sm"
            title="View patient"
            aria-label={`View ${patientName(patient)}`}
            onClick={() => setViewingPatient(patient)}
          >
            <CIcon icon={cilMagnifyingGlass} />
          </CButton>
          {admittedOnly && admission && !admission.hasBilling && (
            <CButton color="success" size="sm" disabled={isTransitioning} onClick={() => runAdmissionAction(patient, 'MoveToBilling', refresh)}>
              {isTransitioning ? 'Moving...' : 'Move to Billing'}
            </CButton>
          )}
          {admittedOnly && admission?.hasBilling && !admission.hasBillingQueue && (
            <CButton
              color="warning"
              size="sm"
              disabled={isTransitioning || !admission.isPaymentCompleted}
              title={admission.isPaymentCompleted ? 'Discharge patient' : 'Complete billing payment before discharge'}
              onClick={() => runAdmissionAction(patient, 'Discharge', refresh)}
            >
              {isTransitioning ? 'Discharging...' : 'Discharge'}
            </CButton>
          )}
          {!admittedOnly && (
            <CButton
              color={isAdmitted ? 'info' : hasActiveToken ? 'danger' : 'success'}
              variant="ghost"
              size="sm"
              className={hasActiveToken || isAdmitted ? 'reception-token-active' : 'reception-issue-token'}
              title={isAdmitted ? 'Patient is admitted' : hasActiveToken ? queueStatus : 'Issue token and add to the patient queue'}
              disabled={tokensLoading || admissionsLoading || hasActiveToken || isAdmitted || issuingPatientId !== null}
              onClick={() => issueToken(patient)}
            >
              {isIssuing ? 'Issuing...' : isAdmitted ? 'Admitted' : hasActiveToken ? queueStatus : 'Issue Token'}
            </CButton>
          )}
        </>
      }}
    />

    <CModal visible={Boolean(viewingPatient)} onClose={() => setViewingPatient(null)} size="lg" alignment="center" backdrop="static">
      <CModalHeader><CModalTitle>Patient Details</CModalTitle></CModalHeader>
      <CModalBody>
        {viewingPatient && (
          <CCard className="reception-patient-card">
            <CCardBody>
              <CCardTitle>{patientName(viewingPatient)}</CCardTitle>
              <div className="reception-patient-details">
                <div><span>OP Number</span><strong>{formatOpNumber(viewingPatient.patientId)}</strong></div>
                <div><span>Date of Birth</span><strong>{viewingPatient.dob || 'N/A'}</strong></div>
                <div><span>Gender</span><strong>{viewingPatient.genderName || 'N/A'}</strong></div>
                <div><span>Marital Status</span><strong>{viewingPatient.maritalStatus || 'N/A'}</strong></div>
                <div><span>Contact</span><strong>{viewingPatient.primaryContactNo || 'N/A'}</strong></div>
                <div><span>Secondary Contact</span><strong>{viewingPatient.secondaryContactNumber || 'N/A'}</strong></div>
                <div><span>Address</span><strong>{[viewingPatient.addressLine1, viewingPatient.addressLine2, viewingPatient.pinCode].filter(Boolean).join(', ') || 'N/A'}</strong></div>
                <div><span>Attender</span><strong>{viewingPatient.attenderName || 'N/A'}</strong></div>
                <div><span>Relationship</span><strong>{viewingPatient.attenderRelationship || 'N/A'}</strong></div>
                {viewingAdmission && <>
                  <div><span>Admitted Date</span><strong>{formatDateTime(viewingAdmission.admittedDate)}</strong></div>
                  <div><span>Admitted By</span><strong>{viewingAdmission.admittedBy || 'N/A'}</strong></div>
                  <div><span>Room</span><strong>{viewingAdmission.roomNo ? `${viewingAdmission.roomNo} - ${viewingAdmission.roomType}` : 'N/A'}</strong></div>
                </>}
              </div>
            </CCardBody>
          </CCard>
        )}
      </CModalBody>
      <CModalFooter>
        <CButton color="secondary" onClick={() => setViewingPatient(null)}>Close</CButton>
      </CModalFooter>
    </CModal>
  </>
}

export default Patients
