import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import Billing from './Billing'
import * as prescriptionPdf from '../../../prescriptionPdf.mjs'
import { useFetchData } from '../../../Api'
import { PostData } from '../../../ApiPost'
import { authenticatedRequest } from '../../../authenticatedRequest'
import { shareWhatsAppDocuments } from '../../../whatsappDocuments.mjs'
jest.mock('../../../Api', () => ({ useFetchData: jest.fn() }))
jest.mock('../../../ApiPost', () => ({ PostData: jest.fn() }))
jest.mock('../../../authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))
jest.mock('../../../whatsappDocuments.mjs', () => ({ shareWhatsAppDocuments: jest.fn() }))
jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn() } }))
let host, root
const refresh = jest.fn()
const records = [
  { billingId: 10, patientId: 1, patientName: 'Patient One', billingDate: '2026-09-01T10:00:00', pendingAmount: 100, totalFee: 150, paymentStatus: 'PaidPartially', originalBillingId: 10, originalBillingDate: '2026-09-01T10:00:00' },
  { billingId: 11, patientId: 1, patientName: 'Patient One', billingDate: '2026-09-12T10:00:00', pendingAmount: 0, totalFee: 200, paymentStatus: 'Paid' },
]

test('document folder holds separate email and WhatsApp actions and sends only the selected document', async () => {
  global.TextEncoder = require('util').TextEncoder
  Object.defineProperty(global, 'crypto', { configurable: true, value: { randomUUID: () => '66ffde72-3770-46f4-8cca-0d58524601b3' } })
  const online = { ...records[1], billingId: 51, patientDob: null, patientAge: 35, isOnlineConsultation: true, doctorName: 'Test doctor', homoeoMedicines: [{ medicineName: 'Test remedy', dosage: 'As directed', quantity: '4' }] }
  useFetchData.mockImplementation(controller => ({ datalist: controller === 'Billing' ? [records[0], online] : [], isLoading: false, fetchItems: refresh }))
  await act(async () => root.render(<Billing />))
  expect(host.querySelector('[aria-label="Email prescription 51"]')).toBeNull()
  await click(host.querySelector('[aria-label="Billing history for Patient One"]'))
  expect(host.querySelector('[aria-label="Email prescription 10"]')).toBeNull()
  await click(host.querySelector('[aria-label="Open document folder for bill 51"]'))
  await click(document.querySelector('[aria-label="Email prescription 51"]'))
  const [controller, action, payload] = PostData.mock.calls.at(-1)
  expect([controller, action]).toEqual(['Billing', 'SendDocuments/51/email'])
  expect(atob(payload.prescriptionPdf)).toContain('%PDF-')
  expect(atob(payload.prescriptionPdf)).toContain('Test remedy')
  expect(atob(payload.prescriptionPdf)).toMatch(/F1 11 Tf 213 [^\n]+\(4\)/)
  expect(atob(payload.prescriptionPdf)).toContain('(35 years)')
  expect(payload.billPdf).toBeNull()
  await click(document.querySelector('[aria-label="Email bill 51"]'))
  const billPayload = PostData.mock.calls.at(-1)[2]
  expect(billPayload.prescriptionPdf).toBeNull()
  expect(atob(billPayload.billPdf)).toContain('(#51)')
  expect(payload).not.toHaveProperty('recipient')
  await click(document.querySelector('[aria-label="WhatsApp bill 51"]'))
  expect(shareWhatsAppDocuments).toHaveBeenCalledWith(expect.objectContaining({ files: [expect.objectContaining({ name: 'Bill-51.pdf' })] }))
  await click(document.querySelector('[aria-label="WhatsApp prescription 51"]'))
  expect(shareWhatsAppDocuments).toHaveBeenLastCalledWith(expect.objectContaining({ files: [expect.objectContaining({ name: 'Prescription-51.pdf' })] }))
  expect(PostData.mock.calls.some(call => call[1].endsWith('/whatsapp'))).toBe(false)
})

