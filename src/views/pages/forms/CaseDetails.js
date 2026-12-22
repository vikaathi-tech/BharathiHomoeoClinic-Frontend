import { authenticatedRequest as authorizedRequest } from '../../../authenticatedRequest'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import EditHistoryEntry from '../grids/EditHistoryEntry'
import CIcon from '@coreui/icons-react'
import { cilArrowLeft, cilArrowRight, cilInfo, cilMagnifyingGlass, cilMediaStepBackward, cilMediaStepForward, cilSave, cilTrash } from '@coreui/icons'
import {
  CAlert, CButton, CFormSelect, CModal, CModalBody, CModalFooter, CModalHeader, CModalTitle,
  CSpinner, CTab, CTabContent, CTabList, CTabPanel, CTabs,
} from '@coreui/react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'

import PatientCard from './PatientCard'
import CaseHistory from './CaseHistory'
import PhyExamination from './PhyExamination'
import Investigation from './Investigation'
import Diagnosis from './Diagnosis'
import FollowUp from './FollowUp'
import VisitHistoryTable from './VisitHistoryTable'
import { clearPharmacyDraft, loadPharmacyDraft, savePharmacyDraft, medicineListDefaults } from '../../../pharmacyDraft'
import { PostData } from '../../../ApiPost'
import PrescriptionView from './PrescriptionView'
import HomoeoMedicineTable from './HomoeoMedicineTable'
import { createMedicineRow } from './PrescriptionMedicineTable'
import { consultationPrescriptionDefaults } from '../../../consultationPrescriptionDefaults'

const today = () => new Date().toISOString().slice(0, 10)
const emptyCase = {
  caseHistory: {}, mensturalHistory: {}, obstetricalHistory: {}, physicalGenerals: {}, mentalGenerals: {},
  physicalExamination: {}, investigation: {}, diagnosis: {},
  prescription: { prescriptionDate: today() }, followUp: { followUpDate: null },
}

const latestEntry = (items = []) => [...items].sort((left, right) => {
  const dateOrder = String(right.visitDate || '').localeCompare(String(left.visitDate || ''))
  return dateOrder || Number(right.id || 0) - Number(left.id || 0)
})[0] || {}

const editValuesFromHistory = (details) => {
  const prescriptionFollowUp = latestEntry(details?.prescriptionFollowUpHistory)
  return {
    caseHistory: { ...latestEntry(details?.caseHistoryHistory) },
    mensturalHistory: { ...latestEntry(details?.mensturalHistoryHistory) },
    obstetricalHistory: { ...latestEntry(details?.obstetricalHistoryHistory) },
    physicalGenerals: { ...latestEntry(details?.physicalGeneralsHistory) },
    mentalGenerals: { ...latestEntry(details?.mentalGeneralsHistory) },
    physicalExamination: { ...latestEntry(details?.physicalExaminationHistory) },
    investigation: { ...latestEntry(details?.investigationHistory) },
    diagnosis: { ...latestEntry(details?.diagnosisHistory) },
    prescription: {
      ...prescriptionFollowUp,
      description: prescriptionFollowUp.prescription || '',
      prescriptionDate: prescriptionFollowUp.prescriptionDate || today(),
    },
    followUp: {
      ...prescriptionFollowUp,
      description: prescriptionFollowUp.followUp || '',
      followUpDate: prescriptionFollowUp.followUpDate || null,
    },
  }
}

