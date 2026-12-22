import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import ConsultationQueueNotifications from './ConsultationQueueNotifications'
import { authenticatedRequest } from '../authenticatedRequest'
import { useAuthorization } from '../AuthorizationContext'
import { toast } from 'react-toastify'

let mockPath = '/caseDetails/3'
jest.mock('react-router-dom', () => ({ useLocation: () => ({ pathname: mockPath }) }), { virtual: true })
jest.mock('../authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))
jest.mock('../AuthorizationContext', () => ({ useAuthorization: jest.fn() }))
jest.mock('react-toastify', () => ({ toast: { info: jest.fn(), dismiss: jest.fn() } }))
const first = { vitalsId: 1, patientId: 3, patientName: 'Current patient', isDone: true }
const next = { vitalsId: 2, patientId: 8, patientName: 'New patient', isDone: true }
const response = data => ({ ok: true, json: async () => data })
let root, host
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  jest.useFakeTimers()
  sessionStorage.clear()
  jest.resetAllMocks()
  mockPath = '/caseDetails/3'
  authenticatedRequest.mockResolvedValue(response([first]))
  useAuthorization.mockReturnValue({ hasPermission: () => true, isLoading: false })
  host = document.createElement('div')
  root = createRoot(host)
})
afterEach(async () => { await act(async () => root.unmount()); jest.useRealTimers() })
const render = () => act(async () => root.render(<ConsultationQueueNotifications />))
const tick = () => act(async () => jest.advanceTimersByTime(5000))

test('a patient arriving while CaseDetails/3 stays open triggers a toast without navigating or re-rendering the form', async () => {
  await render()
  expect(toast.info).not.toHaveBeenCalled()
  authenticatedRequest.mockResolvedValue(response([first, next]))
  await tick()
  expect(authenticatedRequest).toHaveBeenLastCalledWith('Vitals/GetConsultationQueue', expect.objectContaining({ cache: 'no-store', signal: expect.any(AbortSignal) }))
  expect(toast.info).toHaveBeenCalledWith('New patient ready for consultation: 00008 - New patient', expect.objectContaining({ toastId: 'consultation-vitals-2', autoClose: 8000 }))
  await tick()
  expect(toast.info).toHaveBeenCalledTimes(1)
})

test('moving between grid, case form and edit form keeps the same poller and alerts', async () => {
  mockPath = '/tokens'
  await render()
  mockPath = '/caseDetails/3'
  await render()
  expect(authenticatedRequest).toHaveBeenCalledTimes(1)
  authenticatedRequest.mockResolvedValue(response([first, next]))
  await tick()
  mockPath = '/caseDetails/3/edit'
  await render()
  await tick()
  expect(toast.info).toHaveBeenCalledTimes(1)
  expect(toast.dismiss).not.toHaveBeenCalled()
})

test('temporary errors preserve the baseline and polling resumes', async () => {
  await render()
  authenticatedRequest.mockRejectedValueOnce(new Error('Network failure'))
  await tick()
  authenticatedRequest.mockResolvedValue(response([first, next, { ...next, vitalsId: 3, isDone: false }]))
  await tick()
  expect(toast.info).toHaveBeenCalledTimes(1)
})

test('polls do not overlap and a late response after leaving CaseDetails cannot notify', async () => {
  await render()
  let resolve
  authenticatedRequest.mockImplementation(() => new Promise(done => { resolve = done }))
  await tick()
  await tick()
  expect(authenticatedRequest).toHaveBeenCalledTimes(2)
  const signal = authenticatedRequest.mock.calls[1][1].signal
  mockPath = '/billing'
  await render()
  expect(signal.aborted).toBe(true)
  await act(async () => resolve(response([first, next])))
  expect(toast.info).not.toHaveBeenCalled()
})

test('unauthorized users do not request the consultation queue', async () => {
  useAuthorization.mockReturnValue({ hasPermission: () => false, isLoading: false })
  await render()
  await tick()
  expect(authenticatedRequest).not.toHaveBeenCalled()
})

test('returning focus refreshes the queue immediately', async () => {
  await render()
  authenticatedRequest.mockResolvedValue(response([first, next]))
  await act(async () => window.dispatchEvent(new Event('focus')))
  expect(toast.info).toHaveBeenCalledTimes(1)
})
