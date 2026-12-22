import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import Medicine from './Medicine'
import { useFetchData } from '../../../Api'
import { PostData } from '../../../ApiPost'
jest.mock('../../../Api', () => ({ useFetchData: jest.fn() }))
jest.mock('../../../ApiPost', () => ({ PostData: jest.fn() }))
test('Medicine CRUD omits type while retaining optional potency', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  useFetchData.mockReturnValue({ datalist: [], isLoading: false, fetchItems: jest.fn() })
  PostData.mockResolvedValue({})
  const host = document.createElement('div'); document.body.appendChild(host)
  const root = createRoot(host)
  try {
    await act(async () => root.render(<Medicine />))
    expect(host.textContent).not.toContain('Price')
    expect([...host.querySelectorAll('th')].map(cell => cell.textContent)).not.toContain('Type')
    await act(async () => host.querySelector('[aria-label="Add Medicine"]').click())
    expect(document.querySelector('.modal input[placeholder="Price"]')).toBeNull()
    expect(document.querySelector('.modal input[placeholder="Potency"]').required).toBe(false)
    const select = document.querySelector('.modal select')
    expect(select).toBeNull()
    const save = [...document.querySelectorAll('.modal button')].find((button) => button.textContent === 'Save')
    await act(async () => save.click())
    expect(PostData).toHaveBeenCalledWith('Medicine', 'AddMedicine', expect.objectContaining({ isMedicine: true, potency: '' }))
    expect(PostData.mock.calls.at(-1)[2]).not.toHaveProperty('type')
    expect(PostData.mock.calls.at(-1)[2]).not.toHaveProperty('price')
  } finally { await act(async () => root.unmount()); host.remove() }
})

test('expanded batches show earliest expiry first and undated batches last', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  useFetchData.mockReturnValue({
    datalist: ['2028-05-01', null, '2027-01-01'].map((expiryDate, index) => ({
      medicineId: index + 1, medicineName: 'Remedy', potency: '30', isMedicine: true, expiryDate,
    })),
    isLoading: false,
    fetchItems: jest.fn(),
  })
  const host = document.createElement('div')
  document.body.appendChild(host)
  const root = createRoot(host)
  try {
    await act(async () => root.render(<Medicine />))
    await act(async () => [...host.querySelectorAll('button')].find((button) => button.textContent === 'View 3 batches').click())
    const rows = [...host.querySelectorAll('table[aria-label="Remedy batches"] tbody tr')]
    expect(rows).toHaveLength(3)
    expect(rows[0].textContent).toContain('2027-01-01')
    expect(rows[1].textContent).toContain('2028-05-01')
    expect(rows[2].textContent).not.toMatch(/202[78]-/)
  } finally {
    await act(async () => root.unmount())
    host.remove()
  }
})

test.each([['Patents', 'isPatent'], ['Placebo', 'isPlacebo']])('%s has separate CRUD and hides potency', async (label, flag) => {
 global.IS_REACT_ACT_ENVIRONMENT = true
 useFetchData.mockReturnValue({ datalist: [
  { medicineId: 1, medicineName: 'Remedy only', isMedicine: true },
  { medicineId: 2, medicineName: 'Patent only', isPatent: true },
  { medicineId: 3, medicineName: 'Supply only', isPlacebo: true },
 ], isLoading: false, fetchItems: jest.fn() })
 PostData.mockClear()
 const host = document.createElement('div'); document.body.appendChild(host)
 const root = createRoot(host)
 try {
  await act(async () => root.render(<Medicine />))
  await act(async () => [...host.querySelectorAll('[role="tab"]')].find((tab) => tab.textContent === label).click())
  expect(host.textContent).not.toContain('Remedy only')
  expect(host.textContent).toContain(flag === 'isPatent' ? 'Patent only' : 'Supply only')
  expect(host.textContent).not.toContain('Potency')
  expect(host.querySelector('[title="Edit Medicine"]')).not.toBeNull()
  expect(host.querySelector('[title="Delete Medicine"]')).not.toBeNull()
  await act(async () => host.querySelector('[aria-label="Add Medicine"]').click())
  expect(document.querySelector('.modal input[placeholder="Potency"]')).toBeNull()
  expect(document.querySelector('.modal input[placeholder="Price"]')).not.toBeNull()
  await act(async () => [...document.querySelectorAll('.modal button')].find((button) => button.textContent === 'Save').click())
  expect(PostData).toHaveBeenCalledWith('Medicine', 'AddMedicine', expect.objectContaining({ isMedicine: false, isPatent: flag === 'isPatent', isPlacebo: flag === 'isPlacebo' }))
 } finally { await act(async () => root.unmount()); host.remove() }
})
