import React from 'react'
import { CButton, CFormInput, CFormSelect, CSpinner, CTable, CTableBody, CTableDataCell, CTableHead, CTableHeaderCell, CTableRow } from '@coreui/react'
import { prescriptionQuantity } from '../../../prescriptionFormatting.mjs'
import { useFetchData } from '../../../Api'
import MedicineBatchAlerts from './MedicineBatchAlerts'

export const createHomoeoRow = () => ({ medicineName: '', potency: '', type: '', typeName: '', quantity: '', quantityDose: '', dosage: '', modeOfIntake: '', duration: '' })
export const distinctValues = (medicines, field) => [...new Set(medicines.map((item) => item[field]).filter(Boolean))].sort((a, b) => a.localeCompare(b))
export const potenciesForMedicine = (medicines, name) => distinctValues(medicines.filter((item) => item.medicineName === name), 'potency')
export const medicineTypes = ['Powder', 'Pills', 'Liquid', 'Tablet', 'Syrup', 'Ointment', 'Oil']
export const placeboNamesForType = (catalog, type) => distinctValues(catalog.filter((item) => item.isPlacebo && item.type?.trim().toLowerCase() === type?.trim().toLowerCase()), 'medicineName')
const textColumns = [['dosage', 'Dose'], ['modeOfIntake', 'Mode of intake'], ['duration', 'Duration']]

const HomoeoMedicineTable = ({ rows, batches, onChange = () => {}, readOnly = false }) => {
  const { datalist: catalog, isLoading, fetchError } = useFetchData('Medicine', 'GetAll', !readOnly)
  const medicines = catalog.filter((item) => !item.isPlacebo)
  const displayedRows = rows?.length ? rows : [createHomoeoRow()]
  const isPatent = (row) => medicines.some((item) => item.isPatent && item.medicineName === row.medicineName)
  const updateRow = (index, change) => onChange(displayedRows.map((row, i) => i === index ? { ...row, ...change } : row))
  const select = (row, index, field, label, options, disabled = false) => (
    <CFormSelect size="sm" style={field === 'potency' ? { flex: '0 0 6rem', width: '6rem' } : field === 'type' ? { flex: '0 0 6.75rem', width: '6.75rem' } : undefined} aria-label={`${label} for homoeo row ${index + 1}`} value={row[field] || ''} disabled={disabled}
      onChange={(event) => updateRow(index, field === 'medicineName' ? { medicineName: event.target.value, potency: '' } : field === 'potency' ? { potency: event.target.value } : field === 'type' ? { type: event.target.value, typeName: '' } : { [field]: event.target.value })}>
      <option value="">Select {label}</option>
      {row[field] && !options.includes(row[field]) && <option value={row[field]}>{row[field]}</option>}
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </CFormSelect>
  )
  const input = (row, index, field, label) => (
    <CFormInput
      size="sm"
      style={field === 'quantity' ? { flex: '0 0 3.5rem', width: '3.5rem' } : field === 'quantityDose' ? { minWidth: 0 } : undefined}
      type={field === 'quantity' ? 'number' : 'text'}
      min={field === 'quantity' ? 1 : undefined}
      step={field === 'quantity' ? 1 : undefined}
      placeholder={field === 'quantity' ? '1' : undefined}
      aria-label={`${label} for homoeo row ${index + 1}`}
      value={row[field] ?? ''}
      onChange={(event) => updateRow(index, { [field]: event.target.value })}
    />
  )
  return (
    <section className="mb-3" aria-label="Homoeo medicines">

      {isLoading && !readOnly ? <CSpinner size="sm" /> : fetchError ? <div className="text-danger" role="alert">{fetchError}</div> : (
        <div className="table-responsive">
          <CTable bordered align="middle" className="mb-0 consultation-grid homoeo-medicine-table">
            <CTableHead><CTableRow>{['Sl No', 'Medicine & Potency', 'Quantity', ...textColumns.map(([, label]) => label)].map((label) => <CTableHeaderCell key={label}>{label}</CTableHeaderCell>)}{!readOnly && <CTableHeaderCell className="prescription-row-control" />}</CTableRow></CTableHead>
            <CTableBody>{displayedRows.map((row, index) => (
              <CTableRow key={index} onKeyDown={(event) => { if (!readOnly && event.key === 'Enter') { event.preventDefault(); onChange([...displayedRows, createHomoeoRow()]) } }}>
                <CTableDataCell>{index + 1}</CTableDataCell>
                <CTableDataCell style={{ minWidth: '34rem' }}>
                  {readOnly ? <>
                    <span>{[row.medicineName, row.potency].filter(Boolean).join(' ')}</span>
                    {row.type && <span className="ms-2 text-body-secondary">{[row.type, row.type.trim().toLowerCase() === 'pills' && row.typeName].filter(Boolean).join(' · ')}</span>}
                  </> : <div className="d-flex flex-nowrap gap-2">
                    {select(row, index, 'medicineName', 'Medicine', distinctValues(medicines, 'medicineName'))}
                    {select(row, index, 'potency', 'Potency', potenciesForMedicine(medicines, row.medicineName), !row.medicineName || isPatent(row))}
                    {select(row, index, 'type', 'Type', medicineTypes)}
                    {row.type?.trim().toLowerCase() === 'pills' && select(row, index, 'typeName', 'Type Name', placeboNamesForType(catalog, row.type))}
                  </div>}
                </CTableDataCell>
                <CTableDataCell style={{ width: '11.25rem', minWidth: '11.25rem' }}>
                  {readOnly
                    ? prescriptionQuantity(row)
                    : <div className="d-flex gap-2">
                        {input(row, index, 'quantity', 'Quantity')}
                        {input(row, index, 'quantityDose', 'Quantity dose')}
                      </div>}
                </CTableDataCell>
                {textColumns.map(([field, label]) => <CTableDataCell key={field} style={{ minWidth: field === 'modeOfIntake' ? '15rem' : '8rem' }}>{readOnly ? row[field] : input(row, index, field, label)}</CTableDataCell>)}
                {!readOnly && <CTableDataCell className="prescription-row-control"><CButton type="button" size="sm" className="row-remove-button" color="danger" variant="outline" aria-label={index === 0 ? 'Clear first prescription row' : `Remove prescription row ${index + 1}`} onClick={() => onChange(index === 0 ? displayedRows.map((item, i) => i === 0 ? createHomoeoRow() : item) : displayedRows.filter((_, i) => i !== index))}>−</CButton></CTableDataCell>}
              </CTableRow>
            ))}</CTableBody>
          </CTable>
          {!readOnly && <CButton type="button" size="sm" color="primary" className="mt-2 px-3" title="Add homoeo medicine row" aria-label="Add homoeo medicine row" onClick={() => onChange([...displayedRows, createHomoeoRow()])}>+</CButton>}
        </div>
      )}
      {!readOnly && <MedicineBatchAlerts rows={displayedRows} catalog={catalog} batches={batches} homoeo />}
    </section>
  )
}
export default HomoeoMedicineTable
