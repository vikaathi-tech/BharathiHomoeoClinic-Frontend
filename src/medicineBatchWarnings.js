const normalized = (value) => value?.trim().toLowerCase() || ''
const matches = (left, right) => normalized(left) === normalized(right)

export function medicineBatchWarning(row, catalog, batches) {
  if (!row || !Array.isArray(catalog) || !Array.isArray(batches)) return null
  const medicine = row.isHomoeo
    ? row.medicineName && catalog.find((item) => item.isPatent && matches(item.medicineName, row.medicineName))
    : catalog.find((item) => String(item.medicineId) === String(row.medicineId))
  const type = normalized(row.type)
  const eligible = medicine?.isPatent
    ? batches.filter((batch) => batch.isPatent && matches(batch.medicineName, medicine.medicineName) && matches(batch.type, medicine.type))
    : row.isHomoeo && row.medicineName && ['powder', 'pills', 'tablet'].includes(type)
      ? batches.filter((batch) => batch.isPlacebo && matches(batch.type, type)
        && (type !== 'pills' || (row.typeName && matches(batch.medicineName, row.typeName))))
      : []

  const firstExpiry = eligible.map((batch) => batch.expiryDate).filter(Boolean).sort()[0]
  if (eligible.length < 2 || !firstExpiry) return null
  const date = new Date(`${firstExpiry}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
  const name = medicine?.medicineName || (type === 'pills' ? row.typeName : `${row.type} stock`)
  return `${name}: ${eligible.length} batches are available. Select the batch that expires first (${date}).`
}
