import React, { act, useState } from 'react'
import { createRoot } from 'react-dom/client'
import WorkflowQueueNotifications from './WorkflowQueueNotifications'
import useQueueGridRefresh from './useQueueGridRefresh'
import { authenticatedRequest } from '../authenticatedRequest'
import { useAuthorization } from '../AuthorizationContext'
import { toast } from 'react-toastify'

let mockPath = '/vitals'
jest.mock('react-router-dom', () => ({ useLocation: () => ({ pathname: mockPath }) }), { virtual: true })
jest.mock('../authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))
jest.mock('../AuthorizationContext', () => ({ useAuthorization: jest.fn() }))
jest.mock('react-toastify', () => ({ toast: { info: jest.fn(), dismiss: jest.fn() } }))
const refresh = jest.fn()
const cases = [
  ['vitals', '/vitals', 'Token/GetVitalsQueue', { tokenId: 5, patientId: 9, patientName: 'Next patient' }],
  ['pharmacy', '/prescription-supplies', 'PharmacySupply/GetPrescriptions', { key: 'prescription-5', canMoveToBilling: true, patientId: 9, patientName: 'Next patient' }],
  ['billing', '/billing', 'Billing/GetAll', { billingId: 5, paymentStatus: 'Pending', patientId: 9, patientName: 'Next patient' }],
]
const response = data => ({ ok: true, json: async () => data })
const Form = ({ stage }) => {
  const [open, setOpen] = useState(true)
  useQueueGridRefresh(stage, refresh)
  return <><WorkflowQueueNotifications /><button onClick={() => setOpen(!open)}>Toggle form</button>
    {open && <div role="dialog"><input aria-label="Unsaved form value" defaultValue="" /></div>}</>
}
let root, host
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  jest.useFakeTimers()
  jest.resetAllMocks()
  sessionStorage.clear()
  authenticatedRequest.mockResolvedValue(response([]))
  useAuthorization.mockReturnValue({ hasPermission: () => true, isLoading: false })
  host = document.createElement('div')
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(async () => { await act(async () => root.unmount()); host.remove(); jest.useRealTimers() })
const tick = () => act(async () => jest.advanceTimersByTime(5000))

test.each(cases)('%s: arrivals notify with its form open and refresh the grid without changing entered values', async (stage, path, endpoint, item) => {
  mockPath = path
  await act(async () => root.render(<Form stage={stage} />))
  const input = host.querySelector('input')
  input.value = 'Keep this draft'
  expect(toast.info).not.toHaveBeenCalled()
  authenticatedRequest.mockResolvedValue(response([item]))
  await tick()
  expect(authenticatedRequest).toHaveBeenLastCalledWith(endpoint, expect.objectContaining({ cache: 'no-store', signal: expect.any(AbortSignal) }))
  expect(toast.info).toHaveBeenCalledWith(`New patient in ${stage} queue: 00009 - Next patient`, expect.objectContaining({ autoClose: 8000 }))
  expect(refresh).toHaveBeenCalledTimes(1)
  expect(host.querySelector('[role="dialog"]')).not.toBeNull()
  expect(host.querySelector('input')).toBe(input)
  expect(input.value).toBe('Keep this draft')
  await tick()
  expect(toast.info).toHaveBeenCalledTimes(1)
  await act(async () => host.querySelector('button').click())
  await tick()
  expect(toast.dismiss).not.toHaveBeenCalled()
})

test.each(cases)('%s: initial queue does not replay existing patients, and failed reads do not clear its baseline', async (stage, path, endpoint, item) => {
  mockPath = path
  authenticatedRequest.mockResolvedValue(response([item]))
  await act(async () => root.render(<Form stage={stage} />))
  expect(toast.info).not.toHaveBeenCalled()
  authenticatedRequest.mockRejectedValueOnce(new Error('Temporary failure'))
  await tick()
  authenticatedRequest.mockResolvedValue(response([item]))
  await tick()
  expect(toast.info).not.toHaveBeenCalled()
})

test('completed pharmacy prescriptions and paid bills do not count as new queue arrivals', async () => {
  mockPath = '/prescription-supplies'
  await act(async () => root.render(<WorkflowQueueNotifications />))
  authenticatedRequest.mockResolvedValue(response([{ key: 'prescription-old', canMoveToBilling: false }]))
  await tick()
  mockPath = '/billing'
  authenticatedRequest.mockResolvedValue(response([]))
  await act(async () => root.render(<WorkflowQueueNotifications />))
  authenticatedRequest.mockResolvedValue(response([{ billingId: 12, paymentStatus: 'Paid' }]))
  await tick()
  expect(toast.info).not.toHaveBeenCalled()
})

test('unrelated routes and unauthorized staff do not poll queues', async () => {
  mockPath = '/patients'
  await act(async () => root.render(<WorkflowQueueNotifications />))
  await tick()
  mockPath = '/billing'
  useAuthorization.mockReturnValue({ hasPermission: () => false, isLoading: false })
  await act(async () => root.render(<WorkflowQueueNotifications />))
  await tick()
  expect(authenticatedRequest).not.toHaveBeenCalled()
})
