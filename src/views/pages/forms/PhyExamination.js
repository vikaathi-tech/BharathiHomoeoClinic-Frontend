import React from 'react'
import { CCol, CForm, CFormInput, CFormLabel, CFormTextarea, CRow } from '@coreui/react'

const fields = [['appearance', 'Appearance', 'text'], ['temperature', 'Temperature', 'number'], ['pulse', 'Pulse', 'number'], ['chest', 'Chest', 'text'], ['bp', 'BP', 'text'], ['respiratoryNote', 'Resp. Rate', 'text']]

const PhyExamination = ({ value = {}, onChange = () => {} }) => (
  <CForm>
    <CRow className="g-3 mb-3">
      {fields.map(([key, label, type]) => (
        <CCol md={6} key={key}>
          <CFormInput type={type} id={`pe-${key}`} floatingLabel={label} placeholder={label} value={value[key] ?? ''} onChange={(event) => onChange({ [key]: event.target.value })} />
        </CCol>
      ))}
    </CRow>
    <div className="form-floating mb-3">
      <CFormTextarea id="pe-sysexam" placeholder="Systemic Examination (If Any)" style={{ height: '8rem' }} value={value.systemicExamination || ''} onChange={(event) => onChange({ systemicExamination: event.target.value })} />
      <CFormLabel htmlFor="pe-sysexam">Systemic Examination (If Any)</CFormLabel>
    </div>
  </CForm>
)

export default PhyExamination
