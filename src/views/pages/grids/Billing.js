import useQueueGridRefresh from '../../../components/useQueueGridRefresh'
import React, { useMemo, useRef, useState } from 'react'
import {
  CButton,
  CFormInput,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CTable,
  CTableBody,
  CTableDataCell,
  CTableHead,
  CTableHeaderCell,
  CTableRow,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilList, cilDescription, cilFolderOpen, cilMedicalCross } from '@coreui/icons'
import BillingShareMenu from '../../../components/BillingShareMenu'
import BillDocument from '../../../components/BillDocument'
import { groupPatientBills, outstandingAmount } from './billingHistory'
import { toast } from 'react-toastify'
import PaginatedTable, { GridLoader } from './PaginatedTable'
import { useFetchData } from '../../../Api'
import { PostData } from '../../../ApiPost'

import PrescriptionView from '../forms/PrescriptionView'
import { printClinicPdf } from '../../../printClinicPdf'
import { buildBillPdf } from '../../../billPdf.mjs'
import { buildPrescriptionPdf } from '../../../prescriptionPdf.mjs'
import { billMedicineName } from '../../../billingFormatting.mjs'


const newRow = () => ({ itemText: '', item: null, quantity: '' })
const effectiveQuantity = (value) => Math.max(1, Number.parseInt(value, 10) || 1)
const initialRows = () => [newRow()]
const money = (value) => Number(value || 0).toFixed(2)
const pdfBase64 = (bytes) => {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768))
  return btoa(binary)
}

