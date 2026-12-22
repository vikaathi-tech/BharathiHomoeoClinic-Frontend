import React from 'react'
import EntityCrudTable from './EntityCrudTable'
import { useFetchData } from '../../../Api'

const Users = () => {
  const { datalist: roles, isLoading } = useFetchData('User', 'GetRoles')
  if (isLoading) return <div className="text-body-secondary">Loading roles...</div>

  return <EntityCrudTable
  controller="User"
  title="User"
  idKey="id"
  canEdit={() => false}
  hideDeleteAction
  columns={[
    { key: 'name', label: 'Name', value: (item) => item.fullName },
    { key: 'email', label: 'Email', value: (item) => item.email },
    { key: 'userName', label: 'User Name', value: (item) => item.userName },
    { key: 'role', label: 'Role', value: (item) => item.role || 'N/A' },
  ]}
  fields={[
    { key: 'firstName', label: 'First Name' },
    { key: 'lastName', label: 'Last Name' },
    { key: 'email', label: 'Email', type: 'email' },
    { key: 'username', label: 'User Name' },
    { key: 'password', label: 'Password', type: 'password', required: false },
    {
      key: 'roleId', label: 'Role', type: 'select-number',
      options: roles.map((role) => ({ value: role.roleId, label: role.roleName })),
    },
  ]}
/>
}

export default Users
