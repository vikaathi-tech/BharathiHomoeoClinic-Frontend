import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import HomoeoMedicineTable from './HomoeoMedicineTable'
import Prescription from './Prescription'
import { useFetchData } from '../../../Api'

jest.mock('../../../Api', () => ({ useFetchData: jest.fn() }))
jest.mock('./PrescriptionMedicineTable', () => () => <div>Existing medicines</div>)
const medicines = [
  { medicineName: 'Phosphorus', potency: '200', type: 'Powder' },
  { medicineName: 'Phosphorus', potency: '30', type: 'Pills' },
  { medicineName: 'Grindelia', potency: 'Q', type: 'Liquid' },
  { medicineName: 'Ars alb', potency: '200', type: 'Pills' },
]
let container, root

test('clear first row, remove later row and Enter keep a default prescription row', () => {
  const onChange = jest.fn()
  const rows = [{ medicineName: 'Phosphorus', potency: '200' }, { medicineName: 'Grindelia', potency: 'Q' }]
  act(() => root.render(<HomoeoMedicineTable rows={rows} onChange={onChange} />))
  act(() => container.querySelector('[aria-label="Clear first prescription row"]').click())
  expect(onChange.mock.calls.at(-1)[0]).toEqual([expect.objectContaining({ medicineName: '', potency: '' }), rows[1]])
  act(() => container.querySelector('[aria-label="Remove prescription row 2"]').click())
  expect(onChange).toHaveBeenLastCalledWith([rows[0]])
  act(() => container.querySelector('select').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })))
  expect(onChange.mock.calls.at(-1)[0]).toHaveLength(3)
  act(() => root.render(<HomoeoMedicineTable rows={rows} readOnly />))
  expect(container.querySelector('button')).toBeNull()
})

test('quantity dose is editable separately and displays beside quantity', () => {
  const row = { medicineName: 'Phosphorus', potency: '200', quantity: '2', quantityDose: '' }
  const onChange = jest.fn()
  act(() => root.render(<HomoeoMedicineTable rows={[row]} onChange={onChange} />))
  const input = container.querySelector('[aria-label="Quantity dose for homoeo row 1"]')
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'bottles')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  })
  expect(onChange).toHaveBeenLastCalledWith([{ ...row, quantityDose: 'bottles' }])
  act(() => root.render(<HomoeoMedicineTable rows={onChange.mock.calls.at(-1)[0]} readOnly />))
  const cells = [...container.querySelectorAll('tbody td')].map((cell) => cell.textContent)
  expect(cells.slice(0, 3)).toEqual(['1', 'Phosphorus 200', '2 bottles'])
})

test('patent prescriptions do not request potency', () => {
  useFetchData.mockReturnValue({ datalist: [...medicines, { medicineName: 'Patent syrup', isPatent: true }], isLoading: false })
  act(() => root.render(<HomoeoMedicineTable rows={[{ medicineName: 'Patent syrup' }]} />))
  expect(container.querySelector('[aria-label="Potency for homoeo row 1"]').disabled).toBe(true)
})
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  container = document.createElement('div')
  document.body.appendChild(container)
  root = createRoot(container)
  useFetchData.mockReturnValue({ datalist: medicines, isLoading: false, fetchError: null })
})
afterEach(() => { act(() => root.unmount()); container.remove() })
test('starts with one row, filters potencies, loads every type and preserves type on medicine change', () => {
  const onChange = jest.fn()
  act(() => root.render(<HomoeoMedicineTable onChange={onChange} />))
  expect(container.querySelectorAll('tbody tr')).toHaveLength(1)
  expect(container.querySelectorAll('input')).toHaveLength(5)
  const row = { medicineName: 'Phosphorus', potency: '200', type: 'Powder' }
  act(() => root.render(<HomoeoMedicineTable rows={[row]} onChange={onChange} />))
  const selects = container.querySelectorAll('select')
  expect(Array.from(selects[1].options).map((option) => option.value)).toEqual(['', '200', '30'])
  expect(Array.from(selects[2].options).map((option) => option.value)).toEqual(['', 'Powder', 'Pills', 'Liquid', 'Tablet', 'Syrup', 'Ointment', 'Oil'])
  act(() => { selects[0].value = 'Grindelia'; selects[0].dispatchEvent(new Event('change', { bubbles: true })) })
  expect(onChange).toHaveBeenLastCalledWith([{ ...row, medicineName: 'Grindelia', potency: '' }])
  act(() => container.querySelector('[aria-label="Add homoeo medicine row"]').click())
  expect(onChange.mock.calls.at(-1)[0]).toHaveLength(2)
})
test.each([false, true])('feature flag %s controls the new grid while keeping existing medicines', (enabled) => {
  useFetchData.mockImplementation((controller, action) => ({ datalist: action === 'Features' ? { homoeoMedicine: enabled, patetntMedicinePrescription: true } : medicines, isLoading: false, fetchError: null }))
  act(() => root.render(<Prescription />))
  expect(Boolean(container.querySelector('[aria-label="Homoeo medicines"]'))).toBe(enabled)
  expect(container.textContent).toContain('Existing medicines')
})
test.each([false, true, undefined])('patent medicine flag %s controls medicines independently', (enabled) => {
  useFetchData.mockImplementation((controller, action) => ({ datalist: action === 'Features' ? { homoeoMedicine: true, patetntMedicinePrescription: enabled } : medicines, isLoading: false, fetchError: null }))
  act(() => root.render(<Prescription />))
  expect(container.textContent.includes('Existing medicines')).toBe(enabled === true)
  expect(container.querySelector('[aria-label="Homoeo medicines"]')).not.toBeNull()
  expect(container.querySelector('h3')).toBeNull()
})
test('Pills offers only Pills placebos and preserves the selected Type Name', () => {
  useFetchData.mockReturnValue({ datalist: [...medicines,
    { medicineName: 'Small pills', type: 'Pills', isPlacebo: true },
    { medicineName: 'Powder stock', type: 'Powder', isPlacebo: true },
    { medicineName: 'Patent pills', type: 'Pills', isPatent: true },
  ], isLoading: false, fetchError: null })
  const onChange = jest.fn()
  const row = { medicineName: 'Phosphorus', potency: '30', type: 'Pills', typeName: '' }
  act(() => root.render(<HomoeoMedicineTable rows={[row]} onChange={onChange} />))
  const select = container.querySelector('[aria-label="Type Name for homoeo row 1"]')
  expect(Array.from(select.options).map(option => option.value)).toEqual(['', 'Small pills'])
  act(() => { select.value = 'Small pills'; select.dispatchEvent(new Event('change', { bubbles: true })) })
  expect(onChange).toHaveBeenLastCalledWith([{ ...row, typeName: 'Small pills' }])
  act(() => root.render(<HomoeoMedicineTable rows={[{ ...row, typeName: 'Small pills' }]} readOnly />))
  expect(container.textContent).toContain('Small pills')
})

