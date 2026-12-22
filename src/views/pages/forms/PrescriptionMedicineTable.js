import React from 'react'
import { CButton, CFormCheck, CFormSelect, CSpinner, CTable, CTableBody, CTableDataCell, CTableHead, CTableHeaderCell, CTableRow } from '@coreui/react'
import { useFetchData } from '../../../Api'
import MedicineBatchAlerts from './MedicineBatchAlerts'

export const createMedicineRow = () => ({ medicineId: '', morning: false, noon: false, evening: false, night: false, beforeFood: false })

const PrescriptionMedicineTable = ({ rows: suppliedRows, batches, onChange = () => {} }) => {
  const rows = suppliedRows?.length ? suppliedRows : [createMedicineRow()]
  const { datalist: medicines, isLoading, fetchError } = useFetchData('Medicine', 'GetAll')
  const updateRow = (index, change) => onChange(rows.map((row, rowIndex) => rowIndex === index ? { ...row, ...change } : row))
  const canAddRow = Boolean(rows[rows.length - 1]?.medicineId)

  return (
    <section className="mb-3" aria-label="Medicines">

      {isLoading ? <CSpinner size="sm" /> : fetchError ? <div className="text-danger">{fetchError}</div> : (
        <div className="table-responsive">
          <CTable bordered align="middle" className="mb-0 prescription-medicine-table consultation-grid">
            <CTableHead>
              <CTableRow>
                <CTableHeaderCell className="prescription-row-control" />
                <CTableHeaderCell>Medicine</CTableHeaderCell>
                <CTableHeaderCell className="text-center">Morning</CTableHeaderCell>
                <CTableHeaderCell className="text-center">Noon</CTableHeaderCell>
                <CTableHeaderCell className="text-center">Evening</CTableHeaderCell>
                <CTableHeaderCell className="text-center">Night</CTableHeaderCell>
                <CTableHeaderCell className="text-center">Before Food</CTableHeaderCell>
              </CTableRow>
            </CTableHead>
            <CTableBody>
              {rows.map((row, index) => (
                <CTableRow key={index} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); onChange([...rows, createMedicineRow()]) } }}>
                  <CTableDataCell className="prescription-row-control"><CButton type="button" size="sm" className="row-remove-button" color="danger" variant="outline" aria-label={index === 0 ? 'Clear first medicine row' : `Remove medicine row ${index + 1}`} onClick={() => onChange(index === 0 ? rows.map((item, i) => i === 0 ? createMedicineRow() : item) : rows.filter((_, i) => i !== index))}>−</CButton></CTableDataCell>
                  <CTableDataCell style={{ minWidth: '16rem' }}>
                    <CFormSelect size="sm" aria-label={`Medicine row ${index + 1}`} value={row.medicineId} onChange={(event) => updateRow(index, { medicineId: event.target.value })}>
                      <option value="">Select Medicine</option>
                      {medicines.filter((medicine) => !medicine.isPlacebo).map((medicine) => <option key={medicine.medicineId} value={medicine.medicineId}>{[medicine.medicineName, medicine.potency].filter(Boolean).join(' - ')}</option>)}
                    </CFormSelect>
                  </CTableDataCell>
                  {['morning', 'noon', 'evening', 'night', 'beforeFood'].map((field) => (
                    <CTableDataCell className="text-center" key={field}>
                      <CFormCheck aria-label={`${field} for row ${index + 1}`} checked={Boolean(row[field])} onChange={(event) => updateRow(index, { [field]: event.target.checked })} />
                    </CTableDataCell>
                  ))}
                </CTableRow>
              ))}
            </CTableBody>
          </CTable>
          <CButton
            type="button"
            size="sm"
            color="primary"
            className="mt-2 px-3"
            title="Add medicine row"
            aria-label="Add medicine row"
            disabled={!canAddRow}
            onClick={() => onChange([...rows, createMedicineRow()])}
          >
            +
          </CButton>
        </div>
      )}
      <MedicineBatchAlerts rows={rows} catalog={medicines} batches={batches} />
    </section>
  )
}

export default PrescriptionMedicineTable
