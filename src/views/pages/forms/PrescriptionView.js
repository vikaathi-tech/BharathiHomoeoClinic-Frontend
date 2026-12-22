import React from 'react'
import { prescriptionAge } from '../../../prescriptionAge.mjs'
import { prescriptionDoctor } from '../../../clinicDocuments.mjs'
import { ClinicDocumentHeader, ClinicDocumentFooter } from '../../../components/ClinicDocumentHeader'
import CIcon from '@coreui/icons-react'
import { cilPencil } from '@coreui/icons'
import { printClinicPdf } from '../../../printClinicPdf'
import { buildPrescriptionPdf } from '../../../prescriptionPdf.mjs'
import {
  CButton, CModal, CModalBody, CModalFooter, CModalHeader, CModalTitle,
  CTable, CTableBody, CTableDataCell, CTableHead, CTableHeaderCell, CTableRow,
} from '@coreui/react'

import { prescriptionColumns, prescriptionMedicineDetails, prescriptionMedicines, medicineName } from '../../../prescriptionFormatting.mjs'
export { medicineName, dosage, timings } from '../../../prescriptionFormatting.mjs'



export const printPrescription = prescription => printClinicPdf(buildPrescriptionPdf(prescription))

export const downloadPrescription = (prescription) => {
  const pdf = buildPrescriptionPdf(prescription)
  const blob = new Blob([pdf], { type: 'application/pdf' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `Prescription-${String(prescription?.patientName || 'Patient').replace(/[^a-z0-9]+/gi, '-')}-${String(prescription?.date || '').slice(0, 10)}.pdf`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(link.href)
}

const PrescriptionView = ({ visible, onClose, prescription, onEdit, selectedIndexes, onSelectionChange, onMoveToBilling, isMoving }) => {
  const age = prescriptionAge(prescription)
  const doctor = prescriptionDoctor(prescription)
  return (
    <CModal visible={visible} onClose={onClose} size="lg" backdrop="static">
      <CModalHeader><CModalTitle>Prescription</CModalTitle></CModalHeader>
      <CModalBody>
        <div className="prescription-email-layout" style={{ background: '#fff', color: '#263352', fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '14.67px', padding: '8px 20px', maxWidth: 794, margin: 'auto' }}>
          <style>{`
            .prescription-email-layout .prescription-reference-table { table-layout: fixed; min-width: 44rem; font-size: inherit; color: inherit; border-color: #bac9db; }
            .prescription-email-layout .prescription-reference-table th { background: #e0e8f2; color: #163c6d; padding: 10px 4px; white-space: nowrap; overflow-wrap: normal; }
            .prescription-email-layout .prescription-reference-table td { padding: 12px 8px; vertical-align: top; color: #263352; white-space: normal; overflow-wrap: anywhere; }
            .prescription-email-layout .prescription-reference-table td, .prescription-email-layout .prescription-reference-table th { border: 1px solid #bac9db; }
            .prescription-email-layout .prescription-reference-table .prescription-select,
            .prescription-email-layout .prescription-reference-table .prescription-action { width: 3.25rem; }
            .prescription-email-layout .prescription-reference-table .prescription-number { width: 3rem; }
            .prescription-email-layout .prescription-reference-table .prescription-medicine { width: 25%; }
            .prescription-email-layout .prescription-reference-table .prescription-quantity,
            .prescription-email-layout .prescription-reference-table .prescription-duration { width: 4.75rem; }
          `}</style>
          <ClinicDocumentHeader prescription />
          <div style={{ padding: '12px 29px 20px', borderBottom: '1px solid #bac9db', marginBottom: 18 }}>
            {[
              ['Patient', prescription?.patientName || '-'],
              ['Age', age === '' ? 'Not recorded' : age + ' years'],
              ['Date', prescription?.date ? new Date(prescription.date).toLocaleDateString('en-GB') : ''],
              ['Op Number', prescription?.patientId != null ? String(prescription.patientId).padStart(5, '0') : '-'],
            ].map(([label, value]) => <div key={label} style={{ display: 'grid', gridTemplateColumns: '93px 20px minmax(0, 1fr)', marginBottom: 8 }}><strong>{label}</strong><span>:</span><span style={{ fontWeight: label === 'Patient' ? 700 : 400 }}>{value}</span></div>)}
          </div>
          <div style={{ fontSize: 27, fontWeight: 700, margin: '0 29px 20px' }}>Rx</div>
          <CTable bordered align="middle" responsive className="prescription-reference-table">
            <CTableHead>
              <CTableRow>
                {onSelectionChange && <CTableHeaderCell className="prescription-select">Select</CTableHeaderCell>}
                {prescriptionColumns.map((label, index) => (
                  <CTableHeaderCell key={label} className={['prescription-number', 'prescription-medicine', 'prescription-quantity', undefined, undefined, 'prescription-duration'][index]}>{label}</CTableHeaderCell>
                ))}
                {onEdit && <CTableHeaderCell className="prescription-action">Action</CTableHeaderCell>}
              </CTableRow>
            </CTableHead>
            <CTableBody>
              {prescriptionMedicines(prescription).length ? prescriptionMedicines(prescription).map((medicine, index) => {
                const [name, type, quantity, dose, mode, duration] = prescriptionMedicineDetails(medicine)
                return (
                  <CTableRow key={medicine.pharmacySupplyId || index}>
                    {onSelectionChange && <CTableDataCell><input type="checkbox" aria-label={'Select ' + medicineName(medicine)} checked={selectedIndexes.includes(index)} disabled={isMoving} onChange={(event) => onSelectionChange(index, event.target.checked, medicine)} /></CTableDataCell>}
                    <CTableDataCell>{index + 1}</CTableDataCell>
                    <CTableDataCell>
                      <strong>{name}</strong>
                      {type && <div>{type}</div>}
                    </CTableDataCell>
                    <CTableDataCell>{quantity}</CTableDataCell>
                    <CTableDataCell>{dose}</CTableDataCell>
                    <CTableDataCell>{mode}</CTableDataCell>
                    <CTableDataCell>{duration}</CTableDataCell>
                    {onEdit && <CTableDataCell>{medicine.pharmacySupplyId && <CButton color="primary" variant="ghost" size="sm" title="Edit medicine" onClick={() => onEdit(medicine)}><CIcon icon={cilPencil} /></CButton>}</CTableDataCell>}
                  </CTableRow>
                )
              }) : <CTableRow><CTableDataCell colSpan={6 + (onEdit ? 1 : 0) + (onSelectionChange ? 1 : 0)}>{'No medicine details available.'}</CTableDataCell></CTableRow>}
            </CTableBody>
          </CTable>
          {prescription?.description && <div style={{ marginTop: 24 }}><strong>Advice / Notes:</strong><p style={{ whiteSpace: 'pre-wrap' }}>{prescription.description}</p></div>}
          <div style={{ margin: '74px 0 28px auto', width: 'max-content', maxWidth: '100%', borderTop: '1px solid #526173', paddingTop: 16, textAlign: 'left', lineHeight: '21.33px' }}>
            <strong>{doctor.name}{doctor.qualification && ','}</strong>{doctor.qualification && ` ${doctor.qualification}`}
            {doctor.registration && <><br />{doctor.registration}</>}
          </div>
          <ClinicDocumentFooter prescription />
        </div>
      </CModalBody>
      <CModalFooter>
        {onMoveToBilling && <CButton color="success" disabled={isMoving} onClick={onMoveToBilling}>{isMoving ? 'Moving...' : 'Move selected to Billing'}</CButton>}<CButton color="secondary" disabled={isMoving} onClick={onClose}>Close</CButton>
        <CButton color="primary" onClick={() => printPrescription(prescription)}>Print</CButton>
        <CButton color="dark" onClick={() => downloadPrescription(prescription)}>Download</CButton>
      </CModalFooter>
    </CModal>
  )
}

export default PrescriptionView
