import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import Appointment from './Appointment'
import EntityCrudTable from './EntityCrudTable'
import { useFetchData } from '../../../Api'
import { PostData } from '../../../ApiPost'
jest.mock('../../../Api', () => ({ useFetchData: jest.fn() }))
jest.mock('../../../ApiPost', () => ({ PostData: jest.fn() }))
jest.mock('../../../authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))
jest.mock('./EntityCrudTable', () => jest.fn(() => null))

test('WhatsApp appointments allow an empty email while video conferences still require it', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  jest.clearAllMocks(); useFetchData.mockReturnValue({ datalist: [] }); PostData.mockResolvedValue({})
  const host = document.createElement('div'); const root = createRoot(host)
  try {
    await act(async () => root.render(<Appointment />))
    const props = EntityCrudTable.mock.calls.at(-1)[0]
    const data = { modeOfAppointment: 'Online', appointmentTime: '14:00', email: '', consent: true, onlinePlatform: 'whatsapp' }
    expect(props.fields.find(field => field.key === 'email').required).toBe(false)
    await props.onCreate(data)
    expect(PostData).toHaveBeenCalledWith('OnlineAppointment', 'Book', expect.objectContaining({ email: '', onlinePlatform: 'whatsapp' }))
    await expect(props.onCreate({ ...data, onlinePlatform: 'jitsi' })).rejects.toThrow('patient email')
    await expect(props.onCreate({ ...data, consent: false })).rejects.toThrow('consent')
  } finally { await act(async () => root.unmount()) }
})

test('online mode uses slots and the shared website booking flow while in-person uses its existing endpoint', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  jest.clearAllMocks(); useFetchData.mockReturnValue({ datalist: [] }); PostData.mockResolvedValue({})
  const host = document.createElement('div'), root = createRoot(host)
  try {
    await act(async () => root.render(<Appointment />))
    const props = EntityCrudTable.mock.calls.at(-1)[0]
    const modeIndex = props.fields.findIndex(field => field.key === 'modeOfAppointment')
    expect(props.fields[modeIndex - 1].key).toBe('appointmentDate')
    expect(props.fields.find(field => field.key === 'appointmentTime').visible({ modeOfAppointment: 'Online' })).toBe(false)
    const data = { patientId: 5, doctorId: 2, appointmentDate: '2026-11-01', appointmentTime: '10:00', modeOfAppointment: 'Online', email: 'patient@example.com', consent: true }
    await props.onCreate(data)
    expect(PostData).toHaveBeenLastCalledWith('OnlineAppointment', 'Book', expect.objectContaining({ patientId: 5, doctorId: 2, date: '2026-11-01', time: '10:00', consent: true }))
    await props.onCreate({ ...data, modeOfAppointment: 'InPerson' })
    expect(PostData.mock.calls.at(-1).slice(0, 2)).toEqual(['Appointment', 'AddAppointment'])
    await expect(props.onCreate({ ...data, appointmentTime: '' })).rejects.toThrow('Select an available')
  } finally { await act(async () => root.unmount()) }
})

test('appointment list polls and online bookings use scheduled consultation instead of manual vitals', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  useFetchData.mockReturnValue({ datalist: [] })
  const host = document.createElement('div'); const root = createRoot(host)
  try {
    await act(async () => root.render(<Appointment />))
    const props = EntityCrudTable.mock.calls.at(-1)[0]
    expect(props.refreshInterval).toBe(10000)
    const action = props.renderRowActions({ modeOfAppointment: 'Online', isClosed: false }, { refresh: jest.fn() })
    await act(async () => root.render(action))
    expect(host.textContent).toContain('Auto-moves to consultation at slot time')
    expect(host.querySelector('button')).toBeNull()
  } finally { await act(async () => root.unmount()) }
})

test.each(['Approve', 'Reject'])('WhatsApp requests %s, open the patient chat, and refresh the grid', async (action) => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  jest.clearAllMocks()
  useFetchData.mockReturnValue({ datalist: [] })
  const whatsappUrl = 'https://wa.me/919715914083?text=Appointment%20' + action
  PostData.mockResolvedValue({ ok: true, whatsappUrl })
  const chat = { opener: {}, location: { href: '' }, close: jest.fn() }
  const open = jest.spyOn(window, 'open').mockReturnValue(chat)
  const refresh = jest.fn()
  const host = document.createElement('div'); const root = createRoot(host)
  try {
    await act(async () => root.render(<Appointment />))
    let props = EntityCrudTable.mock.calls.at(-1)[0]
    const buttons = document.createElement('div'); const actionsRoot = createRoot(buttons)
    try {
      await act(async () => actionsRoot.render(props.renderRowActions({ appointmentId: 17, modeOfAppointment: 'Online', onlinePlatform: 'whatsapp', bookingStatus: 'pending', isClosed: false }, { refresh })))
      const button = [...buttons.querySelectorAll('button')].find(b => b.textContent === action)
      await act(async () => button.click())
      expect(PostData).toHaveBeenCalledWith('OnlineAppointment', `17/${action}`, {})
      expect(refresh).toHaveBeenCalledTimes(1)
      expect(chat.location.href).toBe(whatsappUrl)
      expect(chat.opener).toBeNull()
      expect(host.querySelector('a[href^="https://wa.me/"]')).not.toBeNull()
      props = EntityCrudTable.mock.calls.at(-1)[0]
      expect(props.columns.find(c => c.key === 'status').value({ bookingStatus: 'declined', isClosed: true })).toBe('Rejected')
      await act(async () => actionsRoot.render(props.renderRowActions({ modeOfAppointment: 'Online', bookingStatus: 'approved', isClosed: false }, { refresh })))
      expect(buttons.querySelector('button')).toBeNull()
    } finally { await act(async () => actionsRoot.unmount()) }
  } finally { open.mockRestore(); await act(async () => root.unmount()) }
})

test('rejected API action shows its error and does not refresh as successful', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  jest.clearAllMocks()
  useFetchData.mockReturnValue({ datalist: [] })
  PostData.mockRejectedValue(new Error('Only pending requests can be updated.'))
  const host = document.createElement('div'); const root = createRoot(host)
  const actionsHost = document.createElement('div'); const actionsRoot = createRoot(actionsHost)
  const refresh = jest.fn()
  try {
    await act(async () => root.render(<Appointment />))
    const props = EntityCrudTable.mock.calls.at(-1)[0]
    await act(async () => actionsRoot.render(props.renderRowActions({ appointmentId: 17, modeOfAppointment: 'Online', bookingStatus: 'pending' }, { refresh })))
    await act(async () => actionsHost.querySelector('button').click())
    expect(host.textContent).toContain('Only pending requests can be updated.')
    expect(refresh).not.toHaveBeenCalled()
  } finally { await act(async () => actionsRoot.unmount()); await act(async () => root.unmount()) }
})
