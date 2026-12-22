import React from 'react'
import EntityCrudTable from './EntityCrudTable'

const Specialisation = () => <EntityCrudTable
  controller="Specialisation"
  title="Specialisation"
  idKey="specializationId"
  columns={[{ key: 'name', label: 'Specialisation', value: (item) => item.specializationName }]}
  fields={[{ key: 'specializationName', label: 'Specialisation Name', width: 12 }]}
/>

export default Specialisation