test.each(['Powder', 'Tablet'])('%s does not use the Pills Type Name dropdown', (type) => {
  const row = { medicineName: 'Phosphorus', potency: '200', type, typeName: 'Old Pills selection' }
  act(() => root.render(<HomoeoMedicineTable rows={[row]} />))
  expect(container.querySelector('[aria-label="Type Name for homoeo row 1"]')).toBeNull()
  act(() => root.render(<HomoeoMedicineTable rows={[row]} readOnly />))
  expect(container.textContent).not.toContain('Old Pills selection')
})

test('Pills Type Name stays inside the medicine column and keeps mixed rows aligned', () => {
  const headers = () => [...container.querySelectorAll('thead th')].map(cell => cell.textContent)
  const onChange = jest.fn()
  act(() => root.render(<HomoeoMedicineTable onChange={onChange} />))
  expect(headers()).not.toContain('Type Name')
  const typeSelect = container.querySelector('[aria-label="Type for homoeo row 1"]')
  expect(typeSelect.disabled).toBe(false)
  expect([...typeSelect.options].map(option => option.value)).toEqual(['', 'Powder', 'Pills', 'Liquid', 'Tablet', 'Syrup', 'Ointment', 'Oil'])
  act(() => { typeSelect.value = 'Pills'; typeSelect.dispatchEvent(new Event('change', { bubbles: true })) })
  const pills = onChange.mock.calls.at(-1)[0][0]
  const powder = { medicineName: 'Phosphorus', potency: '200', type: 'Powder' }
  act(() => root.render(<HomoeoMedicineTable rows={[powder, pills]} onChange={onChange} />))
  expect(headers().slice(0, 6)).toEqual(['Sl No', 'Medicine & Potency', 'Quantity', 'Dose', 'Mode of intake', 'Duration'])
  expect(container.querySelector('[aria-label="Type Name for homoeo row 1"]')).toBeNull()
  expect(container.querySelector('[aria-label="Type Name for homoeo row 2"]')).not.toBeNull()
  for (const row of container.querySelectorAll('tbody tr')) expect(row.children).toHaveLength(headers().length)
  const pillsType = container.querySelector('[aria-label="Type for homoeo row 2"]')
  act(() => { pillsType.value = 'Tablet'; pillsType.dispatchEvent(new Event('change', { bubbles: true })) })
  act(() => root.render(<HomoeoMedicineTable rows={onChange.mock.calls.at(-1)[0]} onChange={onChange} />))
  expect(headers()).not.toContain('Type Name')
  for (const row of container.querySelectorAll('tbody tr')) expect(row.children).toHaveLength(headers().length)
})
