import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import { useFetchData } from './Api'
import { authenticatedRequest } from './authenticatedRequest'

jest.mock('./authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))
let root, host, values
function Grid({ name = 'Patient', index = 0 }) {
  values[index] = useFetchData(name, 'GetAll')
  return null
}
beforeEach(() => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  values = []
  authenticatedRequest.mockReset()
  host = document.createElement('div')
  root = createRoot(host)
})
afterEach(async () => { await act(async () => root.unmount()) })
const result = rows => ({ ok: true, json: async () => rows })

test('simultaneous grids share a request and refresh does not hide existing rows', async () => {
  let release
  authenticatedRequest.mockImplementation(() => new Promise(resolve => { release = resolve }))
  await act(async () => root.render(<><Grid /><Grid index={1} /></>))
  expect(authenticatedRequest).toHaveBeenCalledTimes(1)
  expect(values[0].isLoading).toBe(true)
  await act(async () => release(result([{ patientId: 1 }])))
  expect(values[1].datalist).toEqual([{ patientId: 1 }])
  let refreshing
  await act(async () => { refreshing = values[0].fetchItems() })
  expect(values[0].isLoading).toBe(false)
  expect(values[0].datalist).toEqual([{ patientId: 1 }])
  await act(async () => { release(result([{ patientId: 2 }])); await refreshing })
  expect(values[0].datalist).toEqual([{ patientId: 2 }])
  expect(authenticatedRequest).toHaveBeenCalledTimes(2)
})

test('late responses cannot overwrite data after switching grids', async () => {
  let releasePatient
  authenticatedRequest.mockImplementation(path => path.startsWith('Patient')
    ? new Promise(resolve => { releasePatient = resolve })
    : Promise.resolve(result([{ stockId: 3 }])))
  await act(async () => root.render(<Grid />))
  await act(async () => root.render(<Grid name="Stock" />))
  await act(async () => releasePatient(result([{ patientId: 1 }])))
  expect(values[0].datalist).toEqual([{ stockId: 3 }])
})

test('explicit refresh after a write does not reuse an earlier pending read', async () => {
  let releaseOld
  authenticatedRequest.mockImplementationOnce(() => new Promise(resolve => { releaseOld = resolve }))
    .mockResolvedValueOnce(result([{ patientId: 2 }]))
  await act(async () => root.render(<Grid />))
  await act(async () => values[0].fetchItems())
  await act(async () => releaseOld(result([{ patientId: 1 }])))
  expect(values[0].datalist).toEqual([{ patientId: 2 }])
  expect(authenticatedRequest).toHaveBeenCalledTimes(2)
})
