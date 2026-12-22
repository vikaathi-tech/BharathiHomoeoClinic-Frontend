import { consultationPrescriptionDefaults } from './consultationPrescriptionDefaults'

const date = '2026-10-08'
const medicine = { medicineName: 'Ars', potency: '200', type: 'Pills', quantity: '1', dosage: 'Twice daily', modeOfIntake: 'Oral', duration: '3 days' }

test('returning patient defaults to latest prescribed medicines with a new date and blank follow-up', () => {
  const details = { prescription: { prescriptionDate: '2026-10-01', homoeoMedicines: [medicine], description: 'Old instructions' }, followUp: { description: 'Old follow-up', followUpDate: '2026-10-05' } }
  const result = consultationPrescriptionDefaults(details, date)
  expect(result).toEqual({ prescription: { prescriptionDate: date, homoeoMedicines: [medicine] }, followUp: { followUpDate: null } })
  result.prescription.homoeoMedicines[0].quantity = '2'
  expect(medicine.quantity).toBe('1')
})

test('patient without previously prescribed medicines starts empty', () => {
  for (const details of [null, {}, { prescription: { prescriptionDate: '2026-10-01', homoeoMedicines: [] } }]) {
    expect(consultationPrescriptionDefaults(details, date).prescription).toEqual({ prescriptionDate: date, homoeoMedicines: [] })
  }
})

test('latest nonempty medicine prescription is selected from history', () => {
  const details = { prescriptionFollowUpHistory: [
    { prescriptionDate: '2026-09-01', homoeoMedicines: [{ ...medicine, quantity: '5' }] },
    { prescriptionDate: '2026-10-02', homoeoMedicines: [] },
    { prescriptionDate: '2026-10-01', homoeoMedicines: [medicine] },
  ] }
  expect(consultationPrescriptionDefaults(details, date).prescription.homoeoMedicines).toEqual([medicine])
})

test('saved current prescription including deliberately empty medicines takes precedence', () => {
  const details = { prescription: { prescriptionDate: date, homoeoMedicines: [], description: 'Current instructions' }, followUp: { description: 'Current follow-up', followUpDate: '2026-10-15' }, prescriptionFollowUpHistory: [{ prescriptionDate: '2026-10-01', homoeoMedicines: [medicine] }] }
  expect(consultationPrescriptionDefaults(details, date)).toEqual({ prescription: details.prescription, followUp: details.followUp })
})

test('Start Consultation always starts empty even with a saved prescription from today', () => {
  const details = { prescription: { prescriptionDate: date, homoeoMedicines: [medicine], description: 'Previous instructions' }, followUp: { description: 'Previous follow-up' } }
  expect(consultationPrescriptionDefaults(details, date, true)).toEqual({ prescription: { prescriptionDate: date, homoeoMedicines: [] }, followUp: { followUpDate: null } })
})
