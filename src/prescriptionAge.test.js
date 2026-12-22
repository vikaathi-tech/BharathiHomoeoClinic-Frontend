import { TextEncoder } from 'util'
import { prescriptionAge } from './prescriptionAge.mjs'
import { buildPrescriptionPdf } from './prescriptionPdf.mjs'
beforeAll(() => { global.TextEncoder = TextEncoder })
test('birth date calculates the age at the prescription date, including birthday boundaries', () => {
  expect(prescriptionAge({ patientDob: '1985-10-28', date: '2026-10-27', patientAge: 99 })).toBe(40)
  expect(prescriptionAge({ patientDob: '1985-10-28', date: '2026-10-28' })).toBe(41)
})
test('saved age is used when birth date is unavailable, including age zero', () => {
  expect(prescriptionAge({ patientDob: null, patientAge: 35 })).toBe(35)
  expect(prescriptionAge({ patientDob: null, patientAge: 0 })).toBe(0)
  expect(prescriptionAge({ patientDob: 'invalid', patientAge: '42' })).toBe(42)
  expect(prescriptionAge({ patientDob: null, patientAge: null })).toBe('')
})
test('PDF prints the supplied age and subtle WhatsApp contact label', () => {
  const pdf = Buffer.from(buildPrescriptionPdf({ patientName: 'Test', patientAge: 35, date: '2026-10-27' })).toString()
  expect(pdf).toContain('(35 years)')
  expect(pdf).toContain('Phone / WhatsApp: +91 90258 54711')
  const infant = Buffer.from(buildPrescriptionPdf({ patientName: 'Infant', patientAge: 0, date: '2026-10-27' })).toString()
  expect(infant).toContain('(0 years)')
})
