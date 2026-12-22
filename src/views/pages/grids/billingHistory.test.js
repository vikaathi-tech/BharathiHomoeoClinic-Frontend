import { groupPatientBills } from './billingHistory'
const bill = (billingId, patientId, billingDate, pendingAmount, extra = {}) => ({ billingId, patientId, billingDate, pendingAmount, patientName: 'Same Name', paymentStatus: pendingAmount ? 'PaidPartially' : 'Paid', ...extra })
test('one row per patient, newest bill status and all outstanding balances', () => {
  const groups = groupPatientBills([bill(1, 1, '2026-09-01', 50), bill(2, 1, '2026-09-10', 0), bill(3, 2, '2026-09-11', 25)])
  expect(groups).toHaveLength(2)
  const patient = groups.find((g) => g.patientId === '1')
  expect(patient.latest.billingId).toBe(2)
  expect(patient.latest.paymentStatus).toBe('Paid')
  expect(patient.pendingAmount).toBe(50)
  expect(patient.history.map((b) => b.billingId)).toEqual([2, 1])
})
test('payment chains retain history but count only the newest balance', () => {
  const groups = groupPatientBills([bill(1, 1, '2026-09-01', 100), bill(2, 1, '2026-09-02', 60, { previousBillingId: 1 }), bill(3, 1, '2026-09-03', 20, { previousBillingId: 2 }), bill(4, 1, '2026-09-04', 5)])
  expect(groups[0].pendingAmount).toBe(25)
  expect(groups[0].history).toHaveLength(4)
  expect(groups[0].history.find((b) => b.billingId === 1).pendingAmount).toBe(100)
})
test('settled chains no longer offer payment and ties use descending bill number', () => {
  const groups = groupPatientBills([bill(1, 1, '2026-09-01', 100), bill(2, 1, '2026-09-01', 0, { previousBillingId: 1 })])
  expect(groups[0].latest.billingId).toBe(2)
  expect(groups[0].pendingAmount).toBe(0)
})
test('API outstanding balance takes precedence over historical pending amount', () => {
  expect(groupPatientBills([bill(1, 1, '2026-09-01', 100, { outstandingAmount: 0 })])[0].pendingAmount).toBe(0)
})
