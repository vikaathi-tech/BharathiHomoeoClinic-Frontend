import React from 'react'
import { CForm, CFormLabel, CFormTextarea } from '@coreui/react'

const ObstetricalHistory = ({ value = {}, onChange = () => {} }) => (
  <CForm>
    <div className="form-floating mb-3">
      <CFormTextarea id="obs-history" placeholder="Obstetrical History" style={{ height: '8rem' }} value={value.description || ''} onChange={(event) => onChange({ description: event.target.value })} />
      <CFormLabel htmlFor="obs-history">Obstetrical History</CFormLabel>
    </div>
  </CForm>
)

export default ObstetricalHistory
