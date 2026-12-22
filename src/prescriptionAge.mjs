const calendarDate = value => {
  const match = String(value ?? '').match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (!match) return null
  const [, year, month, day] = match.map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day ? { year, month, day } : null
}

export const prescriptionAge = prescription => {
  const birth = calendarDate(prescription?.patientDob)
  const at = calendarDate(prescription?.date || new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date()))
  if (birth && at) {
    const age = at.year - birth.year - (at.month < birth.month || (at.month === birth.month && at.day < birth.day) ? 1 : 0)
    if (age >= 0 && age <= 130) return age
  }
  const saved = prescription?.patientAge
  if (saved !== null && saved !== undefined && String(saved).trim() !== '') {
    const age = Number(saved)
    if (Number.isInteger(age) && age >= 0 && age <= 130) return age
  }
  return ''
}
