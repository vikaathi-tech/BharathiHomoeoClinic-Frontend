const STORAGE_KEY = 'vitalsQueue'

const todayKey = () => new Date().toLocaleDateString('en-CA')

export const getVitalsQueue = () => {
  try {
    const queue = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
    return Array.isArray(queue) ? queue.filter((item) => item.visitDate === todayKey()) : []
  } catch {
    return []
  }
}

export const addPatientToVitalsQueue = (patient) => {
  const queue = getVitalsQueue()
  const existing = queue.find((item) => item.patientId === patient.patientId)
  if (existing) return { entry: existing, added: false }

  const tokenNumber = queue.reduce((maximum, item) => Math.max(maximum, item.tokenNumber), 0) + 1
  const entry = {
    tokenNumber,
    patientId: patient.patientId,
    firstName: patient.firstName,
    lastName: patient.lastName,
    primaryContactNo: patient.primaryContactNo,
    queuedAt: new Date().toISOString(),
    visitDate: todayKey(),
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify([...queue, entry]))
  window.dispatchEvent(new Event('vitalsQueueChanged'))
  return { entry, added: true }
}

export const markVitalsComplete = (patientId, vitalsId) => {
  const queue = getVitalsQueue().map((item) => item.patientId === patientId
    ? { ...item, isDone: true, vitalsId }
    : item)
  localStorage.setItem(STORAGE_KEY, JSON.stringify(queue))
  window.dispatchEvent(new Event('vitalsQueueChanged'))
}
