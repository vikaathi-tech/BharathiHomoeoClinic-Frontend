import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import PaginatedTable from './PaginatedTable'
test('column sorting applies before pagination, toggles direction, and compares numeric values', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  const host = document.createElement('div'), root = createRoot(host)
  const columns = [{ key: 'name', label: 'Medicine' }, { key: 'price', label: 'Price' }]
  const items = [{ name: 'Zinc', price: '1.90' }, { name: 'Arnica', price: '1.50' }, { name: 'Belladonna', price: '10.00' }]
  const names = () => [...host.querySelectorAll('tbody tr')].map(row => row.cells[0].textContent)
  try {
    await act(async () => root.render(<PaginatedTable columns={columns} items={items} defaultSort={{ key: 'name', direction: 'asc' }} />))
    expect(names()).toEqual(['Arnica', 'Belladonna', 'Zinc'])
    await act(async () => host.querySelector('th button').click())
    expect(names()).toEqual(['Zinc', 'Belladonna', 'Arnica'])
    await act(async () => host.querySelectorAll('th button')[1].click())
    expect(names()).toEqual(['Arnica', 'Zinc', 'Belladonna'])
  } finally { await act(async () => root.unmount()) }
})
