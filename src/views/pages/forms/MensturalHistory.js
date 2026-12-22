import React from 'react'
import { CCol, CForm, CFormInput, CRow } from '@coreui/react'

const fields = [
  ['lmp', 'LMP'], ['duration', 'Duration'], ['flow', 'Flow'],
  ['clots', 'Clots'], ['cycle', 'Cycle'], ['others', 'Others'],
]

const MensturalHistory = ({ value = {}, onChange = () => {} }) => (
  <CForm>
    <CRow className="g-3">
      {fields.map(([key, label]) => (
        <CCol md={6} key={key}>
          <CFormInput
            id={`mh-${key}`}
            floatingLabel={label}
            placeholder={label}
            value={value[key] || ''}
            onChange={(event) => onChange({ [key]: event.target.value })}
          />
        </CCol>
      ))}
    </CRow>
  </CForm>
)

export default MensturalHistory
