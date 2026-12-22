beforeEach(() => { localStorage.setItem('accessToken', 'header.' + btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + 3600 })) + '.signature'); localStorage.setItem('refreshToken', 'test-refresh') })
import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import CaseDetails from './CaseDetails'
import { useFetchData } from '../../../Api'
import { PostData } from '../../../ApiPost'

jest.mock('../../../Api', () => ({ useFetchData: jest.fn() }))
jest.mock('../../../ApiPost', () => ({ PostData: jest.fn() }))
const mockNavigate = jest.fn()
let mockFreshConsultation = false
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate, useLocation: () => ({ state: { vitalsId: 41, freshConsultation: mockFreshConsultation } }), useParams: () => ({ id: '7' }) }), { virtual: true })
const row = { medicineName: 'Phosphorus', potency: '200', type: 'Powder', quantity: '10 packets', dosage: 'One packet', modeOfIntake: 'Dissolve in water', duration: '5 days' }

test('autosave shows the server problem detail and retains the recoverable draft', async () => {
  mockFreshConsultation = true
  global.IS_REACT_ACT_ENVIRONMENT = true
  const originalFetch = global.fetch
  const key = 'consultation-draft:7:41'
  localStorage.removeItem(key)
  global.fetch = jest.fn(async (url) => url.includes('SaveDetails')
    ? { ok: false, status: 500, json: async () => ({ title: 'Internal Server Error', detail: 'Draft database schema is missing.' }) }
    : { ok: true, json: async () => url.includes('CaseHistory/') ? {} : url.includes('Patient/') ? { patientId: 7 } : [] })
  useFetchData.mockImplementation((controller, action) => ({ datalist: action === 'Features' ? {} : [], isLoading: false }))
  const host = document.createElement('div'); document.body.appendChild(host)
  const root = createRoot(host)
  try {
    await act(async () => root.render(<CaseDetails />))
    await act(async () => {
      const input = host.querySelector('#prescription')
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(input, 'Draft to recover')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 550)) })
    expect(host.textContent).toContain('Draft database schema is missing.')
    expect(JSON.parse(localStorage.getItem(key)).prescription.description).toBe('Draft to recover')
  } finally {
    await act(async () => root.unmount())
    host.remove(); localStorage.removeItem(key); global.fetch = originalFetch; mockFreshConsultation = false
  }
})

test('open case edit mode provides editable fields and an Update action tied to its visit', async () => {
  mockFreshConsultation = false
  global.IS_REACT_ACT_ENVIRONMENT = true
  const originalFetch = global.fetch
  localStorage.removeItem('consultation-draft:7:41')
  global.fetch = jest.fn(async (url) => ({ ok: true, json: async () => url.includes('CaseHistory/') ? { caseHistoryHistory: [{ pastHistory: 'Existing history' }] } : url.includes('Patient/') ? { patientId: 7 } : [] }))
  useFetchData.mockImplementation((controller, action) => ({ datalist: action === 'Features' ? {} : [], isLoading: false }))
  const host = document.createElement('div'); document.body.appendChild(host)
  const root = createRoot(host)
  try {
    await act(async () => root.render(<CaseDetails editMode />))
    const input = host.querySelector('#past-history')
    expect(input.value).toBe('Existing history')
    expect(input.disabled).toBe(false)
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(input, 'Updated open history')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === 'Update Case Details').click())
    const update = global.fetch.mock.calls.filter(([url, options]) => url.includes('SaveDetails') && !JSON.parse(options.body).isDraft).at(-1)
    expect(JSON.parse(update[1].body)).toEqual(expect.objectContaining({ editMode: true, vitalsId: 41, caseHistory: expect.objectContaining({ pastHistory: 'Updated open history' }) }))
    expect(host.textContent).toContain('Case details saved successfully.')
  } finally {
    await act(async () => root.unmount())
    host.remove()
    localStorage.removeItem('consultation-draft:7:41')
    global.fetch = originalFetch
  }
})

