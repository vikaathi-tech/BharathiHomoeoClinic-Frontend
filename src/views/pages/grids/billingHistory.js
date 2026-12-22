export const outstandingAmount = (bill) => Math.max(0, Number(bill?.outstandingAmount ?? bill?.pendingAmount ?? 0))

export const groupPatientBills = (billings) => {
  const superseded = new Set(billings.map((bill) => bill.previousBillingId).filter((id) => id != null).map(String))
  const groups = new Map()
  const sorted = [...billings].sort((a, b) =>
    (new Date(b.billingDate).getTime() - new Date(a.billingDate).getTime()) || Number(b.billingId) - Number(a.billingId))
  sorted.forEach((bill) => {
    const patientId = bill.patientId == null ? 'bill-' + bill.billingId : String(bill.patientId)
    const record = { ...bill, outstandingAmount: superseded.has(String(bill.billingId)) ? 0 : outstandingAmount(bill) }
    if (!groups.has(patientId)) groups.set(patientId, { patientId, latest: record, history: [], pendingAmount: 0 })
    const group = groups.get(patientId)
    group.history.push(record)
    group.pendingAmount = Math.round((group.pendingAmount + record.outstandingAmount) * 100) / 100
  })
  return [...groups.values()]
}
