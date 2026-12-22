import { TextEncoder } from 'util'
import { buildBillPdf } from './billPdf.mjs'

const bill = { billingId: 23, patientId: 1, patientName: 'Sample Patient', billingDate: '2026-10-24T14:21:16+05:30', paymentStatus: 'Paid', totalFee: 200, amountReceived: 200, pendingAmount: 0, consultationFees: 200 }
beforeAll(() => { global.TextEncoder = TextEncoder })
const contents = (data) => Buffer.from(buildBillPdf(data)).toString()

test('bill has separate table columns, aligned totals and its original financial values', () => {
  const pdf = contents(bill)
  for (const label of ['(#23)', 'Sample Patient', '(Op Number)', '(00001)', '(Description)', '(Quantity)', '(Unit price)', '(Amount)', 'Consultation fees', 'Total fee', 'Amount received', 'Balance returned', 'Pending amount']) expect(pdf).toContain(label)
  expect(pdf.match(/\(200\.00\)/g)).toHaveLength(4) // Unit price, line amount, total and received.
  expect(pdf).toContain('(0.00)')
  expect(pdf).toContain('/Count 1 ')
})

test('long bills keep all items and put totals only once on the final page', () => {
  const items = Array.from({ length: 65 }, (_, i) => ({ itemName: `Procedure ${i + 1} with a description that wraps across multiple lines`, quantity: 2, unitPrice: 123.45 }))
  items[3].itemName = 'LongIdentifier'.repeat(200)
  const pdf = contents({ ...bill, items, paymentStatus: 'PaidPartially', totalFee: 16048.5, amountReceived: 10000, pendingAmount: 6048.5 })
  expect(Number(pdf.split('/Count ')[1].split(' ')[0])).toBeGreaterThan(1)
  expect(pdf).toContain('Procedure 65')
  expect(pdf.match(/\(Total fee\)/g)).toHaveLength(1)
  expect(pdf).toContain('(16048.50)')
  expect(pdf).toContain('(6048.50)')
})

test('later payments retain their original invoice reference and payment snapshot', () => {
  const pdf = contents({ ...bill, billingId: 25, previousBillingId: 24, originalBillingId: 23, originalBillingDate: bill.billingDate, totalFee: 120, amountReceived: 100, pendingAmount: 20, paymentStatus: 'PaidPartially', carriedForwardToBillingId: 26 })
  expect(pdf).toContain('(Balance carried to)')
  expect(pdf).toContain('(Bill #26)')
  expect(pdf).toContain('(Original bill)')
  expect(pdf).toContain('Outstanding balance - Bill #23')
  expect(pdf).toContain('(Original bill date)')
  expect(pdf).toContain('(120.00)')
  expect(pdf).toContain('(100.00)')
  expect(pdf).toContain('(20.00)')
})
