import React from 'react'
import { CCol, CFormInput, CFormLabel, CRow, CTable, CTableBody, CTableDataCell, CTableRow } from '@coreui/react'

const rows = [['appetite', 'Appetite', 'stool', 'Stool'], ['thirst', 'Thirst', 'urine', 'Urine'], ['sleep', 'Sleep', 'sweat', 'Sweat']]

const lengthyFields = [['modalities', 'Modalities'], ['desires', 'Desire'], ['aversions', 'Aversion'], ['thermal', 'Thermal'], ['others', 'Others']]

const PhysicalGenerals = ({ value = {}, caseHistoryValue = {}, onChange = () => {}, onCaseHistoryChange = () => {} }) => (
  <>
    <CTable bordered hover responsive>
    <CTableBody>
      {rows.map(([leftKey, leftLabel, rightKey, rightLabel]) => (
        <CTableRow key={leftKey}>
          <CTableDataCell className="align-middle fw-semibold">{leftLabel}</CTableDataCell>
          <CTableDataCell><CFormInput aria-label={leftLabel} value={value[leftKey] || ''} onChange={(event) => onChange({ [leftKey]: event.target.value })} /></CTableDataCell>
          <CTableDataCell className="align-middle fw-semibold">{rightLabel}</CTableDataCell>
          <CTableDataCell><CFormInput aria-label={rightLabel} value={value[rightKey] || ''} onChange={(event) => onChange({ [rightKey]: event.target.value })} /></CTableDataCell>
        </CTableRow>
      ))}
    </CTableBody>
    </CTable>
    <div className="mb-3">
      {lengthyFields.map(([key, label]) => (
        <CRow className="g-3 align-items-center mb-3" key={key}>
          <CCol md={3}><CFormLabel className="mb-md-0" htmlFor={`pg-${key}`}>{label}</CFormLabel></CCol>
          <CCol md={9}><CFormInput id={`pg-${key}`} value={caseHistoryValue[key] || ''} onChange={(event) => onCaseHistoryChange({ [key]: event.target.value })} /></CCol>
        </CRow>
      ))}
    </div>
  </>
)

export default PhysicalGenerals