test('document delivery requires a generated bill and retries retain the request and both PDFs', async () => {
  global.TextEncoder = require('util').TextEncoder
  const online = { ...records[1], billingId: 52, isOnlineConsultation: true }
  const pending = { ...records[0], billingId: 53, isOnlineConsultation: true, paymentStatus: 'Pending' }
  useFetchData.mockImplementation(controller => ({ datalist: controller === 'Billing' ? [online, pending] : [], isLoading: false, fetchItems: refresh }))
  await act(async () => root.render(<Billing />))
  await click(host.querySelector('[aria-label="Billing history for Patient One"]'))
  await click(host.querySelector('[aria-label="Open document folder for bill 53"]'))
  expect(document.querySelector('[aria-label="Email prescription 53"]').disabled).toBe(true)
  await click(document.querySelector('.modal .btn-close'))
  await click(host.querySelector('[aria-label="Open document folder for bill 52"]'))
  PostData.mockRejectedValueOnce(new Error('Temporary delivery failure'))
  await click(document.querySelector('[aria-label="Email prescription and bill 52"]'))
  const first = PostData.mock.calls.at(-1)[2]
  await click(document.querySelector('[aria-label="Email prescription and bill 52"]'))
  expect(PostData.mock.calls.at(-1)[2]).toEqual(first)
})
const click = async (node) => { expect(node).not.toBeNull(); await act(async () => { node.click() }) }
beforeEach(async () => {
  global.TextEncoder = require('util').TextEncoder
  URL.createObjectURL = jest.fn(() => 'blob:document-preview')
  URL.revokeObjectURL = jest.fn()
  global.IS_REACT_ACT_ENVIRONMENT = true
  authenticatedRequest.mockResolvedValue({ ok: true, json: async () => ({ mobile: '9715914083', patientName: 'Patient One' }) })
  shareWhatsAppDocuments.mockResolvedValue('shared')
  useFetchData.mockImplementation((controller) => ({ datalist: controller === 'Billing' ? records : [], isLoading: false, fetchItems: refresh }))
  PostData.mockResolvedValue({ billingId: 12 })
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host)
  // React DOM's createRoot requires act; this is not a Testing Library render helper.
  // eslint-disable-next-line testing-library/no-unnecessary-act, testing-library/no-render-in-setup
  await act(async () => { root.render(<Billing />) })
})
afterEach(async () => { await act(async () => root.unmount()); host.remove(); jest.clearAllMocks() })
test('patient grid uses last bill while Pay finds an older pending bill, and details drill down newest first', async () => {
  expect(host.querySelector('[aria-label="Pay pending amount for Patient One"]').textContent).toBe('Pay')
  const rows = host.querySelectorAll('tbody tr'); expect(rows).toHaveLength(1)
  expect(rows[0].textContent).toContain('11')
  expect(rows[0].textContent).toContain('Paid')
  await click(host.querySelector('[aria-label="Billing history for Patient One"]'))
  const history = host.querySelector('[aria-label="Patient billing history"]'); const historyRows = history.querySelector('table').tBodies[0].rows
  expect(historyRows).toHaveLength(2)
  expect(historyRows[0].firstChild.textContent).toBe('11')
  expect(historyRows[1].firstChild.textContent).toBe('10')
  expect(history.closest('tr').previousElementSibling.firstChild.textContent).toBe('11')
  expect(history.closest('td').colSpan).toBe(8)
  await click(host.querySelector('[aria-label="Billing history for Patient One"]'))
  expect(host.querySelector('[aria-label="Patient billing history"]')).toBeNull()
})
test('pending form shows original bill and pending only; overpayment posts only received amount', async () => {
  await click(host.querySelector('[aria-label="Pay pending amount for Patient One"]'))
  const dialog = document.querySelector('.modal.show') || document.querySelector('.modal')
  expect(dialog.textContent).toContain('Bill #10')
  expect(dialog.textContent).toContain('Actual bill date')
  expect(dialog.textContent).toContain('100.00')
  const pendingTable = dialog.querySelector('.billing-entry-table')
  expect(pendingTable.textContent).toContain('Pending amount')
  expect(pendingTable.querySelector('tbody tr').lastChild.textContent).toBe('100.00')
  expect(pendingTable.querySelector('input')).toBeNull()
  const input = dialog.querySelector('input[placeholder="Amount Received"]')
  await act(async () => {
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(input, '120')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  expect(dialog.querySelector('input[placeholder="Balance to Return"]').value).toBe('20.00')
  await click([...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Pay'))
  expect(PostData).toHaveBeenCalledWith('Billing', 'PayPending/10', { amountReceived: 120 })
  expect(refresh).toHaveBeenCalled()
})

test.each([['', 1], ['100', 1], ['', 3], ['100', 3]])('prescribed type, price and quantity generate a bill with amount received %s and quantity %s', async (amount, quantity) => {
  const billing = { billingId: 15, patientId: 1, patientName: 'Patient One', billingDate: '2026-10-08T10:00:00', totalFee: 90, pendingAmount: 90, paymentStatus: 'Pending',
    medicines: [{ medicineId: 8, medicineName: 'Phosphorus', potency: '200', type: 'Powder', quantity, unitPrice: 30 }],
    homoeoMedicines: [{ medicineName: 'Phosphorus', potency: '200', type: 'Powder', quantity: String(quantity) }] }
  useFetchData.mockImplementation((controller) => ({ datalist: controller === 'Billing' ? [billing] : [], isLoading: false, fetchItems: refresh }))
  await act(async () => root.render(<Billing />))
  await click([...host.querySelectorAll('button')].find((button) => button.textContent === 'Generate Bill'))
  const dialog = document.querySelector('.modal.show') || document.querySelector('.modal')
  expect(dialog.querySelector('[aria-label="Item 1"]').value).toContain('Phosphorus')
  expect(dialog.querySelector('[aria-label="Price 1"]').value).toBe('30')
  expect(dialog.querySelector('[aria-label="Quantity 1"]').value).toBe(String(quantity))
  expect(dialog.querySelector('[aria-label="Quantity 1"]').readOnly).toBe(true)
  if (amount) await act(async () => {
    const input = dialog.querySelector('input[placeholder="Amount Received"]')
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(input, amount)
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  await click([...dialog.querySelectorAll('button')].find((button) => button.textContent === 'Generate Bill'))
  expect(PostData).toHaveBeenCalledWith('Billing', 'Pay/15', { amountReceived: Number(amount), expectedPreviousPendingAmount: 0, items: [{ itemType: 'medicine', itemId: 8, quantity, unitPrice: 30 }] })
})

test('previous balance is included in the total and cannot be edited as an item', async () => {
  const billing = { billingId: 25, patientId: 2, patientName: 'Returning Patient', billingDate: '2026-10-21T10:00:00', paymentStatus: 'Pending', previousPendingAmount: 120, medicines: [{ medicineId: 8, medicineName: 'Medicine', potency: '30', quantity: 1, unitPrice: 200 }] }
  useFetchData.mockImplementation(controller => ({ datalist: controller === 'Billing' ? [billing] : [], isLoading: false, fetchItems: refresh }))
  await act(async () => root.render(<Billing />))
  await click([...host.querySelectorAll('button')].find(button => button.textContent === 'Generate Bill'))
  const dialog = document.querySelector('.modal.show') || document.querySelector('.modal')
  expect(dialog.textContent).toContain('Previous pending balance')
  expect(dialog.querySelector('.billing-summary-total').textContent).toContain('320.00')
  expect(dialog.querySelectorAll('input[aria-label^="Item "]')).toHaveLength(1)
  await click([...dialog.querySelectorAll('button')].find(button => button.textContent === 'Generate Bill'))
  expect(PostData).toHaveBeenCalledWith('Billing', 'Pay/25', expect.objectContaining({ expectedPreviousPendingAmount: 120, amountReceived: 0, items: [{ itemType: 'medicine', itemId: 8, quantity: 1, unitPrice: 200 }] }))
})

test('an unresolved medicine blocks generation instead of becoming a custom item', async () => {
  const billing = { billingId: 16, patientId: 1, patientName: 'Patient One', billingDate: '2026-10-08T10:00:00', totalFee: 0, pendingAmount: 0, paymentStatus: 'Pending', medicines: [], medicineError: 'A unique medicine matching Phosphorus - 200 - Oil was not found.' }
  useFetchData.mockImplementation((controller) => ({ datalist: controller === 'Billing' ? [billing] : [], isLoading: false, fetchItems: refresh }))
  await act(async () => root.render(<Billing />))
  await click([...host.querySelectorAll('button')].find((button) => button.textContent === 'Generate Bill'))
  const dialog = document.querySelector('.modal.show') || document.querySelector('.modal')
  expect(dialog.textContent).toContain(billing.medicineError)
  await click([...dialog.querySelectorAll('button')].find((button) => button.textContent === 'Generate Bill'))
  expect(PostData).not.toHaveBeenCalled()
})

 test('billing rows can be added, removed, and the first row cleared', async () => {
  const billing = { billingId: 30, patientId: 2, patientName: 'Patient', billingDate: '2026-10-23', paymentStatus: 'Pending', medicines: [{ medicineId: 8, medicineName: 'Medicine', quantity: 1, unitPrice: 50 }] }
  useFetchData.mockImplementation(controller => ({ datalist: controller === 'Billing' ? [billing] : [], isLoading: false, fetchItems: refresh }))
  await act(async () => root.render(<Billing />))
  await click([...host.querySelectorAll('button')].find(button => button.textContent === 'Generate Bill'))
  const dialog = document.querySelector('.modal.show') || document.querySelector('.modal')
  await click(dialog.querySelector('[aria-label="Add billing row"]'))
  expect(dialog.querySelectorAll('input[aria-label^="Item "]')).toHaveLength(2)
  await click(dialog.querySelector('[aria-label="Remove billing row 2"]'))
  expect(dialog.querySelectorAll('input[aria-label^="Item "]')).toHaveLength(1)
  await click(dialog.querySelector('[aria-label="Clear first billing row"]'))
  expect(dialog.querySelector('[aria-label="Item 1"]').value).toBe('')
  expect(dialog.querySelector('.billing-summary-total').textContent).toContain('0.00')
})

test('history prescription uses the doctor and original consultation rows without stock duplicates', async () => {
  const billing = { billingId: 31, patientId: 2, patientName: 'Patient', doctorName: 'Doctor Example', billingDate: '2026-10-24', paymentStatus: 'Paid', totalFee: 100,
    doctorQualification: 'M.D.', doctorRegistration: 'TEST-31',
    medicines: [{ medicineId: 8, medicineName: 'Globule Big', type: 'Pills', quantity: 3, unitPrice: 10 }],
    homoeoMedicines: [{ medicineName: 'Phosphorus', potency: '200', type: 'Pills', typeName: 'Globule Big', dosage: 'Twice daily', quantity: '3' }] }
  useFetchData.mockImplementation(controller => ({ datalist: controller === 'Billing' ? [billing] : [], isLoading: false, fetchItems: refresh }))
  await act(async () => root.render(<Billing />))
  await click(host.querySelector('[aria-label="Billing history for Patient"]'))
  const button = host.querySelector('[aria-label="View prescription for bill 31"]')
  expect(button.className).toContain('success')
  await click(button)
  const dialog = document.querySelector('.modal.show') || document.querySelector('.modal')
  expect(dialog.querySelector('iframe')).toBeNull()
  expect(dialog.textContent).toContain('Op Number')
  expect(dialog.textContent).toContain('Dr.Doctor Example, M.D.')
  expect(dialog.textContent).toContain('Reg No : TEST-31')
  expect(dialog.querySelector('tbody').rows[0].cells[2].textContent).toBe('3')
  expect(dialog.querySelector('tbody').rows).toHaveLength(1)
  const pdf = Buffer.from(prescriptionPdf.buildPrescriptionPdf({ ...billing, date: billing.billingDate, medicines: [] })).toString()
  expect(pdf).toContain('Dr.Doctor Example,')
  expect(pdf).toContain('Reg No : TEST-31')
  expect(pdf).toContain('Phosphorus')
  expect(pdf).toContain('(Globule Big)')
  expect(pdf).toMatch(/F1 11 Tf 213 [^\n]+\(3\)/)
  expect(pdf).not.toContain('(Pills)')
})

test('opening billing labels a stock supply with its actual prescribed medicine and Type Name', async () => {
  const billing = { billingId: 19, patientId: 2, patientName: 'Patient', billingDate: '2026-10-24', paymentStatus: 'Pending',
    medicines: [{ medicineId: 8, medicineName: 'Globule small', type: 'Pills', quantity: 10, unitPrice: 20 }, { medicineId: 9, medicineName: 'Globule Big', type: 'Pills', quantity: 5, unitPrice: 40 }],
    homoeoMedicines: [{ medicineName: 'Phosphorus', type: 'Pills', typeName: 'Globule small' }, { medicineName: 'Arnica', type: 'Pills', typeName: 'Globule Big' }] }
  useFetchData.mockImplementation(controller => ({ datalist: controller === 'Billing' ? [billing] : [], isLoading: false, fetchItems: refresh }))
  await act(async () => root.render(<Billing />))
  await click([...host.querySelectorAll('button')].find(button => button.textContent === 'Generate Bill'))
  const dialog = document.querySelector('.modal.show') || document.querySelector('.modal')
  expect(dialog.querySelector('[aria-label="Item 1"]').value).toBe('Phosphorus - Globule small')
  expect(dialog.querySelector('[aria-label="Item 2"]').value).toBe('Arnica - Globule Big')
})
