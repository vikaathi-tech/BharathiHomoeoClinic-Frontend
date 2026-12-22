import React from 'react'
import EntityCrudTable from './EntityCrudTable'

const Designation = () => <EntityCrudTable
  controller="Designation"
  title="Designation"
  idKey="designationId"
  columns={[{ key: 'name', label: 'Designation', value: (item) => item.designationName }]}
  fields={[{ key: 'designationName', label: 'Designation Name', width: 12 }]}
/>

export default Designation
