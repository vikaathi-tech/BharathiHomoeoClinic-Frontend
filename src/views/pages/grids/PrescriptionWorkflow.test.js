import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import Tokens from './Tokens'
import PharmacySupplies from './PrescriptionSupplies'
import { useFetchData } from '../../../Api'
import { PostData } from '../../../ApiPost'
import { toast } from 'react-toastify'

jest.mock('../../../Api', () => ({ useFetchData: jest.fn() }))
jest.mock('../../../ApiPost', () => ({ PostData: jest.fn() }))
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }), { virtual: true })
jest.mock('react-toastify', () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn(), dismiss: jest.fn(), warn: jest.fn() } }))
let host, root
const refresh = jest.fn()
const homoeo = { medicineName: 'Phosphorus', potency: '200', type: 'Pills', typeName: 'Globule Big', quantity: '10 packets', dosage: 'One packet', modeOfIntake: 'Dissolve in water', duration: '5 days' }
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  localStorage.clear()
  sessionStorage.clear()
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
  PostData.mockResolvedValue({})
})
afterEach(async () => { await act(async () => root.unmount()); host.remove(); jest.clearAllMocks() })

test('consultation moves to pharmacy without any legacy medicine rows', async () => {
  useFetchData.mockReturnValue({ datalist: [{ vitalsId: 41, patientId: 7, patientName: 'Patient', isDone: true, consultingDoctorId: 2 }], isLoading: false, fetchItems: refresh })
  await act(async () => root.render(<Tokens />))
  await act(async () => [...host.querySelectorAll('button')].find((button) => button.textContent === 'Move to Pharmacy').click())
  expect(PostData).toHaveBeenCalledWith('PharmacySupply', 'MoveFromConsultation', { vitalsId: 41, medicines: [] })
  expect(refresh).toHaveBeenCalled()
})

test.each([0, 1, 2])('consultation handles %i registered doctors', async (doctorCount) => {
  const doctors = Array.from({ length: doctorCount }, (_, index) => ({
    staffId: index + 1, firstName: `Doctor ${index + 1}`, lastName: 'Test',
  }))
  useFetchData.mockImplementation((_, action) => ({
    datalist: action === 'GetConsultingDoctors' ? doctors : [{ vitalsId: 41, patientId: 7, patientName: 'Patient', isDone: true }],
    isLoading: false,
    fetchItems: refresh,
  }))
  await act(async () => root.render(<Tokens />))
  const dropdown = host.querySelector('select[aria-label="Consulting doctor for Patient"]')
  if (doctorCount === 2) {
    expect(dropdown).not.toBeNull()
    expect(dropdown.options).toHaveLength(3)
  } else {
    expect(dropdown).toBeNull()
    expect(host.textContent).toContain(doctorCount === 1 ? 'Doctor 1 Test' : 'No doctors available.')
  }
  if (doctorCount === 1) {
    expect(PostData).toHaveBeenCalledTimes(1)
    expect(PostData).toHaveBeenCalledWith('Token', 'AssignConsultingDoctor/41/1?automatic=true', {})
  } else {
    expect(PostData).not.toHaveBeenCalled()
  }
})

test.each([{ homoeoMedicines: [] }, { homoeoMedicines: [homoeo] }])('saved pharmacy prescriptions can be viewed and moved without legacy supplies: %j', async ({ homoeoMedicines }) => {
  const prescription = { key: 'prescription-12', prescriptionId: 12, patientId: 7, patientName: 'Patient', date: '2026-09-25T10:00:00', medicines: [], homoeoMedicines, canMoveToBilling: true }
  useFetchData.mockImplementation((controller, action) => ({ datalist: action === 'GetPrescriptions' ? [prescription] : {}, isLoading: false, fetchItems: refresh }))
  await act(async () => root.render(<PharmacySupplies />))
  expect(host.textContent).toContain(homoeoMedicines.length + ' medicine')
  await act(async () => host.querySelector('[aria-label="View medicines for Patient"]').click())
  if (homoeoMedicines.length) {
    for (const text of ['Phosphorus', '200', 'Globule Big', '10 packets', 'One packet', 'Dissolve in water', '5 days'])
      expect(document.body.textContent).toContain(text)
    expect(document.body.textContent).not.toContain('After food')
  }
  expect([...document.querySelectorAll('th')].some(cell => cell.textContent === 'Action')).toBe(false)
  if (homoeoMedicines.length) await act(async () => document.querySelector('input[type="checkbox"]').click())
  await act(async () => [...document.querySelectorAll('button')].find((button) => button.textContent === 'Move selected to Billing').click())
  expect(PostData).toHaveBeenCalledWith('PharmacySupply', 'MoveToBilling', { prescriptionId: 12, pharmacySupplyIds: [], selectedMedicineIndexes: homoeoMedicines.length ? [0] : [] })
})

test('checking a medicine in Pharmacy shows an expiry popup while unchecking stays quiet', async () => {
  const medicine = { medicineId: 1, medicineName: 'Test medicine', type: 'Liquid', isPatent: true }
  const prescription = { key: 'prescription-1', patientName: 'Patient', date: '2026-12-06', medicines: [medicine], canMoveToBilling: true }
  const batches = [
    { ...medicine, expiryDate: '2027-03-15' },
    { ...medicine, medicineId: 2, expiryDate: '2027-01-10' },
  ]
  useFetchData.mockImplementation((_, action) => ({
    datalist: { GetPrescriptions: [prescription], GetAll: [medicine], AvailableBatches: batches }[action],
    isLoading: false,
    fetchItems: refresh,
  }))
  await act(async () => root.render(<PharmacySupplies />))
  await act(async () => host.querySelector('[aria-label="View medicines for Patient"]').click())
  const checkbox = document.querySelector('input[type="checkbox"]')
  const originalShowModal = HTMLDialogElement.prototype.showModal
  const originalClose = HTMLDialogElement.prototype.close
  HTMLDialogElement.prototype.showModal = function () { this.open = true }
  HTMLDialogElement.prototype.close = function () { this.open = false }
  try {
    await act(async () => checkbox.click())
    expect(checkbox.checked).toBe(true)
    const dialog = document.querySelector('dialog[open]')
    expect(dialog.textContent).toContain('2 batches are available')
    expect(dialog.textContent).toContain('10 Jan 2027')
    expect(toast.warn).not.toHaveBeenCalled()
    await act(async () => dialog.querySelector('button').click())
    expect(document.querySelector('dialog')).toBeNull()
    expect(checkbox.checked).toBe(true)
    await act(async () => checkbox.click())
    expect(document.querySelector('dialog')).toBeNull()
  } finally {
    HTMLDialogElement.prototype.showModal = originalShowModal
    HTMLDialogElement.prototype.close = originalClose
  }
})
