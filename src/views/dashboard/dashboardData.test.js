import { appointmentStatus, getPeriod, localDateKey, trend } from './dashboardData'

test('last month and its comparison use the same number of calendar days across leap day', () => {
  const period = getPeriod('previousMonth', '2024-03-12', [])
  expect(period).toEqual({
    startKey: '2024-02-01', endKey: '2024-02-29', days: 29,
    previousStart: '2024-01-03', previousEnd: '2024-01-31',
  })
})

test('invalid, reversed and future custom ranges are rejected', () => {
  expect(getPeriod('custom', '2026-12-01', ['', '2026-12-01'])).toBeNull()
  expect(getPeriod('custom', '2026-12-01', ['2026-11-30', '2026-11-01'])).toBeNull()
  expect(getPeriod('custom', '2026-12-01', ['2026-11-30', '2026-12-02'])).toBeNull()
})

test('monthly buckets retain empty months and their underlying records', () => {
  const period = getPeriod('custom', '2026-12-01', ['2026-09-29', '2026-11-19'])
  const bill = { date: '2026-11-19', amount: 250 }
  expect(trend([bill], period, (item) => item.amount)).toEqual([
    { label: '2026-09', records: [], value: 0 },
    { label: '2026-10', records: [], value: 0 },
    { label: '2026-11', records: [bill], value: 250 },
  ])
})

test('date-only records keep their calendar date and cancelled appointments stay cancelled when closed', () => {
  expect(localDateKey('2026-12-01')).toBe('2026-12-01')
  expect(appointmentStatus({ bookingStatus: 'cancelled', isClosed: true })).toBe('Cancelled')
})
