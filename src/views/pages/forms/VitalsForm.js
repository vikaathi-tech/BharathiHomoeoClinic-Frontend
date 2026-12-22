import React, { useState } from 'react'
import {
  CAlert, CCard, CCardBody, CCardTitle, CCol, CForm, CFormInput,
  CFormLabel, CFormSelect, CInputGroup, CInputGroupText, CRow,
} from '@coreui/react'
import { useFetchData } from '../../../Api'
import { PostData } from '../../../ApiPost'

const EMPTY_VITALS = { weight: '', temperature: '', bpSys: '', bpDia: '', sugar: '', pulse: '', consultingDoctorId: '' }
const formatOpNumber = (patientId) => String(patientId).padStart(5, '0')

const VitalsForm = ({ patient, onSaved, onSavingChange, formId = 'vitals-entry-form' }) => {
  const [formData, setFormData] = useState(EMPTY_VITALS)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const { datalist: staff, isLoading: staffLoading, fetchError: staffError } = useFetchData('Staff', 'GetAll')
  const { datalist: designations } = useFetchData('Designation', 'GetAll')
  const doctorDesignationIds = designations
    .filter((item) => item.designationName?.trim().toLowerCase().includes('doctor'))
    .map((item) => item.designationId)
  const doctors = staff.filter((item) => doctorDesignationIds.includes(item.designationId))

  const updateField = (key, value) => setFormData((current) => ({ ...current, [key]: value }))

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!patient || isSaving) return
    setIsSaving(true)
    onSavingChange?.(true)
    setError('')
    try {
      const saved = await PostData('Vitals', 'AddVitals', {
        patientId: patient.patientId,
        pulse: Number(formData.pulse),
        bpDia: formData.bpDia,
        bpSys: formData.bpSys,
        temperature: Number(formData.temperature),
        sugar: Number(formData.sugar),
        weight: Number(formData.weight),
        consultingDoctorId: Number(formData.consultingDoctorId),
      })
      onSaved(saved)
    } catch (saveError) {
      setError(saveError.message || 'Unable to save vitals.')
    } finally {
      setIsSaving(false)
      onSavingChange?.(false)
    }
  }

  const numberField = (key, label, unit) => (
    <div className="vitals-field">
      <CFormLabel htmlFor={`vitals-${key}`}>{label}</CFormLabel>
      <CInputGroup className="vitals-unit-input">
        <CFormInput id={`vitals-${key}`} type="number" step="any" min="0" placeholder={`Enter ${label.toLowerCase()}`}
          value={formData[key]} onChange={(event) => updateField(key, event.target.value)} />
        <CInputGroupText>{unit}</CInputGroupText>
      </CInputGroup>
    </div>
  )

  return (
    <CForm id={formId} className="vitals-form" onSubmit={handleSubmit}>
      <CRow className="g-4 align-items-stretch">
        <CCol md={4}>
          <CCard className="h-100 vitals-patient-card">
            <CCardBody>
              <div className="vitals-patient-avatar">{patient?.firstName?.[0]}{patient?.lastName?.[0]}</div>
              <CCardTitle className="text-center mt-3">{patient?.firstName} {patient?.lastName}</CCardTitle>
              <dl className="vitals-patient-info">
                <div><dt>OP Number</dt><dd>{patient ? formatOpNumber(patient.patientId) : 'N/A'}</dd></div>
                <div><dt>Gender</dt><dd>{patient?.genderName || 'N/A'}</dd></div>
                <div><dt>Date of Birth</dt><dd>{patient?.dob || 'N/A'}</dd></div>
                <div><dt>Contact</dt><dd>{patient?.primaryContactNo || 'N/A'}</dd></div>
                <div><dt>Address</dt><dd>{[patient?.addressLine1, patient?.addressLine2, patient?.pinCode].filter(Boolean).join(', ') || 'N/A'}</dd></div>
              </dl>
            </CCardBody>
          </CCard>
        </CCol>
        <CCol md={8}>
          <CRow className="g-3">
            <CCol md={6}>{numberField('weight', 'Body Weight', 'kg')}</CCol>
            <CCol md={6}>{numberField('temperature', 'Body Temperature', '°F')}</CCol>
            <CCol md={6}>{numberField('bpSys', 'Blood Pressure - Systolic', 'mmHg')}</CCol>
            <CCol md={6}>{numberField('bpDia', 'Blood Pressure - Diastolic', 'mmHg')}</CCol>
            <CCol md={6}>{numberField('sugar', 'Blood Sugar', 'mg/dL')}</CCol>
            <CCol md={6}>{numberField('pulse', 'Pulse', 'bpm')}</CCol>
            <CCol xs={12}>
              <div className="vitals-field">
                <CFormLabel htmlFor="vitals-doctor">Consulting Doctor</CFormLabel>
                <CFormSelect id="vitals-doctor" value={formData.consultingDoctorId}
                  onChange={(event) => updateField('consultingDoctorId', event.target.value)}
                  disabled={staffLoading || Boolean(staffError)}>
                  <option value="">{staffLoading ? 'Loading doctors...' : doctors.length ? 'Select consulting doctor' : 'No doctor-designated staff found'}</option>
                  {doctors.map((doctor) => <option key={doctor.staffId} value={doctor.staffId}>{doctor.firstName} {doctor.lastName}</option>)}
                </CFormSelect>
              </div>
              {staffError && <div className="text-danger small mt-1">Unable to load doctors: {staffError}</div>}
            </CCol>
          </CRow>
          {error && <CAlert color="danger" className="mt-3 mb-0">{error}</CAlert>}
        </CCol>
      </CRow>
    </CForm>
  )
}

export default VitalsForm