const Billing = () => {
  const { datalist: billings, isLoading, fetchError, fetchItems } = useFetchData('Billing', 'GetAll')
  useQueueGridRefresh('billing', fetchItems)
  const { datalist: consultationFees } = useFetchData('ConsultationFee', 'GetAll')
  const { datalist: procedures } = useFetchData('Procedure', 'GetAll')
  const [historyPatientId, setHistoryPatientId] = useState(null)
  const [pendingPayment, setPendingPayment] = useState(false)
  const [paymentPatientId, setPaymentPatientId] = useState(null)
  const patientGroups = useMemo(() => groupPatientBills(billings), [billings])
  const historyPatient = patientGroups.find((group) => group.patientId === historyPatientId)
  const paymentPatient = patientGroups.find((group) => group.patientId === paymentPatientId)
  const [selectedBilling, setSelectedBilling] = useState(null)
  const [viewBilling, setViewBilling] = useState(null)
  const [viewPrescription, setViewPrescription] = useState(null)
  const [shareBilling, setShareBilling] = useState(null)
  const [rows, setRows] = useState(initialRows)
  const [amountReceived, setAmountReceived] = useState('')
  const [isPaying, setIsPaying] = useState(false)
  const [paymentError, setPaymentError] = useState('')
  const [sendingDocuments, setSendingDocuments] = useState({})
  const documentAttempts = useRef(new Map())
  const documentSends = useRef(new Set())

  const catalog = useMemo(() => {
    const consultations = consultationFees.map((fee) => ({
      key: `consultation-${fee.feeId}`,
      type: 'consultation',
      id: Number(fee.feeId),
      doctorId: Number(fee.doctorId),
      label: `${fee.doctorName} - Consultation`,
      price: Number(fee.fees),
    }))
    const procedureItems = procedures.map((procedure) => ({
      key: `procedure-${procedure.procedureId}`,
      type: 'procedure',
      id: Number(procedure.procedureId),
      label: procedure.procedureName,
      price: Number(procedure.procedureFee),
    }))
    return [...consultations, ...procedureItems]
  }, [consultationFees, procedures])

  const billingCatalog = useMemo(() => {
    const prescribedMedicines = (selectedBilling?.medicines || []).map((medicine) => ({
      key: `medicine-${medicine.medicineId}`,
      type: 'medicine',
      id: Number(medicine.medicineId),
      label: billMedicineName(medicine, selectedBilling),
      price: Number(medicine.unitPrice),
      description: medicine.description,
    }))
    return [...catalog, ...prescribedMedicines.filter((medicine) => !catalog.some((item) => item.key === medicine.key))]
  }, [catalog, selectedBilling])
  const previousPendingAmount = pendingPayment ? 0 : Number(selectedBilling?.previousPendingAmount || 0)
  const currentCharges = rows.reduce((total, row) => total + (row.item ? row.item.price * effectiveQuantity(row.quantity) : 0), 0)
  const totalFee = pendingPayment ? outstandingAmount(selectedBilling) : currentCharges + previousPendingAmount
  const received = Number(amountReceived || 0)
  const invalidAmountReceived = (pendingPayment && amountReceived === '') || !Number.isFinite(received) || received < 0
    || (pendingPayment && (received <= 0 || received > 1000000000 || Math.abs(received * 100 - Math.round(received * 100)) > 0.00001))
  const invalidPrice = (row) => row.item && (row.item.price === '' || !Number.isFinite(Number(row.item.price)) || Number(row.item.price) < 0)
  const balanceProvided = Math.max(received - totalFee, 0)
  const pendingAmount = Math.max(totalFee - received, 0)

  const printBill = () => printClinicPdf(buildBillPdf(viewBilling))
  const downloadBill = () => {
    if (!viewBilling) return
    const url = URL.createObjectURL(new Blob([buildBillPdf(viewBilling)], { type: 'application/pdf' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'Bill-' + viewBilling.billingId + '.pdf'
    document.body.appendChild(link)
    link.click()
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const openBilling = (billing) => {
    setPendingPayment(false)
    const defaults = []
    const consultation = catalog.find((item) => item.type === 'consultation' && item.doctorId === Number(billing.doctorId))
    if (consultation) defaults.push({ itemText: consultation.label, item: consultation, quantity: 1 })
    ;(billing.medicines || []).forEach((medicine) => {
      const item = {
        key: `medicine-${medicine.medicineId}`,
        type: 'medicine', id: Number(medicine.medicineId),
        label: billMedicineName(medicine, billing),
        price: Number(medicine.unitPrice), description: medicine.description,
      }
      const quantity = effectiveQuantity(medicine.quantity)
      defaults.push({ itemText: item.label, item, quantity })
    })
    if (!defaults.length) defaults.push(newRow())
    setSelectedBilling(billing)
    setRows(defaults)
    setAmountReceived('')
    setPaymentError(billing.medicineError || '')
  }

  const openPendingPayment = (billing) => {
    if (billing.paymentStatus === 'Pending') { openBilling(billing); setPaymentPatientId(null); return }
    setPendingPayment(true)
    setSelectedBilling(billing)
    setAmountReceived('')
    setPaymentError('')
    setPaymentPatientId(null)
  }

  const choosePendingPayment = (group) => {
    const pending = group.history.filter((billing) => outstandingAmount(billing) > 0)
    if (pending.length === 1) openPendingPayment(pending[0])
    else setPaymentPatientId(group.patientId)
  }

  const closeBilling = () => {
    if (!isPaying) setSelectedBilling(null)
  }

  const updateItem = (rowIndex, itemText) => {
    const catalogItem = billingCatalog.find((candidate) => candidate.label === itemText)
    setRows((current) => current.map((row, index) => {
      if (index !== rowIndex) return row
      const item = catalogItem
        ? { ...catalogItem }
        : itemText.trim()
          ? { type: 'custom', id: 0, label: itemText.trim(), price: row.item?.price ?? '' }
          : null
      return { ...row, itemText, item, quantity: item ? effectiveQuantity(row.quantity) : '' }
    }))
  }

  const updateQuantity = (rowIndex, value) => {
    const quantity = value === '' ? '' : effectiveQuantity(value)
    setRows((current) => current.map((row, index) => index === rowIndex ? { ...row, quantity } : row))
  }

  const updatePrice = (rowIndex, value) => {
    setRows((current) => current.map((row, index) => index === rowIndex && row.item
      ? { ...row, item: { ...row.item, price: value } }
      : row))
  }

  const addRowFromLastItem = (event, rowIndex) => {
    if (event.key !== 'Enter' || rowIndex !== rows.length - 1 || !rows[rowIndex].item) return
    event.preventDefault()
    setRows((current) => [...current, newRow()])
  }

  const pay = async () => {
    if (isPaying || !selectedBilling) return
    if (selectedBilling.medicineError) { setPaymentError(selectedBilling.medicineError); return }
    const selectedRows = rows.filter((row) => row.item)
    if (!pendingPayment && !selectedRows.length) {
      setPaymentError('Select or enter at least one billing item.')
      return
    }
    if (!pendingPayment && selectedRows.some(invalidPrice)) {
      setPaymentError('Enter a valid non-negative price for every billing item.')
      return
    }
    if (invalidAmountReceived) {
      setPaymentError(pendingPayment ? 'Enter a positive amount with at most two decimal places (maximum 1,000,000,000).' : 'Enter a valid amount received.')
      return
    }

    setIsPaying(true)
    setPaymentError('')
    try {
      await PostData('Billing', `${pendingPayment ? 'PayPending' : 'Pay'}/${selectedBilling.billingId}`, pendingPayment ? { amountReceived: received } : {
        amountReceived: received,
        expectedPreviousPendingAmount: previousPendingAmount,
        items: selectedRows.map((row) => ({
          itemType: row.item.type,
          itemId: row.item.id,
          ...(row.item.type === 'custom' ? { itemName: row.item.label } : {}),
          quantity: effectiveQuantity(row.quantity),
          unitPrice: Number(row.item.price),
        })),
      })
      window.dispatchEvent(new Event('billing-payment-completed'))
      toast.success(pendingPayment ? 'Payment recorded successfully.' : 'Bill generated successfully.')
      setSelectedBilling(null)
      await fetchItems()
    } catch (error) {
      setPaymentError(error.message || 'Unable to record payment.')
      await fetchItems()
    } finally {
      setIsPaying(false)
    }
  }

  const columns = [
    { key: 'billingId', label: 'Bill No', _props: { scope: 'col' } },
    { key: 'patientName', label: 'Patient Name', _props: { scope: 'col' } },
    { key: 'billingDate', label: 'Billing Date', _props: { scope: 'col' } },
    { key: 'totalFee', label: 'Total Fee', _props: { scope: 'col' } },
    { key: 'pendingAmount', label: 'Pending Amount', _props: { scope: 'col' } },
    { key: 'paymentStatus', label: 'Payment Status', _props: { scope: 'col' } },
    { key: 'billStatus', label: 'Bill Status', _props: { scope: 'col' } },
    { key: 'actions', label: 'Actions', _props: { scope: 'col' } },
  ]
  const billingRow = (billing) => ({
    billingId: billing.billingId,
    patientName: billing.patientName,
    billingDate: new Date(billing.billingDate).toLocaleString(),
    totalFee: money(billing.totalFee),
    amountReceived: money(billing.amountReceived),
    balanceProvided: money(billing.balaceProvided ?? billing.balanceProvided),
    pendingAmount: money(outstandingAmount(billing)),
    originalBill: billing.previousBillingId ? '#' + billing.originalBillingId : '—',
    _sortValues: { billingDate: new Date(billing.billingDate).getTime(), totalFee: Number(billing.totalFee), pendingAmount: outstandingAmount(billing) },
    paymentStatus: billing.paymentStatus,
    billStatus: billing.carriedForwardToBillingId ? `Balance carried to #${billing.carriedForwardToBillingId}` : billing.paymentStatus === 'Pending' ? 'Not Generated' : 'Generated',
  })
  const prescriptionFor = (billing) => ({ patientName: billing.patientName, patientId: billing.patientId, patientDob: billing.patientDob, patientAge: billing.patientAge, doctorName: billing.doctorName || consultationFees.find((fee) => Number(fee.doctorId) === Number(billing.doctorId))?.doctorName, date: billing.originalBillingDate || billing.billingDate,
    doctorQualification: billing.doctorQualification, doctorRegistration: billing.doctorRegistration,
    homoeoMedicines: (billing.homoeoMedicines || []), description: billing.prescriptionDescription,
    medicines: (billing.homoeoMedicines || []).length ? [] : (billing.medicines || []).map((medicine) => ({ ...medicine, isHomoeo: true, dosage: medicine.description })) })
  const sendDocuments = async (billing, channel, document = "both") => {
    const key = `${billing.billingId}-${channel}-${document}`
    if (documentSends.current.has(key)) return
    documentSends.current.add(key)
    setSendingDocuments((current) => ({ ...current, [key]: true }))
    try {
      if (!documentAttempts.current.has(key)) documentAttempts.current.set(key, {
        requestId: crypto.randomUUID(), prescriptionPdf: document === "bill" ? null : pdfBase64(buildPrescriptionPdf(prescriptionFor(billing))), billPdf: document === "prescription" ? null : pdfBase64(buildBillPdf(billing)),
      })
      const result = await PostData('Billing', `SendDocuments/${billing.billingId}/${channel}`, documentAttempts.current.get(key))
      documentAttempts.current.delete(key)
      toast.success(result.message)
    } catch (error) { toast.error(error.message || 'Unable to send the prescription and bill.') }
    finally { documentSends.current.delete(key); setSendingDocuments((current) => ({ ...current, [key]: false })) }
  }
  const billActions = (billing) => <div className="d-flex align-items-center grid-actions-nowrap billing-history-actions">
    <CButton className="billing-view-prescription" color="success" variant="ghost" size="sm" title="View prescription" aria-label={'View prescription for bill ' + billing.billingId}
      onClick={() => setViewPrescription(prescriptionFor(billing))}><CIcon icon={cilMedicalCross} /></CButton>
    <CButton className="grid-action-blue" color="primary" variant="ghost" size="sm"
      title="View bill" aria-label={'View bill ' + billing.billingId} onClick={() => setViewBilling(billing)}>
      <CIcon icon={cilDescription} />
    </CButton>
    <CButton color="primary" variant="ghost" size="sm" title="Open document folder" aria-label={'Open document folder for bill ' + billing.billingId} onClick={() => setShareBilling(billing)}><CIcon icon={cilFolderOpen} /></CButton>
  </div>
  const items = patientGroups.map((group) => ({
    ...billingRow(group.latest),
    patientId: group.patientId,
    pendingAmount: money(group.pendingAmount),
    _sortValues: { ...billingRow(group.latest)._sortValues, pendingAmount: Number(group.pendingAmount) },
    actions: <div className="d-flex align-items-center gap-2">
      <CButton className="grid-action-blue" color="primary" variant="ghost" size="sm"
        aria-expanded={historyPatientId === group.patientId} aria-controls="billing-history" title="Billing history" aria-label={'Billing history for ' + group.latest.patientName}
        onClick={() => setHistoryPatientId((current) => current === group.patientId ? null : group.patientId)}><CIcon icon={cilList} /></CButton>
      {group.latest.paymentStatus === 'Pending' && <CButton color="success" size="sm" onClick={() => openBilling(group.latest)}>Generate Bill</CButton>}
      {group.pendingAmount > 0 && <CButton className="billing-pay-action" color="primary" variant="ghost" size="sm"
        title="Pay pending amount" aria-label={'Pay pending amount for ' + group.latest.patientName}
        onClick={() => choosePendingPayment(group)}>Pay</CButton>}
    </div>,
  }))
  const historyColumns = [
    ...columns.slice(0, 4),
    { key: 'originalBill', label: 'Original Bill' },
    { key: 'amountReceived', label: 'Amount Received' },
    { key: 'balanceProvided', label: 'Balance Provided' },
    ...columns.slice(4),
  ]

  if (isLoading) return <GridLoader />
  if (fetchError) return <div className="text-danger">{fetchError}</div>

  return (
    <>
      {shareBilling && <BillingShareMenu key={shareBilling.billingId} billing={shareBilling} prescription={prescriptionFor(shareBilling)} onClose={() => setShareBilling(null)} onEmail={document => sendDocuments(shareBilling, 'email', document)} sending={Object.entries(sendingDocuments).some(([key, value]) => key.startsWith(shareBilling.billingId + '-email-') && value)} />}
      <PrescriptionView visible={Boolean(viewPrescription)} onClose={() => setViewPrescription(null)} prescription={viewPrescription} />
      <PaginatedTable gridTitle="Billing" columns={columns} items={items} rowKey="patientId"
        renderExpandedRow={(item) => historyPatient && item.patientId === historyPatientId ? (
          <div id="billing-history" className="p-2" aria-label="Patient billing history">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <h5 className="mb-0">{historyPatient.latest.patientName} — Billing history</h5>
              <CButton color="secondary" variant="ghost" onClick={() => setHistoryPatientId(null)}>Close history</CButton>
            </div>
            <PaginatedTable key={historyPatientId} gridTitle="Billing History" className="data-grid billing-history-grid" columns={historyColumns}
              items={historyPatient.history.map((billing) => ({ ...billingRow(billing), actions: billActions(billing) }))} />
          </div>
        ) : null} />
      <CModal visible={Boolean(paymentPatient)} onClose={() => setPaymentPatientId(null)} size="lg" backdrop="static">
        <CModalHeader><CModalTitle>Pending bills — {paymentPatient?.latest.patientName}</CModalTitle></CModalHeader>
        <CModalBody>
          <p>Select the bill to pay.</p>
          <CTable><CTableHead><CTableRow><CTableHeaderCell>Original bill</CTableHeaderCell><CTableHeaderCell>Bill date</CTableHeaderCell><CTableHeaderCell>Pending amount</CTableHeaderCell><CTableHeaderCell>Action</CTableHeaderCell></CTableRow></CTableHead>
            <CTableBody>{paymentPatient?.history.filter((billing) => outstandingAmount(billing) > 0).map((billing) => <CTableRow key={billing.billingId}>
              <CTableDataCell>#{billing.originalBillingId ?? billing.billingId}</CTableDataCell>
              <CTableDataCell>{new Date(billing.originalBillingDate ?? billing.billingDate).toLocaleString()}</CTableDataCell>
              <CTableDataCell>{money(outstandingAmount(billing))}</CTableDataCell>
              <CTableDataCell><CButton color="primary" size="sm" onClick={() => openPendingPayment(billing)}>Pay</CButton></CTableDataCell>
            </CTableRow>)}</CTableBody>
          </CTable>
        </CModalBody>
      </CModal>

      <CModal visible={Boolean(viewBilling)} onClose={() => setViewBilling(null)} size="lg" backdrop="static">
        <div className="billing-print-area traditional-document">
          <CModalHeader className="billing-view-header">
            <CModalTitle>Bill #{viewBilling?.billingId}</CModalTitle>
          </CModalHeader>
          <CModalBody>
            <BillDocument bill={viewBilling} />
          </CModalBody>
          <CModalFooter className="billing-print-controls">
            <CButton color="secondary" onClick={() => setViewBilling(null)}>Close</CButton>
            <CButton color="primary" onClick={printBill}>Print</CButton>
            <CButton color="dark" onClick={downloadBill}>Download</CButton>
          </CModalFooter>
        </div>
      </CModal>

      <CModal visible={Boolean(selectedBilling)} onClose={closeBilling} size="xl" backdrop="static">
        <CModalHeader>
          <CModalTitle>
            {pendingPayment ? 'Pay pending amount' : 'Billing'} - {selectedBilling?.patientName} (OP #{selectedBilling?.patientId != null ? String(selectedBilling.patientId).padStart(5, '0') : '-'}) (Bill #{selectedBilling?.originalBillingId ?? selectedBilling?.billingId})
          </CModalTitle>
        </CModalHeader>
        <CModalBody>
          <div className="billing-view-details mb-4">
            <div><span>Original bill number</span><strong>#{selectedBilling?.originalBillingId ?? selectedBilling?.billingId}</strong></div>
            <div><span>Actual bill date</span><strong>{selectedBilling && new Date(selectedBilling.originalBillingDate ?? selectedBilling.billingDate).toLocaleString()}</strong></div>
          </div>
          {pendingPayment ? <div className="table-responsive">
            <CTable bordered align="middle" className="billing-entry-table">
              <CTableHead><CTableRow>
                <CTableHeaderCell>Item</CTableHeaderCell>
                <CTableHeaderCell className="text-end">Amount</CTableHeaderCell>
              </CTableRow></CTableHead>
              <CTableBody><CTableRow>
                <CTableDataCell>Pending amount</CTableDataCell>
                <CTableDataCell className="text-end">{money(totalFee)}</CTableDataCell>
              </CTableRow></CTableBody>
            </CTable>
          </div> : <>
          <datalist id="billing-item-options">
            {billingCatalog.map((item) => <option key={item.key} value={item.label} />)}
          </datalist>
          <div className="table-responsive">
            <CTable bordered align="middle" className="billing-entry-table">
              <CTableHead>
                <CTableRow>
                  <CTableHeaderCell>Sl.No</CTableHeaderCell>
                  <CTableHeaderCell>Item</CTableHeaderCell>
                  <CTableHeaderCell>Price</CTableHeaderCell>
                  <CTableHeaderCell>Quantity</CTableHeaderCell>
                  <CTableHeaderCell>Total</CTableHeaderCell><CTableHeaderCell className="billing-row-control" />
                </CTableRow>
              </CTableHead>
              <CTableBody>
                {rows.map((row, index) => (
                  <CTableRow key={index}>
                    <CTableDataCell>{index + 1}</CTableDataCell>
                    <CTableDataCell>
                      <CFormInput
                        list="billing-item-options"
                        readOnly={row.item?.type === 'medicine'}
                        value={row.itemText}
                        placeholder="Select a procedure or enter an item"
                        aria-label={`Item ${index + 1}`}
                        aria-invalid={Boolean(paymentError && index === 0 && !rows.some((entry) => entry.item))}
                        onChange={(event) => updateItem(index, event.target.value)}
                        onKeyDown={(event) => addRowFromLastItem(event, index)}
                      />
                    </CTableDataCell>
                    <CTableDataCell>
                      <CFormInput
                        type="number"
                        min="0"
                        step="0.01"
                        readOnly={row.item?.type === 'medicine'}
                        value={row.item ? row.item.price : '0.00'}
                        disabled={!row.item || isPaying}
                        aria-label={`Price ${index + 1}`}
                        aria-invalid={Boolean(paymentError && invalidPrice(row))}
                        onChange={(event) => updatePrice(index, event.target.value)}
                        onKeyDown={(event) => addRowFromLastItem(event, index)}
                      />
                    </CTableDataCell>
                    <CTableDataCell>
                      <CFormInput
                        type="number"
                        min="1"
                        step="1"
                        readOnly={row.item?.type === 'medicine'}
                        value={row.item ? effectiveQuantity(row.quantity) : row.quantity}
                        aria-label={`Quantity ${index + 1}`}
                        onChange={(event) => updateQuantity(index, event.target.value)}
                        onKeyDown={(event) => addRowFromLastItem(event, index)}
                      />
                    </CTableDataCell>
                    <CTableDataCell>{row.item ? money(row.item.price * effectiveQuantity(row.quantity)) : '0.00'}</CTableDataCell>
<CTableDataCell className="billing-row-control"><CButton className="row-remove-button" size="sm" color="danger" variant="outline" disabled={isPaying} aria-label={index === 0 ? 'Clear first billing row' : 'Remove billing row ' + (index + 1)} onClick={() => setRows((current) => index === 0 ? current.map((entry, i) => i === 0 ? newRow() : entry) : current.filter((_, i) => i !== index))}>−</CButton></CTableDataCell>
                  </CTableRow>
                ))}
              </CTableBody>
            </CTable>
          </div>

          <CButton color="primary" variant="outline" className="mb-3" disabled={isPaying} aria-label="Add billing row" onClick={() => setRows((current) => [...current, newRow()])}>+</CButton>
          </>}
          <div className="billing-payment-summary ms-auto">
            {!pendingPayment && previousPendingAmount > 0 && <>
              <div className="billing-summary-row"><span>Current visit charges</span><strong>{money(currentCharges)}</strong></div>
              <div className="billing-summary-row"><span>Previous pending balance</span><strong>{money(previousPendingAmount)}</strong></div>
            </>}
            <div className="billing-summary-total"><span>{pendingPayment ? 'Pending amount to pay' : 'Total'}</span><strong>{money(totalFee)}</strong></div>
            <CFormInput
              className="mb-3"
              type="number"
              min="0"
              step="0.01"
              floatingLabel="Amount Received"
              placeholder="Amount Received"
              aria-invalid={Boolean(paymentError && invalidAmountReceived)}
              disabled={isPaying}
              value={amountReceived}
              onChange={(event) => setAmountReceived(event.target.value)}
            />
            <CFormInput
              className="mb-2"
              type="number"
              floatingLabel="Balance to Return"
              placeholder="Balance to Return"
              value={money(balanceProvided)}
              readOnly
            />
            {pendingAmount > 0 && <small className="text-warning">Remaining pending amount: {money(pendingAmount)}</small>}
          </div>
          {!pendingPayment && <small className="text-body-secondary d-block mt-2">Leave Amount Received blank to generate the bill without payment.</small>}
          {paymentError && <div className="alert alert-danger mt-3 mb-0">{paymentError}</div>}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" disabled={isPaying} onClick={closeBilling}>Cancel</CButton>
          <CButton color="success" disabled={isPaying} onClick={pay}>
            {isPaying ? 'Processing...' : pendingPayment ? 'Pay' : 'Generate Bill'}
          </CButton>
        </CModalFooter>
      </CModal>
    </>
  )
}

export default Billing
