import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import Tokens from './Tokens'
import { useFetchData } from '../../../Api'
import PaginatedTable from './PaginatedTable'
jest.mock('../../../Api', () => ({ useFetchData: jest.fn() }))
jest.mock('react-router-dom', () => ({ useNavigate: () => jest.fn() }), { virtual: true })
jest.mock('../../../ApiPost', () => ({ PostData: jest.fn() }))
jest.mock('./PaginatedTable', () => ({ __esModule: true, default: jest.fn(() => null), GridLoader: () => null }))
jest.mock('../../../components/OnlineAppointmentPortal', () => ({ __esModule: true, default: ({ appointmentId }) => <div>Online portal {appointmentId}</div> }))

test('online consultation rows open the authenticated portal before Start Consultation in a new tab', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  const online = { vitalsId: 1, tokenNumber: 42, patientId: 2, patientName: 'Online patient', consultingDoctorId: 1, isDone: true, appointmentId: 18, modeOfAppointment: 'Online' }
  const vitals = [online, { ...online, patientId: 3, tokenNumber: undefined, modeOfAppointment: 'InPerson' }]
  const tokens = [
    { patientId: 3, tokenId: 12, tokenNumber: 7, consultationQueue: true },
    { patientId: 3, tokenId: 10, tokenNumber: 9, consultationQueue: true },
    { patientId: 3, tokenId: 14, tokenNumber: 11, consultationQueue: false },
  ]
  useFetchData.mockImplementation((controller, action) => ({
    datalist: controller === 'Vitals' ? vitals : action === 'GetActive' ? tokens : [],
    fetchItems: jest.fn(), isLoading: false,
  }))
  const host = document.createElement('div'); const root = createRoot(host)
  const actionHost = document.createElement('div'); const actionRoot = createRoot(actionHost)
  try {
    await act(async () => root.render(<Tokens />))
    const table = PaginatedTable.mock.calls.at(-1)[0]
    expect(table.columns.map(column => column.key)).toEqual(['TokenNo', 'OPNumber', 'PatientName', 'Doctor', 'Action'])
    expect(table.items[0].TokenNo).toBe(42)
    expect(table.items[1].TokenNo).toBe(7)
    expect(table.className).toContain('consultation-queue-grid')
    const rows = table.items
    await act(async () => actionRoot.render(rows[1].Action))
    expect(actionHost.querySelector('[title="Open doctor portal in a new tab"]')).toBeNull()
    await act(async () => actionRoot.render(rows[0].Action))
    const buttons = actionHost.querySelectorAll('button')
    expect(buttons[0].title).toBe('Open doctor portal in a new tab')
    expect(buttons[1].textContent).toBe('Start Consultation')
    const open = jest.spyOn(window, 'open').mockReturnValue(null)
    try {
      await act(async () => buttons[0].click())
      expect(open).toHaveBeenCalledWith('/doctor-portal?appointmentId=18', '_blank', 'noopener,noreferrer')
    } finally { open.mockRestore() }
  } finally { await act(async () => actionRoot.unmount()); await act(async () => root.unmount()) }
})
