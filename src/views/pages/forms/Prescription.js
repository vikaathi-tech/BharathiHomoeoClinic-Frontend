import React from 'react'
import { CForm, CFormLabel, CFormTextarea } from '@coreui/react'
import PrescriptionMedicineTable from './PrescriptionMedicineTable'
import HomoeoMedicineTable from './HomoeoMedicineTable'
import { useFetchData } from '../../../Api'

const Prescription = ({ value = {}, onChange = () => {}, medicineRows, onMedicineRowsChange }) => {
  const { datalist: features, fetchError } = useFetchData('Medicine', 'Features')
  const { datalist: batches } = useFetchData('PharmacySupply', 'AvailableBatches',
    features.homoeoMedicine === true || features.patetntMedicinePrescription === true)
  return (
  <CForm>
    <div className="form-floating mb-3">
      <CFormTextarea id="prescription" placeholder="Prescription" style={{ height: '8rem' }} value={value.description || ''} onChange={(event) => onChange({ description: event.target.value })} />
      <CFormLabel htmlFor="prescription">Prescription</CFormLabel>
    </div>
    {fetchError && <div className="text-danger" role="alert">Unable to load medicine settings: {fetchError}</div>}
    {features.homoeoMedicine === true && <HomoeoMedicineTable rows={value.homoeoMedicines} batches={batches} onChange={(homoeoMedicines) => onChange({ homoeoMedicines })} />}
    {features.patetntMedicinePrescription === true && <PrescriptionMedicineTable rows={medicineRows} batches={batches} onChange={onMedicineRowsChange} />}
  </CForm>
)

}

export default Prescription
