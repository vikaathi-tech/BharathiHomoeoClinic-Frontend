import React, { useEffect, useState } from 'react'
import { CButton, CFormTextarea, CModal, CModalBody, CModalFooter, CModalHeader, CModalTitle } from '@coreui/react'
import Investigation from '../forms/Investigation'
import { authenticatedRequest } from '../../../authenticatedRequest'

const fields = {
  presentingComplaints: 'Presenting complaints',
  pastHistory: 'Past history',
  familyHistory: 'Family history',
  occupationalHistory: 'Occupational history',
  modalities: 'Modalities',
  desires: 'Desires',
  aversions: 'Aversions',
  thermal: 'Thermal',
  others: 'Other notes',
}

export default function EditHistoryEntry({ patient, onClose, onSaved, onUpload }) {
  const path = `CaseHistory/patients/${patient.patientId}/history/${patient.editableHistoryId}`
  const [entry, setEntry] = useState(null)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [attachment, setAttachment] = useState({})
  const [uploaded, setUploaded] = useState(false)

  useEffect(() => {
    let active = true
    authenticatedRequest(path).then(async (response) => {
      if (!response.ok) throw new Error('Could not load the case history.')
      const data = await response.json()
      if (active) setEntry(data)
    }).catch((failure) => { if (active) setError(failure.message) })
    return () => { active = false }
  }, [path])

  const save = async () => {
    setSaving(true)
    setError('')
    try {
      const response = await authenticatedRequest(path, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(Object.keys(fields).map((key) => [key, entry[key] ?? '']))),
      })
      if (!response.ok) throw new Error('Could not save the case history.')
      onSaved?.(entry)
      onClose()
    } catch (failure) {
      setError(failure.message)
      setSaving(false)
    }
  }

  return <CModal visible scrollable backdrop="static" onClose={() => { if (!saving && !uploading) onClose() }}>
    <CModalHeader><CModalTitle>Edit case history</CModalTitle></CModalHeader>
    <CModalBody>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {entry ? <>
        <p>{patient.firstName} {patient.lastName} · {entry.visitDate}</p>
        {Object.entries(fields).map(([key, name]) => <CFormTextarea key={key} className="mb-3"
          label={name} value={entry[key] ?? ''} disabled={saving}
          onChange={(event) => setEntry({ ...entry, [key]: event.target.value })} />)}
        <h3 className="h6">Investigation attachments</h3>
        <Investigation inputId="case-history-investigation" disabled={saving} value={attachment} onChange={setAttachment} onUpload={async (file) => {
          setUploading(true)
          setUploaded(false)
          try {
            await onUpload(file, attachment.description)
            setAttachment({})
            setUploaded(true)
          } finally {
            setUploading(false)
          }
        }} />
        {uploaded && <p role="status" className="mt-2">Attachment added. You can add another.</p>}
      </> : !error && <p>Loading case history…</p>}
    </CModalBody>
    <CModalFooter>
      <CButton color="secondary" disabled={saving || uploading} onClick={onClose}>Cancel</CButton>
      <CButton color="primary" disabled={!entry || saving || uploading} onClick={save}>{saving ? 'Saving…' : 'Save'}</CButton>
    </CModalFooter>
  </CModal>
}
