import React from 'react'
import { CForm, CFormLabel, CFormTextarea } from '@coreui/react'

const Diagnosis = ({ value = {}, onChange = () => {} }) => (
  <CForm>
    <div className="form-floating mb-3">
      <CFormTextarea id="diagnosis" placeholder="Diagnosis" style={{ height: '8rem' }} value={value.diagnosis || ''} onChange={(event) => onChange({ diagnosis: event.target.value })} />
      <CFormLabel htmlFor="diagnosis">Diagnosis</CFormLabel>
    </div>
    <div className="form-floating mb-3">
      <CFormTextarea id="planoftrtmt" placeholder="Plan of Treatment" style={{ height: '8rem' }} value={value.planOfTreatment || ''} onChange={(event) => onChange({ planOfTreatment: event.target.value })} />
      <CFormLabel htmlFor="planoftrtmt">Plan of Treatment</CFormLabel>
    </div>
    <div className="form-floating mb-3">
      <CFormTextarea id="basisofsel" placeholder="Basis of Selection" style={{ height: '8rem' }} value={value.basisOfSelectionOfMed || ''} onChange={(event) => onChange({ basisOfSelectionOfMed: event.target.value })} />
      <CFormLabel htmlFor="basisofsel">Basis of Selection of Medicine &amp; Potency</CFormLabel>
    </div>
  </CForm>
)

export default Diagnosis
