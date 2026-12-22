import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import Stocks from './Stocks'
let mockSearch = ''
jest.mock('react-router-dom', () => ({
  Link: ({ to, children }) => <a href={to}>{children}</a>,
  useSearchParams: () => [new URLSearchParams(mockSearch)],
}), { virtual: true })
import { authenticatedRequest } from '../../../authenticatedRequest'
jest.mock('../../../authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))
import { useFetchData } from '../../../Api'
jest.mock('../../../Api', () => ({ useFetchData: jest.fn() }))
jest.mock('./PaginatedTable', () => ({ __esModule: true, default: ({ items, gridTitle, columns }) => <><div data-testid={gridTitle} data-types={items.map((item) => item.type).join(',')} data-columns={columns.map((column) => column.label).join(',')}>{items.map((item) => item.medicineName).join(',')}</div>{columns.map((column) => <span key={column.key}>{column.label}</span>)}{items.map((item, index) => <span key={index}>{item.actions}</span>)}</>, GridLoader: () => null }))
test('null and empty expiry dates appear only under Live alongside future stock', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  useFetchData.mockReturnValue({ datalist: [
    { stockId: 1, medicineName: 'No expiry', expiryDate: null, type: 'Powder' },
    { stockId: 2, medicineName: 'Blank expiry', expiryDate: '' },
    { stockId: 3, medicineName: 'Future', expiryDate: '9999-12-31' },
    { stockId: 4, medicineName: 'Expired', expiryDate: '2000-01-01' },
    { stockId: 5, medicineName: 'Earlier future', expiryDate: '9998-12-31' },
    { stockId: 6, medicineName: 'Earlier expired', expiryDate: '1999-01-01' },
  ], isLoading: false })
  const container = document.createElement('div')
  const root = createRoot(container)
  act(() => root.render(<Stocks />))
  expect(container.querySelector('[data-testid="Live Stocks"]').textContent).toBe('Earlier future,Future,No expiry,Blank expiry')
  expect(container.querySelector('[data-testid="Expired Stocks"]').textContent).toBe('Earlier expired,Expired')
  expect(container.querySelector('[data-testid="Live Stocks"]').getAttribute('data-columns')).toContain('Type')
  expect(container.querySelector('[data-testid="Live Stocks"]').getAttribute('data-types')).toContain('Powder')
  act(() => root.unmount())
})
 test('create and delete call only Stock endpoints', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  const refresh = jest.fn()
  useFetchData.mockImplementation((controller, action) => ({ datalist: action === 'Items' ? [{ medicineId: 7, medicineName: 'Bulk pills', type: 'Pills' }] : [{ stockId: 9, medicineName: 'Bulk pills', quantity: 12 }], isLoading: false, fetchItems: refresh }))
  authenticatedRequest.mockResolvedValue({ ok: true })
  const container = document.createElement('div'); document.body.appendChild(container)
  const root = createRoot(container)
  try {
   await act(async () => root.render(<Stocks />))
   await act(async () => container.querySelector('[aria-label="Add Stock"]').click())
   const select = document.querySelector('[aria-label="Stock item"]')
   await act(async () => { select.value = '7'; select.dispatchEvent(new Event('change', { bubbles: true })) })
   await act(async () => [...document.querySelectorAll('.modal button')].find((button) => button.textContent === 'Save Stock').click())
   expect(authenticatedRequest).toHaveBeenCalledWith(expect.stringContaining('/Stock/AddStock'), { method: 'POST', body: JSON.stringify({ medicineId: 7, quantity: 0 }) })
   await act(async () => container.querySelector('[title="Delete stock"]').click())
   await act(async () => [...document.querySelectorAll('.modal button')].find((button) => button.textContent === 'Confirm Delete').click())
   expect(authenticatedRequest).toHaveBeenCalledWith(expect.stringContaining('/Stock/DeleteStock/9'), { method: 'DELETE' })
   expect(refresh).toHaveBeenCalledTimes(2)
  } finally { await act(async () => root.unmount()); container.remove() }
 })

test('dashboard expiry link shows only stock expiring today through day 60', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  const expiryIn = (days) => {
    const date = new Date()
    date.setDate(date.getDate() + days)
    return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
      .map((part) => String(part).padStart(2, '0')).join('-')
  }
  useFetchData.mockReturnValue({ datalist: [
    { stockId: 1, medicineName: 'Yesterday', expiryDate: expiryIn(-1) },
    { stockId: 2, medicineName: 'Today', expiryDate: expiryIn(0) },
    { stockId: 3, medicineName: 'Day 60', expiryDate: expiryIn(60) },
    { stockId: 4, medicineName: 'Day 61', expiryDate: expiryIn(61) },
    { stockId: 5, medicineName: 'No expiry' },
  ], isLoading: false })
  const container = document.createElement('div')
  const root = createRoot(container)
  try {
    mockSearch = '?expiry=60'
    act(() => root.render(<Stocks />))
    expect(container.querySelector('[data-testid="Expiring within 60 days"]').textContent).toBe('Today,Day 60')
    expect(container.querySelector('[data-testid="Expired Stocks"]')).toBeNull()
    expect(container.querySelector('a').getAttribute('href')).toBe('/stocks')
  } finally {
    mockSearch = ''
    act(() => root.unmount())
  }
})

test('dashboard low-stock link shows only quantities of 10 or below', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  useFetchData.mockReturnValue({ datalist: [
    { stockId: 1, medicineName: 'Empty', quantity: 0 },
    { stockId: 2, medicineName: 'At threshold', quantity: 10 },
    { stockId: 3, medicineName: 'Above threshold', quantity: 11 },
  ], isLoading: false })
  const container = document.createElement('div')
  const root = createRoot(container)
  try {
    mockSearch = '?quantity=low'
    act(() => root.render(<Stocks />))
    expect(container.querySelector('[data-testid="Low-stock medicines"]').textContent).toBe('Empty,At threshold')
    expect(container.querySelector('[data-testid="Live Stocks"]')).toBeNull()
    expect(container.querySelector('a').getAttribute('href')).toBe('/stocks')
  } finally {
    mockSearch = ''
    act(() => root.unmount())
  }
})