test('each saved case history opens the editor for its own visit', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  const originalFetch = global.fetch
  const histories = [
    { caseId: 52, visitDate: '2026-11-16', pastHistory: 'Recent visit' },
    { caseId: 38, visitDate: '2026-10-16', pastHistory: 'Earlier visit' },
  ]
  global.fetch = jest.fn(async (url) => ({ ok: true, json: async () => {
    if (url.includes('/history/38')) return histories[1]
    if (url.includes('CaseHistory/')) return { caseHistoryHistory: histories }
    return url.includes('Patient/') ? { patientId: 7 } : []
  } }))
  useFetchData.mockImplementation((controller, action) => ({ datalist: action === 'Features' ? {} : [], isLoading: false }))
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  try {
    await act(async () => root.render(<CaseDetails readOnly />))
    await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent === 'Case History').click())
    expect(host.querySelectorAll('[aria-label^="Edit case history for"]')).toHaveLength(2)
    await act(async () => host.querySelector('[aria-label="Edit case history for 2026-10-16"]').click())
    expect(global.fetch.mock.calls.some(([url]) => url.includes('CaseHistory/patients/7/history/38'))).toBe(true)
    const input = document.querySelector('.modal input[type="file"]')
    for (const name of ['first.pdf', 'second.pdf']) {
      const file = new File(['report'], name, { type: 'application/pdf' })
      Object.defineProperty(input, 'files', { configurable: true, value: [file] })
      await act(async () => input.dispatchEvent(new Event('change', { bubbles: true })))
    }
    const uploads = global.fetch.mock.calls.filter(([url]) => url.includes('CaseHistory/UploadInvestigationAttachment'))
    expect(uploads.map(([, options]) => [options.body.get('caseId'), options.body.get('file').name]))
      .toEqual([['38', 'first.pdf'], ['38', 'second.pdf']])
    await act(async () => [...document.querySelectorAll('.modal button')].find((button) => button.textContent === 'Cancel').click())
    await act(async () => [...host.querySelectorAll('[role="tab"]')].find((tab) => tab.textContent === 'Investigation').click())
    expect([...host.querySelectorAll('button')].some((button) => button.textContent === 'Browse & Attach')).toBe(true)
  } finally {
    await act(async () => root.unmount())
    host.remove()
    global.fetch = originalFetch
  }
})

test('leaving a consultation flushes its draft and reopening restores it even for a fresh consultation', async () => {
  mockFreshConsultation = true
  global.IS_REACT_ACT_ENVIRONMENT = true
  const originalFetch = global.fetch
  const key = 'consultation-draft:7:41'
  localStorage.removeItem(key)
  let serverDraft = null
  global.fetch = jest.fn(async (url, options) => {
    if (url.includes('SaveDetails')) {
      serverDraft = JSON.parse(options.body)
      return { ok: true, json: async () => ({}) }
    }
    return { ok: true, json: async () => url.includes('CaseHistory/') ? { draft: serverDraft } : url.includes('Patient/') ? { patientId: 7 } : [] }
  })
  useFetchData.mockImplementation((controller, action) => ({ datalist: action === 'Features' ? { homoeoMedicine: true } : [], isLoading: false }))
  const host = document.createElement('div'); document.body.appendChild(host)
  let root = createRoot(host)
  try {
    await act(async () => root.render(<CaseDetails />))
    const input = host.querySelector('#past-history')
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(input, 'Unfinished consultation')
      input.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(JSON.parse(localStorage.getItem(key)).caseHistory.pastHistory).toBe('Unfinished consultation')
    await act(async () => root.unmount())
    expect(serverDraft).toEqual(expect.objectContaining({ isDraft: true, vitalsId: 41, caseHistory: expect.objectContaining({ pastHistory: 'Unfinished consultation' }) }))
    // Removing the device copy proves recovery also works from the database response.
    localStorage.removeItem(key)
    root = createRoot(host)
    await act(async () => root.render(<CaseDetails />))
    expect(host.querySelector('#past-history').value).toBe('Unfinished consultation')
  } finally {
    await act(async () => root.unmount())
    host.remove()
    localStorage.removeItem(key)
    global.fetch = originalFetch
    mockFreshConsultation = false
  }
})

