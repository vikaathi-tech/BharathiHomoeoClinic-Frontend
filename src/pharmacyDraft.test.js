import { medicineListDefaults } from './pharmacyDraft'

const blank = { medicineId: '', morning: false, noon: false, evening: false, night: false, beforeFood: false }
const supply = { pharmacySupplyId: 9, medicineId: 7, date: '2026-10-01T10:00:00', doctorId: 3, morning: true, night: true, beforeFood: true }

test('medicine list defaults to all medicines and timings from the latest visit', () => {
  const supplies = [
    { ...supply, date: '2026-09-01T10:00:00', medicineId: 2 },
    supply,
    { ...supply, medicineId: 8, noon: true },
    { ...supply, doctorId: 4, pharmacySupplyId: 1, medicineId: 3 },
  ]
  const rows = medicineListDefaults([blank], supplies)
  expect(rows).toHaveLength(2)
  expect(rows[0]).toEqual({ medicineId: '7', morning: true, noon: false, evening: false, night: true, beforeFood: true })
  expect(rows[1].medicineId).toBe('8')
  expect(rows[1].noon).toBe(true)
  expect(rows[0].pharmacySupplyId).toBeUndefined()
})

test('a fresh medicine list stays empty without previous supplies', () => {
  expect(medicineListDefaults([blank], [])).toEqual([blank])
})

test('current draft takes precedence over previous medicines and is copied', () => {
  const draft = [{ ...blank, medicineId: '15', evening: true }]
  const rows = medicineListDefaults(draft, [supply])
  expect(rows).toEqual(draft)
  rows[0].medicineId = '16'
  expect(draft[0].medicineId).toBe('15')
})
