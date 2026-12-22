import React from 'react'
import { CFormLabel, CFormTextarea } from '@coreui/react'
import ModernDateInput from '../../../components/ModernDateInput'
import Prescription from './Prescription'

const FollowUp = ({ prescription = {}, followUp = {}, medicineRows, onMedicineRowsChange, onPrescriptionChange = () => {}, onFollowUpChange = () => {}, action }) => (
  <div>
    <Prescription value={prescription} onChange={onPrescriptionChange} medicineRows={medicineRows} onMedicineRowsChange={onMedicineRowsChange} />
    <div className="form-floating mb-3">
      <CFormTextarea id="followup" placeholder="Follow Up" style={{ height: '8rem' }} value={followUp.description || ''} onChange={(event) => onFollowUpChange({ description: event.target.value })} />
      <CFormLabel htmlFor="followup">Follow Up</CFormLabel>
    </div>
    <div className="follow-up-footer mb-3">
      <div className="follow-up-footer__date">
        <ModernDateInput label="Follow-up Date" value={followUp.followUpDate || ''} onChange={(event) => onFollowUpChange({ followUpDate: event.target.value || null })} />
      </div>
      {action && (
        <div className="follow-up-footer__action">{action}</div>
      )}
    </div>
  </div>
)

export default FollowUp
