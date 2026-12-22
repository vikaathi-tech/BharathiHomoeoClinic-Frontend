import React, { act } from 'react'
import { createRoot } from 'react-dom/client'
import EntityCrudTable from './EntityCrudTable'
import Staff from './Staff'
import Users from './Users'
import { useFetchData } from '../../../Api'
jest.mock('../../../Api', () => ({ useFetchData: jest.fn() }))
jest.mock('../../../ApiPost', () => ({ PostData: jest.fn() }))
jest.mock('../../../authenticatedRequest', () => ({ authenticatedRequest: jest.fn() }))

test('scheduled grid refresh updates data and stops when the grid is closed', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  jest.useFakeTimers()
  const refresh = jest.fn()
  useFetchData.mockReturnValue({ datalist: [], isLoading: false, fetchItems: refresh })
  const host = document.createElement('div'); const root = createRoot(host)
  try {
    await act(async () => root.render(<EntityCrudTable controller="Appointment" title="Appointment" idKey="appointmentId" fields={[]} columns={[]} refreshInterval={10000} />))
    await act(async () => jest.advanceTimersByTime(10000))
    expect(refresh).toHaveBeenCalledTimes(1)
    await act(async () => root.unmount())
    await act(async () => jest.advanceTimersByTime(20000))
    expect(refresh).toHaveBeenCalledTimes(1)
  } finally { jest.useRealTimers() }
})

test('staff actions are available and the form explains missing lookup selections', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  useFetchData.mockImplementation((controller) => ({
    datalist: {
      Staff: [{ staffId: 1, firstName: 'Test', lastName: 'Staff' }],
      Designation: [{ designationId: 2, designationName: 'Doctor' }],
      Specialisation: [{ specializationId: 3, specializationName: 'General' }],
    }[controller] || [],
    isLoading: false,
    fetchItems: jest.fn(),
  }))
  const host = document.body.appendChild(document.createElement('div'))
  const root = createRoot(host)
  try {
    await act(async () => root.render(<Staff />))
    expect(host.textContent).toContain('Test Staff')
    expect(host.querySelector('[title="Edit Staff"]')).not.toBeNull()
    expect(host.querySelector('[title="Delete Staff"]')).not.toBeNull()
    await act(async () => host.querySelector('[aria-label="Add Staff"]').click())
    const save = [...document.querySelectorAll('button')].find((button) => button.textContent === 'Save')
    await act(async () => save.click())
    const fieldMessage = (name) => {
      const input = document.querySelector(`[name="${name}"]`)
      expect(input.getAttribute('aria-invalid')).toBe('true')
      return document.getElementById(input.getAttribute('aria-describedby')).textContent
    }
    expect(fieldMessage('firstName')).toBe('First Name is required.')
    expect(fieldMessage('dob')).toBe('Date of Birth is required.')
    expect(fieldMessage('designationId')).toBe('Select a designation for this staff member.')
    const designation = [...document.querySelectorAll('select')].find((select) => select.options[0]?.text === 'Select Designation')
    await act(async () => {
      designation.value = '2'
      designation.dispatchEvent(new Event('change', { bubbles: true }))
    })
    await act(async () => save.click())
    expect(designation.hasAttribute('aria-invalid')).toBe(false)
    expect(fieldMessage('specializationId')).toBe('Select a specialisation for this staff member.')
  } finally {
    await act(async () => root.unmount())
    host.remove()
  }
})

test('user rows, including Super Admin, have no edit or delete options', async () => {
  global.IS_REACT_ACT_ENVIRONMENT = true
  useFetchData.mockImplementation((controller, action) => ({
    datalist: action === 'GetAll' ? [{ id: 1, fullName: 'Test Administrator', role: 'Super Admin' }] : [],
    isLoading: false,
    fetchItems: jest.fn(),
  }))
  const host = document.createElement('div')
  const root = createRoot(host)
  try {
    await act(async () => root.render(<Users />))
    expect(host.textContent).toContain('Test Administrator')
    expect(host.querySelector('[title="Edit User"], [title="Delete User"]')).toBeNull()
    expect(host.querySelector('[aria-label="Add User"]')).not.toBeNull()
  } finally {
    await act(async () => root.unmount())
  }
})
