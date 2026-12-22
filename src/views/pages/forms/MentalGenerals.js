import React from 'react'
import { CForm, CFormLabel, CFormTextarea } from '@coreui/react'

const MentalGenerals = ({ value = {}, onChange = () => {} }) => (
  <CForm>
    <div className="form-floating mb-3">
      <CFormTextarea id="ment-generals" placeholder="Mental Generals" style={{ height: '8rem' }} value={value.description || ''} onChange={(event) => onChange({ description: event.target.value })} />
      <CFormLabel htmlFor="ment-generals">Mental Generals</CFormLabel>
    </div>
  </CForm>
)

export default MentalGenerals
