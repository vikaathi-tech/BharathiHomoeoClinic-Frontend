import React, { useCallback, useEffect, useRef, useState } from 'react'
import { CButton, CFormSelect } from '@coreui/react'
import { useNavigate } from 'react-router-dom'
import { useFetchData } from '../../../Api'
import PaginatedTable, { GridLoader } from './PaginatedTable'
import { toast } from 'react-toastify'
import { PostData } from '../../../ApiPost'
import { clearPharmacyDraft, loadPharmacyDraft } from '../../../pharmacyDraft'
import CIcon from '@coreui/icons-react'
import { cilVideo } from '@coreui/icons'

const formatOpNumber = (patientId) => String(patientId).padStart(5, '0')
const doctorName = (doctor) => [doctor.firstName, doctor.lastName].filter(Boolean).join(' ')
const Tokens = () => {
  const navigate = useNavigate()
  const { datalist: vitals, isLoading, fetchError, fetchItems } = useFetchData('Vitals', 'GetConsultationQueue')
  const loadedVitals = useRef(false)
  const [movingVitalsId, setMovingVitalsId] = useState(null)
  const [movingToPharmacyId, setMovingToPharmacyId] = useState(null)
  const [admittingVitalsId, setAdmittingVitalsId] = useState(null)
  const completedVitals = vitals.filter((item) => item.isDone)
  const needsTokens = completedVitals.some((item) => item.tokenNumber == null)
  const { datalist: activeTokens, fetchItems: refreshTokens } = useFetchData('Token', 'GetActive', needsTokens)
  useEffect(() => {
    if (needsTokens) void refreshTokens(true)
  }, [needsTokens, refreshTokens, vitals])

  const consultationTokens = new Map()
  if (needsTokens) {
    for (const token of activeTokens) {
      if (!token.consultationQueue) continue
      const current = consultationTokens.get(token.patientId)
      if (!current || token.tokenId > current.tokenId) consultationTokens.set(token.patientId, token)
    }
  }
  const needsDoctor = completedVitals.some((item) => !item.consultingDoctorId)
  const { datalist: doctors, isLoading: doctorsLoading, fetchError: doctorsError, fetchItems: refreshDoctors } = useFetchData('Token', 'GetConsultingDoctors', needsDoctor)
  const [assigningDoctorId, setAssigningDoctorId] = useState(null)
  const attemptedAssignments = useRef(new Set())
  const [assignmentErrors, setAssignmentErrors] = useState({})
  const onlyDoctor = !doctorsLoading && !doctorsError && doctors.length === 1 ? doctors[0] : null

  const assignDoctor = useCallback(async (vitalsId, doctorId, automatic = false) => {
    if (!doctorId || assigningDoctorId !== null) return
    setAssigningDoctorId(vitalsId)
    setAssignmentErrors((current) => ({ ...current, [vitalsId]: false }))
    try {
      await PostData('Token', `AssignConsultingDoctor/${vitalsId}/${doctorId}${automatic ? '?automatic=true' : ''}`, {})
      await fetchItems()
    } catch (error) {
      setAssignmentErrors((current) => ({ ...current, [vitalsId]: true }))
      toast.error(error.message || 'Unable to assign consulting doctor.')
      if (automatic) void refreshDoctors()
    } finally {
      setAssigningDoctorId(null)
    }
  }, [assigningDoctorId, fetchItems, refreshDoctors])

  const nextUnassigned = vitals.find((item) => item.isDone && !item.consultingDoctorId
    && !attemptedAssignments.current.has(item.vitalsId))
  const nextVitalsId = nextUnassigned?.vitalsId
  useEffect(() => {
    if (!onlyDoctor || nextVitalsId == null || assigningDoctorId !== null) return
    if (attemptedAssignments.current.has(nextVitalsId)) return
    attemptedAssignments.current.add(nextVitalsId)
    void assignDoctor(nextVitalsId, onlyDoctor.staffId, true)
  }, [onlyDoctor, nextVitalsId, assigningDoctorId, assignDoctor])

  useEffect(() => {
    const interval = window.setInterval(() => fetchItems(true), 10000)
    return () => window.clearInterval(interval)
  }, [fetchItems])

  useEffect(() => {
    if (!isLoading && !fetchError) loadedVitals.current = true
  }, [isLoading, fetchError])

  const columns = [
    { key: 'TokenNo', label: 'Token No', _props: { scope: 'col' } },
    { key: 'OPNumber', label: 'OP Number', _props: { scope: 'col' } },
    { key: 'PatientName', label: 'Patient Name', _props: { scope: 'col' } },
    { key: 'Doctor', label: 'Consulting Doctor', _props: { scope: 'col' } },
    { key: 'Action', label: 'Action', sortable: false, _props: { scope: 'col' } },
  ]

  const prescribedMedicines = (patientId) => loadPharmacyDraft(patientId)
    .filter((row) => Number.isInteger(Number(row.medicineId)) && Number(row.medicineId) > 0)
    .map((row) => ({
      medicineId: Number(row.medicineId),
      morning: Boolean(row.morning),
      noon: Boolean(row.noon),
      evening: Boolean(row.evening),
      night: Boolean(row.night),
      beforeFood: Boolean(row.beforeFood),
    }))

  const moveToBilling = async (item) => {
    if (movingVitalsId !== null) return
    setMovingVitalsId(item.vitalsId)
    try {
      await PostData('Billing', 'MoveFromConsultation', {
        vitalsId: item.vitalsId, medicines: prescribedMedicines(item.patientId),
      })
      clearPharmacyDraft(item.patientId)
      await fetchItems()
      toast.success(`${item.patientName} moved to billing.`)
    } catch (error) {
      toast.error(error.message || 'Unable to move consultation to billing.')
    } finally {
      setMovingVitalsId(null)
    }
  }

  const moveToPharmacy = async (item) => {
    if (movingToPharmacyId !== null) return
    const medicines = prescribedMedicines(item.patientId)
    setMovingToPharmacyId(item.vitalsId)
    try {
      await PostData('PharmacySupply', 'MoveFromConsultation', { vitalsId: item.vitalsId, medicines })
      clearPharmacyDraft(item.patientId)
      await fetchItems()
      toast.success(`${item.patientName} moved to pharmacy.`)
    } catch (error) {
      toast.error(error.message || 'Unable to move consultation to pharmacy.')
    } finally {
      setMovingToPharmacyId(null)
    }
  }

  const admitPatient = async (item) => {
    if (admittingVitalsId !== null) return
    setAdmittingVitalsId(item.vitalsId)
    try {
      await PostData('Admission', 'Admit', { vitalsId: item.vitalsId })
      await fetchItems()
      toast.success(`${item.patientName} admitted successfully.`)
    } catch (error) {
      toast.error(error.message || 'Unable to admit patient.')
    } finally {
      setAdmittingVitalsId(null)
    }
  }

  const items = completedVitals.map((item) => ({
    TokenNo: item.tokenNumber ?? consultationTokens.get(item.patientId)?.tokenNumber ?? '—',
    OPNumber: formatOpNumber(item.patientId),
    PatientName: item.patientName,
    _sortValues: { Doctor: item.consultingDoctorName || (onlyDoctor ? doctorName(onlyDoctor) : '') },
    Doctor: item.consultingDoctorId ? item.consultingDoctorName : (
      <div>
        {onlyDoctor ? <>
          <span>{doctorName(onlyDoctor)}</span>
          {assignmentErrors[item.vitalsId] && <CButton color="link" size="sm" disabled={assigningDoctorId !== null}
            onClick={() => assignDoctor(item.vitalsId, onlyDoctor.staffId, true)}>Retry assignment</CButton>}
        </> : !doctorsLoading && !doctorsError && doctors.length > 1 ? <CFormSelect
          size="sm"
          aria-label={'Consulting doctor for ' + item.patientName}
          value=""
          disabled={assigningDoctorId !== null}
          onChange={(event) => assignDoctor(item.vitalsId, event.target.value)}
        >
          <option value="">{assigningDoctorId === item.vitalsId ? 'Assigning...' : 'Select consulting doctor'}</option>
          {doctors.map((doctor) => <option key={doctor.staffId} value={doctor.staffId}>{doctorName(doctor)}</option>)}
        </CFormSelect> : <small className={doctorsError ? 'text-danger' : 'text-body-secondary'}>
          {doctorsLoading ? 'Loading doctors…' : doctorsError ? 'Unable to load doctors.' : 'No doctors available.'}
        </small>}
      </div>
    ),
    Action: (
      <div className="d-flex align-items-center gap-1 consultation-grid-actions">
        {item.modeOfAppointment === 'Online' && item.appointmentId && <CButton
          size="sm" color="info" variant="outline" title="Open doctor portal in a new tab" aria-label={`Open doctor portal for ${item.patientName}`}
          onClick={() => window.open(`/doctor-portal?appointmentId=${encodeURIComponent(item.appointmentId)}`, '_blank', 'noopener,noreferrer')}>
          <CIcon icon={cilVideo} className="me-1" />Doctor Portal
        </CButton>}
        <CButton size="sm" color="success" disabled={!item.consultingDoctorId} onClick={() => navigate('/caseDetails/' + item.patientId, { state: { vitalsId: item.vitalsId, freshConsultation: true } })}>Start Consultation</CButton>
        <CButton size="sm" color="primary" disabled={!item.consultingDoctorId || movingVitalsId === item.vitalsId} onClick={() => moveToBilling(item)}>
          {movingVitalsId === item.vitalsId ? 'Moving...' : 'Move to Billing'}
        </CButton>
        <CButton size="sm" color="warning" className="consultation-move-pharmacy" disabled={!item.consultingDoctorId || movingToPharmacyId === item.vitalsId} onClick={() => moveToPharmacy(item)}>
          {movingToPharmacyId === item.vitalsId ? 'Moving...' : 'Move to Pharmacy'}
        </CButton>
        <CButton size="sm" color="danger" className="consultation-admit" disabled={!item.consultingDoctorId || admittingVitalsId === item.vitalsId} onClick={() => admitPatient(item)}>
          {admittingVitalsId === item.vitalsId ? 'Admitting...' : 'Admit'}
        </CButton>
      </div>
    ),
  }))

  const isInitialLoad = isLoading && !loadedVitals.current
  const isInitialError = fetchError && !loadedVitals.current

  if (isInitialLoad) return <GridLoader />
  if (isInitialError) return <div className="text-danger">{fetchError}</div>
  return <>
    <PaginatedTable gridTitle="Consultation" columns={columns} items={items} className="data-grid consultation-grid consultation-queue-grid" />
  </>
}

export default Tokens
