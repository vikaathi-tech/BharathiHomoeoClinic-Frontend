import React from 'react'
import EntityCrudTable from './EntityCrudTable'

const Room = () => <EntityCrudTable
  controller="Room"
  title="Room"
  idKey="roomId"
  columns={[
    { key: 'roomNo', label: 'Room No', value: (item) => item.roomNo },
    { key: 'roomType', label: 'Room Type', value: (item) => item.roomType },
    { key: 'description', label: 'Description', value: (item) => item.description },
    { key: 'status', label: 'Status', value: (item) => item.isOccupied ? 'Occupied' : 'Available' },
  ]}
  fields={[
    { key: 'roomNo', label: 'Room No', type: 'number' },
    { key: 'roomType', label: 'Room Type' },
    { key: 'description', label: 'Description', required: false },
  ]}
/>

export default Room
