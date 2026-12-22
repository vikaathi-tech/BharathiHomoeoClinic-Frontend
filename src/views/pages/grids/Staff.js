import React from 'react'
import { useFetchData } from '../../../Api'
import EntityCrudTable from './EntityCrudTable'

const Staff = () => {
  const { datalist: genders } = useFetchData('Gender', 'GetAll')
  const { datalist: maritalStatuses } = useFetchData('MaritalStatus', 'GetAll')
  const { datalist: designations } = useFetchData('Designation', 'GetAll')
  const { datalist: specialisations } = useFetchData('Specialisation', 'GetAll')

  return <EntityCrudTable
    controller="Staff"
    title="Staff"
    idKey="staffId"
    columns={[
      { key: 'id', label: 'Staff ID', value: (item) => item.staffId },
      { key: 'name', label: 'Name', value: (item) => `${item.firstName} ${item.lastName}`.trim() },
      { key: 'gender', label: 'Gender', value: (item) => item.genderName || 'N/A' },
      { key: 'maritalStatus', label: 'Marital Status', value: (item) => item.maritalStatus || 'N/A' },
      { key: 'designation', label: 'Designation', value: (item) => item.designationName || 'N/A' },
      { key: 'specialisation', label: 'Specialisation', value: (item) => item.specializationName || 'N/A' },
      { key: 'contact', label: 'Contact', value: (item) => item.primaryContactNo },
    ]}
    fields={[
      { key: 'firstName', label: 'First Name' },
      { key: 'lastName', label: 'Last Name', required: false },
      { key: 'addressLine1', label: 'Address Line 1' },
      { key: 'addressLine2', label: 'Address Line 2', required: false },
      { key: 'pinCode', label: 'Pin Code', type: 'number', step: 1 },
      { key: 'dob', label: 'Date of Birth', type: 'date' },
      {
        key: 'genderId',
        label: 'Gender',
        type: 'number',
        options: genders.map((item) => ({ value: item.genderId, label: item.sex })),
      },
      { key: 'primaryContactNo', label: 'Primary Contact No' },
      { key: 'secondaryContactNumber', label: 'Secondary Contact No', required: false },
      {
        key: 'maritalStatusId',
        label: 'Marital Status',
        type: 'number',
        options: maritalStatuses.map((item) => ({ value: item.maritalStatusId, label: item.status })),
      },
      { key: 'educationQualification', label: 'Education Qualification' },
      { key: 'passOutYear', label: 'Pass Out Year', type: 'number', step: 1 },
      { key: 'certificateNo', label: 'Certificate No' },
      { key: 'yearOfExperience', label: 'Years of Experience', type: 'number', step: 1 },
      {
        key: 'designationId',
        label: 'Designation',
        type: 'number',
        selectionMessage: 'Select a designation for this staff member.',
        options: designations.map((item) => ({ value: item.designationId, label: item.designationName })),
      },
      {
        key: 'specializationId',
        label: 'Specialisation',
        type: 'number',
        selectionMessage: 'Select a specialisation for this staff member.',
        options: specialisations.map((item) => ({ value: item.specializationId, label: item.specializationName })),
      },
      { key: 'isDoctor', label: 'Is Doctor', type: 'checkbox', defaultValue: false, required: false },
    ]}
  />
}

export default Staff
