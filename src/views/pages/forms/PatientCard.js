import React from 'react'
import { CCard, CCardBody, CCardTitle, CCol, CRow } from '@coreui/react'

const value = (content) => content || 'N/A'

const PatientCard = ({ patient, isLoading = false }) => {
  if (isLoading) return <CCard className="case-patient-card shadow-sm"><CCardBody>Loading patient details...</CCardBody></CCard>
  if (!patient) return <CCard className="case-patient-card shadow-sm"><CCardBody>Patient details are unavailable.</CCardBody></CCard>

  const name = `${patient.firstName || ''} ${patient.lastName || ''}`.trim()
  const address = [patient.addressLine1, patient.addressLine2, patient.pinCode].filter(Boolean).join(', ')
  const details = [
    ['OP Number', String(patient.patientId).padStart(5, '0')],
    ['Date of Birth', patient.dob],
    ['Gender', patient.genderName],
    ['Marital Status', patient.maritalStatus],
    ['Primary Contact', patient.primaryContactNo],
    ['Secondary Contact', patient.secondaryContactNumber],
    ['Address', address],
    ['Attender', patient.attenderName],
    ['Relationship', patient.attenderRelationship],
  ]

  return (
    <CCard className="case-patient-card border-0 shadow-sm overflow-hidden">
      <div className="case-patient-card__heading px-3 py-2">
        <small className="text-uppercase">Patient case file</small>
        <CCardTitle className="mt-1 mb-0 fs-5">{value(name)}</CCardTitle>
      </div>
      <CCardBody className="p-4">
        <CRow className="g-3">
          {details.map(([label, content]) => (
            <CCol sm={6} lg={4} key={label}>
              <div className="case-patient-card__detail h-100 p-3 rounded-3">
                <div className="text-body-secondary small mb-1">{label}</div>
                <div className="fw-semibold">{value(content)}</div>
              </div>
            </CCol>
          ))}
        </CRow>
      </CCardBody>
    </CCard>
  )
}

export default PatientCard
