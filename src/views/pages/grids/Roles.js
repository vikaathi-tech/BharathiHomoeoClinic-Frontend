import React from 'react'
import EntityCrudTable from './EntityCrudTable'
import { useFetchData } from '../../../Api'

const Roles = () => {
  const { datalist: permissions, isLoading } = useFetchData('Role', 'GetPermissions')
  if (isLoading) return <div className="text-body-secondary">Loading permissions...</div>

  return <EntityCrudTable
    controller="Role"
    title="Role"
    idKey="roleId"
    fetchForEdit
    columns={[
      { key: 'roleName', label: 'Role Name', value: (item) => item.roleName },
      { key: 'description', label: 'Description', value: (item) => item.description },
      { key: 'pages', label: 'Pages', value: (item) => item.permissionCodes?.length || 0 },
    ]}
    fields={[
      { key: 'roleName', label: 'Role Name' },
      { key: 'description', label: 'Description', required: false },
      {
        key: 'permissionIds', label: 'Allowed pages', type: 'multicheckbox', width: 12,
        defaultValue: [],
        options: permissions.map((permission) => ({
          value: permission.permissionId,
          label: permission.pageName,
        })),
      },
    ]}
  />
}

export default Roles
