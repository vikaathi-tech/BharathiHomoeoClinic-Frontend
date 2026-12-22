import React, { useState } from 'react'
import { CAlert, CButton, CModal, CModalBody, CModalHeader, CModalTitle, useColorModes } from '@coreui/react'
import { PostData } from '../../ApiPost'
import { APP_THEME } from '../../themePreference'
import { authenticatedRequest } from '../../authenticatedRequest'
import { useAuthorization } from '../../AuthorizationContext'

export default function AccountSettings({ visible, onClose }) {
  const { hasPermission } = useAuthorization()
  const { colorMode, setColorMode } = useColorModes('coreui-free-react-admin-template-theme')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [backingUp, setBackingUp] = useState(false)
  const [backupMessage, setBackupMessage] = useState('')
  const [backupError, setBackupError] = useState('')
  const backupDatabase = async () => {
    if (backingUp) return
    setBackingUp(true); setBackupMessage(''); setBackupError('')
    try {
      const response = await authenticatedRequest('DatabaseBackup/Send', { method: 'POST' })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(data.message || 'Unable to send the database backup. Please retry.')
      setBackupMessage(data.message || 'Database backup ZIP sent to the configured email.')
    } catch (failure) { setBackupError(failure.message) }
    finally { setBackingUp(false) }
  }
  const changeTheme = async mode => {
    setSaving(true); setError('')
    try {
      await PostData('Login', 'UpdateAppTheme', { AppTheme: APP_THEME[mode] })
      setColorMode(mode)
    } catch (failure) { setError(failure.message) }
    finally { setSaving(false) }
  }
  return <CModal visible={visible} onClose={onClose} alignment="center">
    <CModalHeader><CModalTitle>Settings</CModalTitle></CModalHeader>
    <CModalBody>
      <p>Appearance</p>
      <div className="d-flex flex-wrap gap-2">
        {['light', 'dark', 'auto'].map(mode => <CButton key={mode} color={colorMode === mode ? 'success' : 'secondary'} disabled={saving} onClick={() => changeTheme(mode)}>{mode === 'auto' ? 'System' : mode[0].toUpperCase() + mode.slice(1)}</CButton>)}
      </div>
      {error && <CAlert color="danger" className="mt-3">{error}</CAlert>}
      {hasPermission?.('ADMIN.ACCESS') && <>
        <hr />
        <CButton color="primary" disabled={backingUp} onClick={backupDatabase}>{backingUp ? 'Backing up and sending…' : 'DB Backup'}</CButton>
        <p className="text-body-secondary small mt-2">Back up the database now and email the ZIP to the address configured in appsettings.</p>
        {backupMessage && <CAlert color="success" role="status">{backupMessage}</CAlert>}
        {backupError && <CAlert color="danger" role="alert">{backupError}</CAlert>}
      </>}
    </CModalBody>
  </CModal>
}
