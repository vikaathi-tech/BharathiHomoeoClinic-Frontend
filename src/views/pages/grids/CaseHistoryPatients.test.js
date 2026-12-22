import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import CaseHistoryPatients from './CaseHistoryPatients'
import { useFetchData } from '../../../Api'
jest.mock('../../../Api', () => ({ useFetchData: jest.fn() }))
const mockNavigate = jest.fn()
jest.mock('react-router-dom', () => ({ useNavigate: () => mockNavigate }), { virtual: true })
jest.mock('./PaginatedTable', () => ({ __esModule: true, default: ({ items }) => <div>{items.map((item, i) => <div key={i}>{item.actions}</div>)}</div> }))

test.each([true, false])('offers the single history editor only when saved history exists=%s', (hasCaseHistory) => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  mockNavigate.mockClear()
  useFetchData.mockReturnValue({ datalist: [{ patientId: 7, firstName: 'Patient', hasCaseHistory, hasOpenCase: true, openVitalsId: 41, editableHistoryId: hasCaseHistory ? 63 : null }], isLoading: false })
  const host = document.createElement('div'); document.body.appendChild(host)
  const root = createRoot(host)
  try {
    act(() => root.render(<CaseHistoryPatients />))
    act(() => host.querySelector('[title="View case history"]').click())
    expect(mockNavigate).toHaveBeenLastCalledWith('/case-history/7')
    expect(host.querySelector('[title="Edit open case history"]')).toBeNull()
    expect(Boolean(host.querySelector('[title="Edit case history"]'))).toBe(hasCaseHistory)
  } finally { act(() => root.unmount()); host.remove() }
})

test('closed visits open the case history tab for selecting an entry to edit', () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  mockNavigate.mockClear()
  useFetchData.mockReturnValue({ datalist: [{ patientId: 7, hasCaseHistory: true, hasOpenCase: false, editableHistoryId: 63 }], isLoading: false })
  const host = document.createElement('div'); const root = createRoot(host)
  try {
    act(() => root.render(<CaseHistoryPatients />))
    expect(host.querySelector('[title="View case history"]')).not.toBeNull()
    expect(host.querySelector('[title="Edit open case history"]')).toBeNull()
    act(() => host.querySelector('[title="Edit case history"]').click())
    expect(mockNavigate).toHaveBeenLastCalledWith('/case-history/7', { state: { openHistory: true } })
  } finally { act(() => root.unmount()) }
})
