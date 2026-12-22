import { TextEncoder } from 'util'
import { buildPrescriptionPdf } from './prescriptionPdf.mjs'
beforeAll(() => { global.TextEncoder = TextEncoder })
const contents = prescription => Buffer.from(buildPrescriptionPdf(prescription)).toString()
test('prescription matches the viewed medicine, quantity, dose, and intake columns', () => {
  const pdf = contents({ patientName: 'Sample Patient', homoeoMedicines: [{ medicineName: 'Phosphorus', potency: '30', quantity: '6', dosage: 'Twice daily', modeOfIntake: 'Before food' }] })
  expect(pdf).toMatch(/F2 11 Tf [^\n]+\(Sample Patient\)/)
  expect(pdf).toMatch(/F2 11 Tf 80 [^\n]+\(Phosphorus 30\)/)
  expect(pdf).toMatch(/F1 11 Tf 213 [^\n]+\(6\)/)
  expect(pdf).toMatch(/F1 11 Tf 280 [^\n]+\(Twice daily\)/)
  expect(pdf).toMatch(/F1 11 Tf 364 [^\n]+\(Before food\)/)
  for (const label of ['Medicine & Potency', 'Quantity', 'Dose', 'Mode of intake']) expect(pdf).toContain('(' + label + ')')
})
test('long prescriptions paginate without losing medicine quantities or the final medicine', () => {
  const pdf = contents({ patientName: 'Sample Patient', homoeoMedicines: Array.from({ length: 45 }, (_, i) => ({ medicineName: 'Remedy ' + (i + 1) + ' with a long name to wrap', quantity: i + 1, dosage: 'Twice daily', duration: '10 days' })) })
  expect(Number(pdf.split('/Count ')[1].split(' ')[0])).toBeGreaterThan(1)
  expect(pdf).toMatch(/F1 11 Tf 213 [^\n]+\(45\)/)
  expect(pdf).toContain('Remedy 45')
})

test('doctor credentials share a baseline with registration underneath', () => {
  const pdf = contents({ patientName: 'Patient', doctorName: 'Doctor One', doctorQualification: 'M.D.', doctorRegistration: 'TEST-27' })
  const name = pdf.match(/F2 11 Tf [\d.]+ ([\d.]+) Td \(Dr\.Doctor One,\)/)
  const details = pdf.match(/F1 11 Tf [\d.]+ ([\d.]+) Td \( M\.D\.\)/)
  expect(name).not.toBeNull()
  expect(details).not.toBeNull()
  expect(name[1]).toBe(details[1])
  const registration = pdf.match(/F1 11 Tf [\d.]+ ([\d.]+) Td \(Reg No : TEST-27\)/)
  expect(registration).not.toBeNull()
  expect(Number(name[1]) - Number(registration[1])).toBe(16)
})

test('empty mode of intake does not append As directed to a recorded dosage', () => {
  const pdf = contents({ patientName: 'Patient', homoeoMedicines: [{ medicineName: 'Arnica', dosage: 'Twice daily', modeOfIntake: '', quantity: 2 }] })
  expect(pdf).toContain('(Twice daily)')
  expect(pdf).not.toContain('As directed')
})
