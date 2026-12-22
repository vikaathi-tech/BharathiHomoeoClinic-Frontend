import React, { useState } from 'react'
import { CButton, CModal, CModalBody, CModalFooter, CModalHeader } from '@coreui/react'
import useQueueGridRefresh from '../../../components/useQueueGridRefresh'
import { useFetchData } from '../../../Api'
import VitalsForm from '../forms/VitalsForm'
import PaginatedTable from './PaginatedTable'

const formatOpNumber = (patientId) => String(patientId).padStart(5, '0')
const Vitals = () => {
  const [visible, setVisible] = useState(false)
  const [selectedPatient, setSelectedPatient] = useState(null)
  const [isSaving, setIsSaving] = useState(false)
  const { datalist: tokens, fetchItems: fetchTokens } = useFetchData('Token', 'GetVitalsQueue')
  const { datalist: patients } = useFetchData('Patient', 'GetAll')
  const { fetchItems: fetchVitals } = useFetchData('Vitals', 'GetAll')

  useQueueGridRefresh('vitals', fetchTokens)

  const openForm = (token) => {
    const patient = patients.find((item) => item.patientId === token.patientId) || token
    setSelectedPatient(patient)
    setVisible(true)
  }

  const handleSaved = async () => {
    await Promise.all([fetchTokens(), fetchVitals()])
    setVisible(false)
  }

  const columns = [
    { key: 'TokenNo', label: 'Token No', _props: { scope: 'col' } },
    { key: 'OPNo', label: 'OP Number', _props: { scope: 'col' } },
    { key: 'Name', label: 'Patient Name', _props: { scope: 'col' } },
    { key: 'Contact', label: 'Contact', _props: { scope: 'col' } },
    { key: 'EntryTime', label: 'Entry Time', _props: { scope: 'col' } },
    { key: 'Action', label: 'Action', _props: { scope: 'col' } },
  ]

  const items = tokens.map((token) => ({
    TokenNo: token.tokenNumber,
    OPNo: formatOpNumber(token.patientId),
    Name: token.patientName,
    Contact: token.primaryContactNo || 'N/A',
    EntryTime: new Date(token.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    _sortValues: { EntryTime: new Date(token.createdAt).getTime() },
    Action: <CButton size="sm" color="primary" onClick={() => openForm(token)}>Check Vitals</CButton>,
  }))

  return <>
    <PaginatedTable gridTitle="Vitals" columns={columns} items={items} />
    <CModal visible={visible} onClose={() => !isSaving && setVisible(false)} size="xl" alignment="center" backdrop="static">
      <CModalHeader>Enter Vitals{selectedPatient ? ` - ${formatOpNumber(selectedPatient.patientId)} ${selectedPatient.firstName || ''} ${selectedPatient.lastName || ''}` : ''}</CModalHeader>
      <CModalBody><VitalsForm patient={selectedPatient} onSaved={handleSaved} onSavingChange={setIsSaving} /></CModalBody>
      <CModalFooter>
        <CButton color="secondary" disabled={isSaving} onClick={() => setVisible(false)}>Close</CButton>
        <CButton color="primary" type="submit" form="vitals-entry-form" disabled={isSaving}>{isSaving ? 'Moving...' : 'Move To Consultation'}</CButton>
      </CModalFooter>
    </CModal>
  </>
}

export default Vitals

