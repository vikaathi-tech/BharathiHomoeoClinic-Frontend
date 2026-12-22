import React from 'react'
import { CForm, CFormLabel, CFormTextarea } from '@coreui/react'

const Case = ({ value = {}, onChange = () => {} }) => (
  <CForm>
    <div className="form-floating mb-3">
      <CFormTextarea
        id="pres-complaints"
        placeholder="Presenting Illness"
        style={{ height: '8rem' }}
        value={value.presentingComplaints || ''}
        onChange={(event) => onChange({ presentingComplaints: event.target.value })}
      />
      <CFormLabel htmlFor="pres-complaints">Presenting Illness</CFormLabel>
    </div>
    <div className="form-floating mb-3">
      <CFormTextarea
        id="past-history"
        placeholder="Past History"
        style={{ height: '8rem' }}
        value={value.pastHistory || ''}
        onChange={(event) => onChange({ pastHistory: event.target.value })}
      />
      <CFormLabel htmlFor="past-history">Past History</CFormLabel>
    </div>
    <div className="form-floating mb-3">
      <CFormTextarea
        id="family-history"
        placeholder="Family History"
        style={{ height: '8rem' }}
        value={value.familyHistory || ''}
        onChange={(event) => onChange({ familyHistory: event.target.value })}
      />
      <CFormLabel htmlFor="family-history">Family History</CFormLabel>
    </div>
    <div className="form-floating mb-3">
      <CFormTextarea
        id="occupational-history"
        placeholder="Occupational History"
        style={{ height: '8rem' }}
        value={value.occupationalHistory || ''}
        onChange={(event) => onChange({ occupationalHistory: event.target.value })}
      />
      <CFormLabel htmlFor="occupational-history">Occupational History</CFormLabel>
    </div>
  </CForm>
)

export default Case
