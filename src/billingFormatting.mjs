// Billing inventory identifies the supply; consultation rows identify the medicine.
export const billMedicineName = (medicine, bill) => {
  const rows = (bill?.homoeoMedicines || []).filter(row => {
    const type = String(row.type || '').trim().toLowerCase()
    const stockType = String(medicine.type || '').trim().toLowerCase()
    const name = String(medicine.medicineName || '').trim().toLowerCase()
    return String(row.medicineName || '').trim().toLowerCase() === name ||
      (type === stockType && (type !== 'pills' || String(row.typeName || '').trim().toLowerCase() === name))
  })
  if (rows.length) return [...new Set(rows.map(row => [row.medicineName, row.typeName].filter(Boolean).join(' - ')))].join(', ')
  return [medicine.medicineName, medicine.typeName].filter(Boolean).join(' - ')
}

export const billColumns = ['#', 'Description', 'Quantity', 'Unit price', 'Amount']
export const billMoney = value => Number(value || 0).toFixed(2)
const billDate = value => value ? new Date(value).toLocaleString('en-GB', { timeZone: 'Asia/Kolkata' }) : '—'
/** @returns {Array<[string, string | undefined]>} */
export const billMetadata = bill => [
  ['Patient', bill.patientName],
  ['Op Number', bill.patientId != null ? String(bill.patientId).padStart(5, '0') : '—'],
  ...(bill.doctorName ? [['Doctor', bill.doctorName]] : []),
  ['Bill No.', '#' + bill.billingId],
  ['Date / IST', billDate(bill.billingDate)],
  ['Payment status', ({ Paid: 'Paid', PaidPartially: 'Partially paid', Pending: 'Not generated', Unpaid: 'Unpaid' })[bill.paymentStatus] || bill.paymentStatus],
  ...(bill.previousBillingId ? [['Original bill', '#' + bill.originalBillingId], ['Original bill date', billDate(bill.originalBillingDate)]] : []),
]
export const billDocumentItems = bill => {
  if (bill.previousBillingId) return [{ itemName: 'Outstanding balance - Bill #' + bill.originalBillingId, quantity: 1, unitPrice: bill.totalFee }]
  if (!bill.items) return [
    { itemName: 'Consultation fees', quantity: 1, unitPrice: bill.consultationFees },
    ...(bill.procedures || []).map(row => ({ ...row, itemName: row.procedureName })),
    ...(bill.medicines || []).map(row => ({ ...row, itemName: billMedicineName(row, bill) })),
  ]
  return bill.items.map(item => {
    const medicine = item.itemType === 'medicine' && bill.medicines?.find(row => row.medicineId === item.itemId)
    return medicine ? { ...item, itemName: billMedicineName(medicine, bill) } : item
  })
}
/** @returns {Array<[string, string]>} */
export const billSummary = bill => [
  ['Total fee', billMoney(bill.totalFee)],
  ['Amount received', billMoney(bill.amountReceived)],
  ['Balance returned', billMoney(bill.balaceProvided ?? bill.balanceProvided)],
  ['Pending amount', billMoney(bill.pendingAmount)],
  ...(bill.carriedForwardToBillingId ? [['Balance carried to', 'Bill #' + bill.carriedForwardToBillingId]] : []),
]
