export const localDateKey = (value = new Date()) => {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  if (!value) return ''
  const date = new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-')
}

export const money = (value) => Number(value || 0).toLocaleString('en-IN', {
  style: 'currency', currency: 'INR',
})

export const appointmentStatus = (item) => {
  if (item.bookingStatus === 'cancelled') return 'Cancelled'
  if (item.bookingStatus === 'declined') return 'Rejected'
  if (item.isClosed) return 'Closed'
  if (item.isTokenActive) return 'In queue'
  if (item.bookingStatus === 'pending') return 'Pending approval'
  if (item.bookingStatus === 'approved') return 'Approved'
  return 'Booked'
}

export const received = (bill) => Number(bill.amountReceived || 0)
export const outstanding = (bill) => Number(bill.outstandingAmount ?? bill.pendingAmount ?? 0)

export const ranges = [
  ['today', 'Today'], ['yesterday', 'Yesterday'], ['7', 'Last 7 days'],
  ['30', 'Last 30 days'], ['month', 'This month'], ['previousMonth', 'Last month'],
  ['sixMonths', 'Last 6 months'], ['year', 'This year'], ['custom', 'Custom date range'],
]

const day = 86400000
const utc = (key) => Date.parse(key + 'T00:00:00Z')
const keyFromTime = (time) => new Date(time).toISOString().slice(0, 10)
const monthStart = (date, difference) => keyFromTime(Date.UTC(
  date.getUTCFullYear(), date.getUTCMonth() + difference, 1,
))

export const getPeriod = (range, today, custom) => {
  const end = utc(today)
  const date = new Date(end)
  let startKey = today
  let endKey = today
  switch (range) {
    case 'yesterday': startKey = endKey = keyFromTime(end - day); break
    case '7':
    case '30': startKey = keyFromTime(end - (Number(range) - 1) * day); break
    case 'month': startKey = monthStart(date, 0); break
    case 'previousMonth':
      startKey = monthStart(date, -1)
      endKey = keyFromTime(utc(monthStart(date, 0)) - day)
      break
    case 'sixMonths': startKey = monthStart(date, -5); break
    case 'year': startKey = keyFromTime(Date.UTC(date.getUTCFullYear(), 0, 1)); break
    case 'custom': [startKey, endKey] = custom; break
    default: break
  }
  const startTime = utc(startKey)
  const endTime = utc(endKey)
  if (!Number.isFinite(startTime) || !Number.isFinite(endTime) || endTime < startTime || endKey > today) return null
  const days = (endTime - startTime) / day + 1
  return {
    startKey, endKey, days,
    previousStart: keyFromTime(startTime - days * day),
    previousEnd: keyFromTime(startTime - day),
  }
}

export const inRange = (key, start, end) => Boolean(key && key >= start && key <= end)

export const trend = (records, period, value) => {
  const monthly = period.days > 42
  const weekly = !monthly && period.days > 14
  const bucket = (key) => monthly ? key.slice(0, 7) : weekly
    ? keyFromTime(utc(period.startKey) + Math.floor((utc(key) - utc(period.startKey)) / (7 * day)) * 7 * day)
    : key
  const groups = new Map()
  if (monthly) {
    const start = new Date(utc(period.startKey))
    for (let month = 0; monthStart(start, month) <= period.endKey; month++) {
      groups.set(monthStart(start, month).slice(0, 7), [])
    }
  } else {
    for (let index = 0; index < period.days; index += weekly ? 7 : 1) {
      groups.set(keyFromTime(utc(period.startKey) + index * day), [])
    }
  }
  records.forEach((record) => groups.get(bucket(record.date)).push(record))
  return Array.from(groups, ([label, items]) => ({
    label, records: items, value: items.reduce((sum, item) => sum + value(item), 0),
  }))
}