const CaseDetails = ({ readOnly = false, editMode = false }) => {
  const { id } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const patientId = Number(id)
  const vitalsId = location.state?.vitalsId || null
  const freshConsultation = location.state?.freshConsultation === true && !readOnly && !editMode
  const [activeTab, setActiveTab] = useState(editMode || location.state?.openHistory ? 2 : 1)
  const [patient, setPatient] = useState(null)
  const [showMensturalHistory, setShowMensturalHistory] = useState(false)
  const [formData, setFormData] = useState(emptyCase)
  const [medicineRows, setMedicineRows] = useState(() => freshConsultation ? [createMedicineRow()] : loadPharmacyDraft(patientId))
  const [attachmentCaseId, setAttachmentCaseId] = useState(null)
  const [attachmentDetails, setAttachmentDetails] = useState({})
  const [editingHistoryId, setEditingHistoryId] = useState(null)
  const [previousDetails, setPreviousDetails] = useState(null)
  const [pharmacySupplies, setPharmacySupplies] = useState([])
  const [prescriptionDetails, setPrescriptionDetails] = useState(null)
  const [investigationToDelete, setInvestigationToDelete] = useState(null)
  const [prescriptionHistoryOpenSignal, setPrescriptionHistoryOpenSignal] = useState(null)
  const [investigationHistoryOpenSignal, setInvestigationHistoryOpenSignal] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [savingDestination, setSavingDestination] = useState(null)
  const saving = useRef(false)
  const draftQueue = useRef(Promise.resolve())
  const draftSnapshot = useRef(null)
  const loadedDraftKey = useRef(null)
  const draftDirty = useRef(false)
  const draftFinished = useRef(false)
  const draftKey = `consultation-draft:${patientId}:${vitalsId || 'edit'}`
  const [message, setMessage] = useState(null)

  useEffect(() => {
    let current = true
    const load = async () => {
      loadedDraftKey.current = null
      setIsLoading(true)
      setMessage(null)
      try {
        const [patientResponse, caseResponse, genderResponse, pharmacyResponse] = await Promise.all([
          authorizedRequest(`Patient/GetById/${patientId}`),
          authorizedRequest(`CaseHistory/GetByPatient/${patientId}`),
          authorizedRequest('Gender/GetAll'),
          authorizedRequest('PharmacySupply/GetAll'),
        ])
        if (!patientResponse.ok) throw new Error('Unable to load patient details.')
        const patientData = await patientResponse.json()
        const genders = genderResponse.ok ? await genderResponse.json() : []
        const supplies = pharmacyResponse.ok ? (await pharmacyResponse.json()).filter((item) => Number(item.patientId) === patientId) : []
        const patientGender = genders.find((gender) => Number(gender.genderId) === Number(patientData.genderId))
        let caseData = emptyCase
        let loaded = null
        if (caseResponse.ok) {
          loaded = await caseResponse.json()
          caseData = Object.keys(emptyCase).reduce((result, section) => ({
            ...result,
            [section]: { ...emptyCase[section], ...(loaded[section] || {}) },
          }), {})
        }
        else if (caseResponse.status !== 404) throw new Error('Unable to load case history.')
        if (current) {
          setPatient(patientData)
          setShowMensturalHistory(patientGender?.sex?.trim().toLowerCase() === 'female')
          // Keep the complete response for the visit grids. caseData intentionally
          // contains only editable sections and would otherwise drop the history arrays.
          setPreviousDetails(loaded)
          setPharmacySupplies(supplies)
          if (!readOnly) setMedicineRows(freshConsultation ? [createMedicineRow()] : medicineListDefaults(loadPharmacyDraft(patientId), supplies))
          let recovered = null
          try { recovered = JSON.parse(localStorage.getItem(draftKey) || 'null') } catch { /* use server draft */ }
          recovered ||= loaded?.draft && Number(loaded.draft.vitalsId || 0) === Number(vitalsId || 0) ? loaded.draft : null
          if (!readOnly && recovered) {
            setFormData(Object.fromEntries(Object.keys(emptyCase).map((section) => [section, { ...emptyCase[section], ...recovered[section] }])))
            setMedicineRows(recovered.medicineRows?.length ? recovered.medicineRows : [createMedicineRow()])
          } else setFormData(editMode ? editValuesFromHistory(loaded) : readOnly ? caseData : { ...emptyCase, ...consultationPrescriptionDefaults(loaded, today(), freshConsultation) })
          draftSnapshot.current = null
          draftDirty.current = false
          draftFinished.current = false
          loadedDraftKey.current = draftKey
        }
      } catch (error) {
        if (current) setMessage({ color: 'danger', text: error.message })
      } finally {
        if (current) setIsLoading(false)
      }
    }
    if (Number.isInteger(patientId) && patientId > 0) load()
    else {
      setMessage({ color: 'danger', text: 'Invalid patient.' })
      setIsLoading(false)
    }
    return () => { current = false }
  }, [patientId, readOnly, editMode, freshConsultation, location.key, draftKey, vitalsId])

  useEffect(() => {
    if (!readOnly && !isLoading && loadedDraftKey.current === draftKey) savePharmacyDraft(patientId, medicineRows)
  }, [patientId, medicineRows, readOnly, isLoading, draftKey])

  const flushDraft = useCallback(() => {
    if (!draftDirty.current || !draftSnapshot.current || draftFinished.current) return draftQueue.current
    const snapshot = draftSnapshot.current
    draftDirty.current = false
    draftQueue.current = draftQueue.current.catch(() => {}).then(async () => {
      const response = await authorizedRequest('CaseHistory/SaveDetails', { method: 'POST', body: JSON.stringify(snapshot), keepalive: true })
      if (!response.ok) {
        let detail = `Server returned HTTP ${response.status}.`
        try {
          const problem = await response.json()
          detail = problem.message || problem.detail || Object.values(problem.errors || {}).flat().join(' ') || problem.title || detail
        } catch { /* retain the response status if the server did not return JSON */ }
        throw new Error(`Automatic draft save failed. ${detail} Your draft is retained on this device.`)
      }
    }).catch((error) => {
      if (draftSnapshot.current === snapshot) draftDirty.current = true
      throw error
    })
    return draftQueue.current
  }, [])

  useEffect(() => {
    if (readOnly || isLoading || !patient || loadedDraftKey.current !== draftKey || draftFinished.current || saving.current) return
    const snapshot = { patientId, ...formData, medicineRows, editMode, vitalsId, isDraft: true }
    const serialized = JSON.stringify(snapshot)
    if (!draftSnapshot.current) { draftSnapshot.current = snapshot; return }
    if (JSON.stringify(draftSnapshot.current) === serialized) return
    draftSnapshot.current = snapshot
    draftDirty.current = true
    localStorage.setItem(draftKey, serialized)
    const timer = window.setTimeout(() => { flushDraft().catch((error) => setMessage({ color: 'danger', text: error.message })) }, 500)
    return () => window.clearTimeout(timer)
  }, [formData, medicineRows, patientId, patient, isLoading, readOnly, draftKey, vitalsId, editMode, flushDraft])

  useEffect(() => {
    const persist = () => { flushDraft().catch(() => {}) }
    window.addEventListener('pagehide', persist)
    return () => { window.removeEventListener('pagehide', persist); persist() }
  }, [draftKey, flushDraft])

  const updateSection = (section, change) => setFormData((current) => ({
    ...current,
    [section]: { ...current[section], ...change },
  }))

  const uploadInvestigationAttachment = async (file, description = formData.investigation?.description, caseId) => {
    const body = new FormData()
    body.append('patientId', patientId)
    body.append('description', description || '')
    if (caseId) body.append('caseId', caseId)
    body.append('file', file)
    const response = await authorizedRequest('CaseHistory/UploadInvestigationAttachment', { method: 'POST', body })
    if (!response.ok) {
      let detail = 'Unable to upload investigation attachment.'
      try { detail = (await response.json()).message || detail } catch { /* use fallback */ }
      throw new Error(detail)
    }
    const historyResponse = await authorizedRequest(`CaseHistory/GetByPatient/${patientId}`)
    if (!historyResponse.ok) throw new Error('Attachment uploaded, but investigation history could not be refreshed.')
    setPreviousDetails(await historyResponse.json())
    setInvestigationHistoryOpenSignal((value) => (value ?? 0) + 1)
    setMessage({ color: 'success', text: 'Investigation attachment uploaded successfully.' })
  }

  const viewInvestigationAttachment = async (investigationId) => {
    const preview = window.open('', '_blank')
    try {
      const response = await authorizedRequest(`CaseHistory/ViewInvestigationAttachment/${investigationId}`)
      if (!response.ok) {
        let detail = 'Unable to view investigation attachment.'
        try { detail = (await response.json()).message || detail } catch { /* use fallback */ }
        throw new Error(detail)
      }
      const objectUrl = URL.createObjectURL(await response.blob())
      if (preview) preview.location.href = objectUrl
      else window.open(objectUrl, '_blank')
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60000)
    } catch (error) {
      preview?.close()
      setMessage({ color: 'danger', text: error.message })
    }
  }

  const deleteInvestigation = async () => {
    if (investigationToDelete === null) return
    const investigationId = investigationToDelete
    setInvestigationToDelete(null)

    try {
      const response = await authorizedRequest(`CaseHistory/DeleteInvestigation/${investigationId}`, { method: 'DELETE' })
      if (!response.ok) {
        let detail = 'Unable to delete investigation.'
        try { detail = (await response.json()).message || detail } catch { /* use fallback */ }
        throw new Error(detail)
      }

      const historyResponse = await authorizedRequest(`CaseHistory/GetByPatient/${patientId}`)
      if (!historyResponse.ok) throw new Error('Investigation deleted, but history could not be refreshed.')
      setPreviousDetails(await historyResponse.json())
      setMessage({ color: 'success', text: 'Investigation deleted successfully.' })
    } catch (error) {
      setMessage({ color: 'danger', text: error.message })
    }
  }

  const save = async (destination = null) => {
    if (readOnly || saving.current) return
    saving.current = true
    setSavingDestination(destination || null)
    setIsSaving(true)
    setMessage(null)
    let savedSuccessfully = false
    try {
      await flushDraft()
      if (destination && !location.state?.vitalsId) throw new Error('Open an active consultation before moving this patient.')
      const response = await authorizedRequest('CaseHistory/SaveDetails', {
        method: 'POST',
        body: JSON.stringify({
          patientId, ...formData, medicineRows, editMode,
          vitalsId: location.state?.vitalsId || null,
          followUp: { ...formData.followUp, followUpDate: formData.followUp.followUpDate || null },
        }),
      })
      if (!response.ok) {
        let detail = 'Unable to save case details.'
        try { const problem = await response.json(); detail = problem.message || problem.detail || Object.values(problem.errors || {}).flat().join(' ') || problem.title || detail } catch { /* use fallback */ }
        throw new Error(detail)
      }
      const saved = await response.json()
      setPreviousDetails(saved)
      setPrescriptionHistoryOpenSignal((value) => (value ?? 0) + 1)
      savedSuccessfully = true
      if (destination) {
        const medicines = medicineRows
          .filter((row) => Number.isInteger(Number(row.medicineId)) && Number(row.medicineId) > 0)
          .map((row) => ({ medicineId: Number(row.medicineId), morning: Boolean(row.morning), noon: Boolean(row.noon), evening: Boolean(row.evening), night: Boolean(row.night), beforeFood: Boolean(row.beforeFood) }))
        await PostData(destination === 'pharmacy' ? 'PharmacySupply' : 'Billing', 'MoveFromConsultation', {
          vitalsId: location.state.vitalsId, medicines,
        })
        clearPharmacyDraft(patientId)
      }
      draftFinished.current = Boolean(destination)
      draftDirty.current = false
      localStorage.removeItem(draftKey)
      if (destination) navigate('/tokens')
      else setMessage({ color: 'success', text: 'Case details saved successfully.' })
    } catch (error) {
      setMessage({ color: 'danger', text: `${savedSuccessfully && destination ? 'Case details saved, but the patient could not be moved. ' : ''}${error.message}` })
    } finally {
      saving.current = false
      setIsSaving(false)
      setSavingDestination(null)
    }
  }

  if (isLoading) return <div className="d-flex justify-content-center py-5"><CSpinner color="primary" /></div>

  const panel = (content) => content
  const historyTable = (title, columns, items, extraProps = {}) => <VisitHistoryTable collapsible={!readOnly} title={title} columns={columns} items={items} {...extraProps} />
  const newestVisitFirst = (items) => [...items].sort((left, right) => {
    const dateOrder = String(right.visitDate || '').localeCompare(String(left.visitDate || ''))
    return dateOrder || Number(right.id || right.investigationId || 0) - Number(left.id || left.investigationId || 0)
  })
  const physicalHistory = newestVisitFirst(previousDetails?.physicalExaminationHistory || []).map((item) => ({
    Date: item.visitDate, Appearance: item.appearance, Temperature: item.temperature, Pulse: item.pulse,
    Chest: item.chest, BP: item.bp, RespRate: item.respiratoryNote, SystemicExamination: item.systemicExamination,
  }))
  const investigationHistory = newestVisitFirst(previousDetails?.investigationHistory || []).map((item) => ({
    Date: item.visitDate,
    Investigation: item.description,
    Attachment: item.hasAttachment ? (
      <CButton color="info" variant="ghost" size="sm" title="View attachment" aria-label="View investigation attachment" onClick={() => viewInvestigationAttachment(item.investigationId)}>
        <CIcon icon={cilMagnifyingGlass} />
      </CButton>
    ) : <span className="text-body-secondary">—</span>,
    Actions: readOnly ? null : (
      <CButton color="danger" variant="ghost" size="sm" title="Delete investigation" aria-label="Delete investigation" onClick={() => setInvestigationToDelete(item.investigationId)}>
        <CIcon icon={cilTrash} />
      </CButton>
    ),
  }))
  const diagnosisHistory = newestVisitFirst(previousDetails?.diagnosisHistory || []).map((item) => ({
    Date: item.visitDate, Diagnosis: item.diagnosis, PlanOfTreatment: item.planOfTreatment, BasisOfSelection: item.basisOfSelectionOfMed,
  }))
  const attachmentVisits = newestVisitFirst(previousDetails?.caseHistoryHistory || []).filter((visit) => visit.caseId)
  const selectedAttachmentCaseId = attachmentVisits.find((visit) => visit.caseId === attachmentCaseId)?.caseId ?? attachmentVisits[0]?.caseId
  const caseSectionHistory = {
    caseHistory: newestVisitFirst(previousDetails?.caseHistoryHistory || []).map((item) => ({
      Date: item.visitDate === '0001-01-01' ? '' : item.visitDate,
      PastHistory: item.pastHistory || '', PresentingIllness: item.presentingComplaints || '', FamilyHistory: item.familyHistory || '',
      OccupationalHistory: item.occupationalHistory || '',
      Actions: readOnly && item.caseId ? <CButton size="sm" variant="outline" color="primary"
        aria-label={`Edit case history for ${item.visitDate}`} onClick={() => setEditingHistoryId(item.caseId)}>Edit</CButton> : null,
    })),
    mensturalHistory: newestVisitFirst(previousDetails?.mensturalHistoryHistory || []).map((item) => ({ Date: item.visitDate, LMP: item.lmp, Duration: item.duration, Flow: item.flow, Clots: item.clots, Cycle: item.cycle, Others: item.others })),
    obstetricalHistory: newestVisitFirst(previousDetails?.obstetricalHistoryHistory || []).map((item) => ({ Date: item.visitDate, Description: item.description })),
    physicalGenerals: newestVisitFirst(previousDetails?.physicalGeneralsHistory || []).map((item) => ({
      Date: item.visitDate === '0001-01-01' ? '' : item.visitDate,
      Appetite: item.appetite || '', Thirst: item.thirst || '', Sleep: item.sleep || '', Stool: item.stool || '',
      Urine: item.urine || '', Sweat: item.sweat || '', Modalities: item.modalities || '',
      Desires: item.desires || '', Aversions: item.aversions || '', Thermal: item.thermal || '', Others: item.others || '',
    })),
    mentalGenerals: newestVisitFirst(previousDetails?.mentalGeneralsHistory || []).map((item) => ({ Date: item.visitDate, Description: item.description })),
  }
  const openHistoryPrescription = (item) => {
    const prescriptionDate = String(item.prescriptionDate || '').slice(0, 10)
    const medicines = pharmacySupplies.filter((supply) => item.pharmacyDate
      ? String(supply.date) === String(item.pharmacyDate) && (!item.doctorId || supply.doctorId === item.doctorId)
      : !item.vitalsId && String(supply.date || '').slice(0, 10) === prescriptionDate)
    const first = medicines[0]
    setPrescriptionDetails({
      patientId,
      patientName: `${patient?.firstName || ''} ${patient?.lastName || ''}`.trim(),
      patientDob: patient?.dob,
      patientAge: patient?.age,
      doctorId: item.doctorId ?? first?.doctorId,
      doctorName: item.doctorName ?? first?.doctorName,
      doctorQualification: item.doctorId ? item.doctorQualification : first?.doctorQualification,
      doctorRegistration: item.doctorId ? item.doctorRegistration : first?.doctorRegistration,
      date: item.prescriptionDate,
      description: item.prescription,
      homoeoMedicines: item.homoeoMedicines || [],
      medicines,
    })
  }
  const prescriptionHistory = (previousDetails?.prescriptionFollowUpHistory || []).map((item) => ({
    FollowUp: item.followUp,
    Prescription: (
      <div className="d-flex align-items-center gap-2">
        <span>{item.prescription}</span>{item.homoeoMedicines?.length > 0 && <HomoeoMedicineTable rows={item.homoeoMedicines} readOnly />}
        <CButton color="info" variant="ghost" size="sm" title="View prescription" aria-label="View prescription" onClick={() => openHistoryPrescription(item)}>
          <CIcon icon={cilInfo} />
        </CButton>
      </div>
    ),
    PrescriptionDate: item.prescriptionDate,
    FollowUpDate: item.followUpDate,
  }))

  return (
    <>
      {message && <CAlert color={message.color} dismissible onClose={() => setMessage(null)}>{message.text}</CAlert>}
      {editMode && !readOnly && <div className="mb-3"><CButton color="success" className="case-details-save" disabled={isSaving} onClick={() => save()}><CIcon icon={cilSave} className="me-2" />{isSaving ? 'Saving...' : 'Update Case Details'}</CButton></div>}
      {editingHistoryId && (
        <EditHistoryEntry
          patient={{ ...patient, patientId, editableHistoryId: editingHistoryId }}
          onClose={() => setEditingHistoryId(null)}
          onUpload={(file, description) => uploadInvestigationAttachment(file, description, editingHistoryId)}
          onSaved={(entry) => setPreviousDetails((current) => ({
            ...current,
            caseHistoryHistory: current.caseHistoryHistory.map((row) =>
              row.caseId === editingHistoryId ? { ...row, ...entry } : row),
          }))}
        />
      )}
      <PrescriptionView visible={Boolean(prescriptionDetails)} onClose={() => setPrescriptionDetails(null)} prescription={prescriptionDetails} />
      <CModal
        visible={investigationToDelete !== null}
        onClose={() => setInvestigationToDelete(null)}
        alignment="center"
        aria-labelledby="delete-investigation-title"
      >
        <CModalHeader><CModalTitle id="delete-investigation-title">Delete investigation</CModalTitle></CModalHeader>
        <CModalBody>Delete this investigation and its uploaded attachment?</CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setInvestigationToDelete(null)}>Cancel</CButton>
          <CButton color="danger" onClick={deleteInvestigation}>Delete</CButton>
        </CModalFooter>
      </CModal>
      <CTabs activeItemKey={activeTab} onChange={setActiveTab} className="case-details-tabs">
        <CTabList className="form-tabs" variant="tabs" layout="justified">
          <CTab itemKey={1}>Details</CTab><CTab itemKey={2}>Case History</CTab><CTab itemKey={3}>Physical Examination</CTab>
          <CTab itemKey={4}>Investigation</CTab><CTab itemKey={5}>Diagnosis</CTab><CTab itemKey={6}>Prescription &amp; Follow Up</CTab>
        </CTabList>
        <CTabContent>
          <CTabPanel className="py-3" itemKey={1}>{panel(<PatientCard patient={patient} />, 2)}</CTabPanel>
          <CTabPanel className="py-3" itemKey={2}>{panel(<CaseHistory value={formData} updateSection={updateSection} history={caseSectionHistory} readOnly={readOnly} showMensturalHistory={showMensturalHistory} />, 3)}</CTabPanel>
          <CTabPanel className="py-3" itemKey={3}>{panel(<>{!readOnly && <PhyExamination value={formData.physicalExamination} onChange={(change) => updateSection('physicalExamination', change)} />}{historyTable('Previous Physical Examinations', ['Date', 'Appearance', 'Temperature', 'Pulse', 'Chest', 'BP', { key: 'RespRate', label: 'Resp. Rate' }, { key: 'SystemicExamination', label: 'Systemic Examination' }], physicalHistory)}</>, 4)}</CTabPanel>
          <CTabPanel className="py-3" itemKey={4}>{panel(<>{!readOnly && <Investigation value={formData.investigation} onChange={(change) => updateSection('investigation', change)} onUpload={uploadInvestigationAttachment} />}
            {readOnly && selectedAttachmentCaseId && (
              <div className="mb-3">
                <CFormSelect className="mb-3" label="Visit for attachment"
                  value={selectedAttachmentCaseId} onChange={(event) => setAttachmentCaseId(Number(event.target.value))}>
                  {attachmentVisits.map((visit) => <option key={visit.caseId} value={visit.caseId}>
                    {visit.visitDate} · Case #{visit.caseId}
                  </option>)}
                </CFormSelect>
                <Investigation value={attachmentDetails} onChange={setAttachmentDetails}
                  onUpload={async (file) => {
                    await uploadInvestigationAttachment(file, attachmentDetails.description || '', selectedAttachmentCaseId)
                    setAttachmentDetails({})
                  }} />
              </div>
            )}{historyTable('Previous Investigations', ['Date', 'Investigation', 'Attachment', ...(!readOnly ? ['Actions'] : [])], investigationHistory, { openSignal: investigationHistoryOpenSignal })}</>, 5)}</CTabPanel>
          <CTabPanel className="py-3" itemKey={5}>{panel(<>{!readOnly && <Diagnosis value={formData.diagnosis} onChange={(change) => updateSection('diagnosis', change)} />}{historyTable('Previous Diagnoses', ['Date', 'Diagnosis', { key: 'PlanOfTreatment', label: 'Plan of Treatment' }, { key: 'BasisOfSelection', label: 'Basis of Selection of Medicine' }], diagnosisHistory)}</>, 6)}</CTabPanel>
          <CTabPanel className="py-3" itemKey={6}>
            {!readOnly && <FollowUp prescription={formData.prescription} followUp={formData.followUp} medicineRows={medicineRows} onMedicineRowsChange={setMedicineRows} onPrescriptionChange={(change) => updateSection('prescription', change)} onFollowUpChange={(change) => updateSection('followUp', change)} action={<div className="d-flex flex-wrap gap-2">
              {!editMode && location.state?.vitalsId && <>
                <CButton color="success" className="case-details-save" disabled={isSaving} aria-busy={isSaving && savingDestination === 'pharmacy'} onClick={() => save('pharmacy')}>{isSaving && savingDestination === 'pharmacy' ? <><CSpinner size="sm" className="me-2" /><span role="status">Saving...</span></> : 'Save & Move to Pharmacy'}</CButton>
                <CButton color="success" className="case-details-save" disabled={isSaving} aria-busy={isSaving && savingDestination === 'billing'} onClick={() => save('billing')}>{isSaving && savingDestination === 'billing' ? <><CSpinner size="sm" className="me-2" /><span role="status">Saving...</span></> : 'Save & Move to Billing'}</CButton>
              </>}
            </div>} />}
            {historyTable('Previous Prescription & Follow Up', [{ key: 'FollowUp', label: 'Follow Up' }, 'Prescription', { key: 'PrescriptionDate', label: 'Prescription Date' }, { key: 'FollowUpDate', label: 'Follow-up Date' }], prescriptionHistory, { openSignal: prescriptionHistoryOpenSignal })}
          </CTabPanel>
        </CTabContent>
      </CTabs>
      <div className="case-tab-navigation" aria-label="Case detail tab navigation">
        <div className="case-tab-navigation__group">
          <CButton
            color="primary"
            className="case-tab-navigation__button rounded-circle"
            title="Go to first tab"
            aria-label="Go to first tab"
            disabled={activeTab === 1}
            onClick={() => setActiveTab(1)}
          >
            <CIcon icon={cilMediaStepBackward} />
          </CButton>
          <CButton
            color="primary"
            className="case-tab-navigation__button rounded-circle"
            title="Previous tab"
            aria-label="Open previous tab"
            disabled={activeTab === 1}
            onClick={() => setActiveTab((tab) => Math.max(1, tab - 1))}
          >
            <CIcon icon={cilArrowLeft} />
          </CButton>
        </div>
        <div className="case-tab-navigation__group">
          <CButton
            color="primary"
            className="case-tab-navigation__button rounded-circle"
            title="Next tab"
            aria-label="Open next tab"
            disabled={activeTab === 6}
            onClick={() => setActiveTab((tab) => Math.min(6, tab + 1))}
          >
            <CIcon icon={cilArrowRight} />
          </CButton>
          <CButton
            color="primary"
            className="case-tab-navigation__button rounded-circle"
            title="Go to last tab"
            aria-label="Go to last tab"
            disabled={activeTab === 6}
            onClick={() => setActiveTab(6)}
          >
            <CIcon icon={cilMediaStepForward} />
          </CButton>
        </div>
      </div>
    </>
  )
}

export default CaseDetails