test.each([
  ['pharmacy', false, false], ['billing', false, false],
  ['pharmacy', true, false], ['billing', false, true],
])('save and move to %s (save failure %s, move failure %s)', async (destination, failSave, failMove) => {
  mockFreshConsultation = false
  mockNavigate.mockClear()
  PostData.mockReset()
  global.IS_REACT_ACT_ENVIRONMENT = true
  const history = { caseHistoryHistory: [{ pastHistory: 'Previous condition', presentingComplaints: 'Current illness' }], prescriptionFollowUpHistory: [] }
  let releaseSave
  const saveGate = new Promise(resolve => { releaseSave = resolve })
  const originalFetch = global.fetch
  global.fetch = jest.fn(async url => {
    if (url.includes('SaveDetails')) {
      await saveGate
      return { ok: !failSave, json: async () => failSave ? { message: 'Save rejected' } : history }
    }
    return { ok: true, json: async () => url.includes('CaseHistory/') ? history : url.includes('Patient/') ? { patientId: 7, firstName: 'Patient' } : [] }
  })
  if (failMove) PostData.mockRejectedValue(new Error('Doctor fee missing'))
  else PostData.mockResolvedValue({})
  useFetchData.mockImplementation((controller, action) => ({ datalist: action === 'Features' ? { homoeoMedicine: true } : [], isLoading: false, fetchError: null }))
  const host = document.createElement('div'); document.body.appendChild(host)
  const root = createRoot(host)
  try {
    await act(async () => root.render(<CaseDetails editMode />))
    const past = host.querySelector('#past-history')
    expect(past).not.toBeNull()
    expect(past.value).toBe('Previous condition')
    expect([...host.querySelectorAll('textarea')].indexOf(past)).toBeGreaterThan([...host.querySelectorAll('textarea')].indexOf(host.querySelector('#pres-complaints')))
    // Use the active consultation form for the combined actions.
    await act(async () => root.render(<CaseDetails />))
    await act(async () => [...host.querySelectorAll('button')].find(b => b.textContent.includes('Prescription & Follow Up')).click())
    const button = [...host.querySelectorAll('button')].find(b => b.textContent === `Save & Move to ${destination === 'pharmacy' ? 'Pharmacy' : 'Billing'}`)
    expect([...host.querySelectorAll('button')].some(b => b.textContent === 'Save Case Details')).toBe(false)
    expect(button.classList.contains('btn-success')).toBe(true)
    await act(async () => button.click())
    expect(PostData).not.toHaveBeenCalled()
    expect(button.disabled).toBe(true)
    expect(button.textContent).toContain('Saving...')
    expect(button.getAttribute('aria-busy')).toBe('true')
    await act(async () => { releaseSave(); await saveGate })
    if (failSave) {
      expect(PostData).not.toHaveBeenCalled()
      expect(host.textContent).toContain('Save rejected')
    } else {
      expect(PostData).toHaveBeenCalledWith(destination === 'pharmacy' ? 'PharmacySupply' : 'Billing', 'MoveFromConsultation', expect.objectContaining({ vitalsId: 41 }))
    }
    if (failMove) expect(host.textContent).toContain('Case details saved, but the patient could not be moved.')
    if (failSave || failMove) expect(mockNavigate).not.toHaveBeenCalled()
    else expect(mockNavigate).toHaveBeenCalledWith('/tokens')
  } finally {
    releaseSave()
    await act(async () => root.unmount())
    host.remove(); global.fetch = originalFetch
  }
})
test.each([false, true])('save displays current prescription; fresh consultation %s starts empty', async (fresh) => {
  mockFreshConsultation = fresh
  PostData.mockResolvedValue({})
  localStorage.setItem('pharmacySupplyDraft:7', JSON.stringify([{ medicineId: '9', morning: true }]))
  global.IS_REACT_ACT_ENVIRONMENT = true
  const today = new Date().toISOString().slice(0, 10)
  const current = { prescription: { description: 'Current prescription', prescriptionDate: today, homoeoMedicines: [row] }, prescriptionFollowUpHistory: [] }
  const saved = { ...current, prescriptionFollowUpHistory: [{ prescription: 'Current prescription', prescriptionDate: today, homoeoMedicines: [row] }] }
  const originalFetch = global.fetch
  global.fetch = jest.fn(async (url) => ({ ok: true, json: async () => {
    if (url.includes('SaveDetails')) return saved
    if (url.includes('CaseHistory/')) return current
    if (url.includes('Patient/')) return { patientId: 7, firstName: 'Patient' }
    return []
  } }))
  useFetchData.mockImplementation((controller, action) => ({ datalist: action === 'Features' ? { homoeoMedicine: true } : [row], isLoading: false, fetchError: null }))
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  try {
    await act(async () => root.render(<CaseDetails />))
    await act(async () => [...host.querySelectorAll('button')].find((button) => button.textContent.includes('Prescription & Follow Up')).click())
    if (fresh) {
      expect(host.querySelector('[aria-label="Medicine for homoeo row 1"]').value).toBe('')
      expect(JSON.parse(localStorage.getItem('pharmacySupplyDraft:7'))[0].medicineId).toBe('')
    }
    await act(async () => [...host.querySelectorAll('button')].find((button) => button.textContent === 'Save & Move to Pharmacy').click())
    expect(PostData).toHaveBeenCalledWith('PharmacySupply', 'MoveFromConsultation', expect.objectContaining({ vitalsId: 41 }))
    expect(host.textContent).toContain('Previous Prescription & Follow Up')
    expect(host.textContent).toContain('Dissolve in water')
    const saveCall = global.fetch.mock.calls.find(([url]) => url.includes('SaveDetails'))
    expect(JSON.parse(saveCall[1].body).prescription.homoeoMedicines).toEqual(fresh ? [] : [row])
  } finally {
    await act(async () => root.unmount())
    host.remove()
    global.fetch = originalFetch
  }
})
