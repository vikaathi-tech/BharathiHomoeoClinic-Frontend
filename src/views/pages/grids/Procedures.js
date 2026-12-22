import React from 'react'
import EntityCrudTable from './EntityCrudTable'

const Procedures = () => <EntityCrudTable
  controller="Procedure"
  title="Procedure"
  idKey="procedureId"
  columns={[
    { key: 'name', label: 'Procedure Name', value: (item) => item.procedureName },
    { key: 'fee', label: 'Procedure Fee', value: (item) => item.procedureFee },
    { key: 'description', label: 'Description', value: (item) => item.description },
  ]}
  fields={[
    { key: 'procedureName', label: 'Procedure Name', width: 4 },
    { key: 'procedureFee', label: 'Procedure Fee', type: 'number', width: 4 },
    { key: 'description', label: 'Description', width: 4 },
  ]}
/>

export default Procedures
