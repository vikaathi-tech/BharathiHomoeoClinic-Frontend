import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import PrescriptionMedicineTable, { createMedicineRow } from './PrescriptionMedicineTable'
import { useFetchData } from '../../../Api'
jest.mock('../../../Api', () => ({ useFetchData: jest.fn() }))

test('prescription medicine rows clear, remove and add with Enter while keeping a default row', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  useFetchData.mockReturnValue({ datalist: [], isLoading: false })
  const host = document.createElement('div'); document.body.appendChild(host)
  const root = createRoot(host)
  const onChange = jest.fn()
  try {
    act(() => root.render(<PrescriptionMedicineTable rows={[]} onChange={onChange} />))
    expect(host.querySelectorAll('tbody tr')).toHaveLength(1)
    const rows = [{ ...createMedicineRow(), medicineId: '1', morning: true }, { ...createMedicineRow(), medicineId: '2' }]
    act(() => root.render(<PrescriptionMedicineTable rows={rows} onChange={onChange} />))
    act(() => host.querySelector('[aria-label="Clear first medicine row"]').click())
    expect(onChange).toHaveBeenLastCalledWith([createMedicineRow(), rows[1]])
    act(() => host.querySelector('[aria-label="Remove medicine row 2"]').click())
    expect(onChange).toHaveBeenLastCalledWith([rows[0]])
    act(() => host.querySelector('select').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })))
    expect(onChange).toHaveBeenLastCalledWith([...rows, createMedicineRow()])
  } finally { act(() => root.unmount()); host.remove() }
})

test('a selected medicine with multiple stocked batches shows its earliest expiry below the table', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  const medicine = { medicineId: 1, medicineName: 'Test medicine', type: 'Liquid', isPatent: true }
  const batches = [
    { ...medicine, expiryDate: '2027-03-15' },
    { ...medicine, medicineId: 2, expiryDate: '2027-01-10' },
    { ...medicine, medicineId: 3, type: 'Pills', expiryDate: '2027-01-01' },
  ]
  useFetchData.mockReturnValue({ datalist: [medicine], isLoading: false })
  const host = document.createElement('div')
  const root = createRoot(host)
  try {
    act(() => root.render(<PrescriptionMedicineTable rows={[{ ...createMedicineRow(), medicineId: '1' }]} batches={batches} />))
    expect(host.querySelector('[role="alert"]').textContent).toBe(
      'Test medicine: 2 batches are available. Select the batch that expires first (10 Jan 2027).',
    )
    act(() => root.render(<PrescriptionMedicineTable rows={[]} batches={batches} />))
    expect(host.querySelector('[role="alert"]')).toBeNull()
  } finally { act(() => root.unmount()) }
})
