import React, { useState } from 'react'
import { authenticatedRequest, clearSession } from '../../authenticatedRequest'
import { CAvatar, CDropdown, CDropdownDivider, CDropdownHeader, CDropdownItem, CDropdownMenu, CDropdownToggle } from '@coreui/react'
import { cilLockLocked, cilSettings, cilUser, cilChevronBottom } from '@coreui/icons'
import CIcon from '@coreui/icons-react'
import { useAuthorization } from '../../AuthorizationContext'
import AccountProfile, { accountInitials } from './AccountProfile'
import AccountSettings from './AccountSettings'

const AppHeaderDropdown = () => {
  const { account, photoUrl } = useAuthorization()
  const [dialog, setDialog] = useState(null)
  const accountName = `${account?.firstName || ''} ${account?.lastName || ''}`.trim()
  const handleLogout = async () => {
    try { await authenticatedRequest('Auth/Logout', { method: 'POST' }) }
    catch (error) { console.error(error) }
    finally { clearSession(); window.location.replace('/login') }
  }
  return <>
    <CDropdown variant="nav-item" className="app-header-profile-dropdown">
      <CDropdownToggle placement="bottom-end" className="app-header-profile" caret={false} aria-label="Account menu">
        <CAvatar src={photoUrl || undefined} size="md" className="app-header-avatar">{!photoUrl && accountInitials(account)}</CAvatar>
        <span className="app-header-profile-copy"><strong>{accountName || 'Account'}</strong><small>{account?.roleName || 'User'}</small></span>
        <CIcon icon={cilChevronBottom} className="app-header-profile-chevron" />
      </CDropdownToggle>
      <CDropdownMenu className="pt-0" placement="bottom-end">
        <CDropdownHeader className="bg-body-secondary fw-semibold mb-2">Account</CDropdownHeader>
        <CDropdownItem as="button" type="button" onClick={() => setDialog('profile')}><CIcon icon={cilUser} className="me-2" />Profile</CDropdownItem>
        <CDropdownItem as="button" type="button" onClick={() => setDialog('settings')}><CIcon icon={cilSettings} className="me-2" />Settings</CDropdownItem>
        <CDropdownDivider />
        <CDropdownItem as="button" type="button" onClick={handleLogout}><CIcon icon={cilLockLocked} className="me-2" />Logout</CDropdownItem>
      </CDropdownMenu>
    </CDropdown>
    <AccountProfile visible={dialog === 'profile'} onClose={() => setDialog(null)} />
    <AccountSettings visible={dialog === 'settings'} onClose={() => setDialog(null)} />
  </>
}
export default AppHeaderDropdown
