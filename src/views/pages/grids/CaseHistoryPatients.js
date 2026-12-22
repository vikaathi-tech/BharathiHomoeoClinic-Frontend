import React, { useState } from 'react'
import { CButton } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilMagnifyingGlass, cilPencil } from '@coreui/icons'
import { useNavigate } from 'react-router-dom'
import { useFetchData } from '../../../Api'
import PaginatedTable, { GridLoader } from './PaginatedTable'
import ModernDateInput from '../../../components/ModernDateInput'

const CaseHistoryPatients = () => {
  const navigate = useNavigate()
  const [consultedDate, setConsultedDate] = useState('')
  const { datalist, isLoading, fetchError } = useFetchData(
    'CaseHistory', consultedDate ? `GetPatients?consultedDate=${encodeURIComponent(consultedDate)}` : 'GetPatients',
  )

  const columns = [
    { key: 'opNo', label: 'OP No', _props: { scope: 'col' } },
    { key: 'name', label: 'Patient Name', _props: { scope: 'col' } },
    { key: 'contact', label: 'Contact', _props: { scope: 'col' } },
    { key: 'actions', label: 'Actions', _props: { scope: 'col' } },
  ]
  const items = datalist.map((patient) => ({
    opNo: String(patient.patientId).padStart(5, '0'),
    name: `${patient.firstName || ''} ${patient.lastName || ''}`.trim(),
    contact: patient.primaryContactNo || 'N/A',
    actions: <>{(
      <CButton
        color="primary"
        variant="ghost"
        className="grid-action-blue"
        size="sm"
        title="View case history"
        aria-label={`View case history for ${patient.firstName || ''} ${patient.lastName || ''}`.trim()}
        onClick={() => navigate(`/case-history/${patient.patientId}`)}
      >
        <CIcon icon={cilMagnifyingGlass} />
      </CButton>
    )}{Boolean(patient.editableHistoryId) && (
      <CButton color="primary" variant="ghost" size="sm" title="Edit case history" aria-label="Edit case history"
        onClick={() => navigate(`/case-history/${patient.patientId}`, { state: { openHistory: true } })}><CIcon icon={cilPencil} /></CButton>
    )}</>,
  }))

  return <>
    <div className="d-flex align-items-end gap-2 mb-3">
      <ModernDateInput label="Consulted date" value={consultedDate}
        onChange={(event) => setConsultedDate(event.target.value)} />
      <CButton color="secondary" variant="outline" disabled={!consultedDate}
        onClick={() => setConsultedDate('')}>Clear</CButton>
    </div>
    {isLoading ? <GridLoader /> : fetchError ? <div className="text-danger" role="alert">{fetchError}</div>
      : <PaginatedTable key={consultedDate} columns={columns} items={items} gridTitle="Case History" />}
  </>
}

export default CaseHistoryPatients
