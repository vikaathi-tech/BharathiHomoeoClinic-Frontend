export const prescriptionMedicines = (prescription) => [
  ...(prescription?.medicines || []),
  ...(prescription?.homoeoMedicines || []).map((row) => ({ ...row, isHomoeo: true })),
]
export const medicineName = (medicine) => [medicine.medicineName, medicine.potency, medicine.isHomoeo && medicine.typeName].filter(Boolean).join(' - ')
export const prescriptionQuantity = (medicine) =>
  [medicine.quantity, medicine.quantityDose]
    .map((value) => String(value ?? '').trim())
    .filter(Boolean)
    .join(' ')
export const dosage = (medicine) => medicine.isHomoeo ? medicine.dosage || 'As directed' : `${medicine.morning ? 1 : 0} - ${medicine.noon ? 1 : 0} - ${medicine.evening ? 1 : 0} - ${medicine.night ? 1 : 0}`
export const timings = (medicine) => {
  if (medicine.isHomoeo) return [
    medicine.quantity && `Quantity: ${medicine.quantity}`,
    medicine.modeOfIntake,
    medicine.duration && `Duration: ${medicine.duration}`,
  ].filter(Boolean).join('; ')
  const selected = [medicine.morning && 'Morning', medicine.noon && 'Noon', medicine.evening && 'Evening', medicine.night && 'Night'].filter(Boolean)
  return `${selected.length ? selected.join(', ') : 'As directed'}${medicine.beforeFood ? ' · Before food' : ' · After food'}`
}

export const prescriptionColumns = ['Sl No', 'Medicine & Potency', 'Quantity', 'Dose', 'Mode of intake', 'Duration']
export const prescriptionMedicineDetails = medicine => [
  [medicine.medicineName, medicine.potency].filter(Boolean).join(' '),
  medicine.isHomoeo ? medicine.typeName : '',
  prescriptionQuantity(medicine) || 'Not recorded',
  dosage(medicine),
  (medicine.isHomoeo ? medicine.modeOfIntake : timings(medicine)) || '',
  medicine.duration || '—',
]
