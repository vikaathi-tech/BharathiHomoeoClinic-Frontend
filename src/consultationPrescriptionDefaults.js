// Restore a saved current prescription; otherwise copy only prior medicine rows.
export const consultationPrescriptionDefaults = (details, date, freshConsultation = false) => {
  if (freshConsultation) return { prescription: { prescriptionDate: date, homoeoMedicines: [] }, followUp: { followUpDate: null } }
  const current = details?.prescription
  if (current?.prescriptionDate === date) {
    return { prescription: { ...current }, followUp: { ...(details.followUp || {}) } }
  }
  const previous = [current, ...(details?.prescriptionFollowUpHistory || [])]
    .filter((prescription) => prescription?.homoeoMedicines?.some((row) => row.medicineName?.trim()))
    .sort((left, right) => String(right.prescriptionDate || '').localeCompare(String(left.prescriptionDate || '')))[0]
  return {
    prescription: {
      prescriptionDate: date,
      homoeoMedicines: (previous?.homoeoMedicines || []).filter((row) => row.medicineName?.trim()).map((row) => ({ ...row })),
    },
    followUp: { followUpDate: null },
  }
}
