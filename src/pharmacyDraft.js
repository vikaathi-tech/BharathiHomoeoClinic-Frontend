import { createMedicineRow } from './views/pages/forms/PrescriptionMedicineTable'

const keyFor = (patientId) => `pharmacySupplyDraft:${patientId}`

export const loadPharmacyDraft = (patientId) => {
  try {
    const rows = JSON.parse(localStorage.getItem(keyFor(patientId)))
    return Array.isArray(rows) && rows.length ? rows : [createMedicineRow()]
  } catch {
    return [createMedicineRow()]
  }
}

export const savePharmacyDraft = (patientId, rows) => localStorage.setItem(keyFor(patientId), JSON.stringify(rows))
export const clearPharmacyDraft = (patientId) => localStorage.removeItem(keyFor(patientId))
export const medicineListDefaults = (draft, supplies = []) => {
  if (draft?.some((row) => Number(row.medicineId) > 0)) return draft.map((row) => ({ ...row }))
  const latest = [...supplies].filter((row) => Number(row.medicineId) > 0)
    .sort((left, right) => String(right.date || '').localeCompare(String(left.date || '')) || Number(right.pharmacySupplyId || 0) - Number(left.pharmacySupplyId || 0))[0]
  if (!latest) return [createMedicineRow()]
  return supplies.filter((row) => Number(row.medicineId) > 0 && row.date === latest.date && row.doctorId === latest.doctorId)
    .map((row) => ({
      medicineId: String(row.medicineId),
      morning: Boolean(row.morning), noon: Boolean(row.noon),
      evening: Boolean(row.evening), night: Boolean(row.night), beforeFood: Boolean(row.beforeFood),
    }))
}
