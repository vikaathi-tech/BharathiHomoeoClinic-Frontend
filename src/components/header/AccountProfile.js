import React, { useRef, useState } from 'react'
import { CAlert, CAvatar, CButton, CFormInput, CModal, CModalBody, CModalHeader, CModalTitle, CSpinner } from '@coreui/react'
import { useAuthorization } from '../../AuthorizationContext'
import { authenticatedRequest } from '../../authenticatedRequest'

export const accountInitials = account => `${account?.firstName?.[0] || ''}${account?.lastName?.[0] || ''}`.toUpperCase() || 'U'

export default function AccountProfile({ visible, onClose }) {
  const { account, photoUrl, refreshProfile } = useAuthorization()
  const input = useRef(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const upload = async event => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || uploading) return
    setError(''); setSuccess('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError('Select a JPG, PNG or WebP photo, up to 2 MB.')
      return
    }
    setUploading(true)
    try {
      const body = new FormData()
      body.append('file', file)
      const response = await authenticatedRequest('Auth/profile/photo', { method: 'POST', body })
      if (!response.ok) {
        let message = 'Unable to upload photo. Please retry.'
        try { const data = await response.json(); message = data.message || data.detail || message } catch { /* Keep fallback. */ }
        throw new Error(message)
      }
      refreshProfile()
      setSuccess('Profile photo saved.')
    } catch (failure) { setError(failure.message) }
    finally { setUploading(false) }
  }
  return <CModal visible={visible} onClose={onClose} backdrop="static" alignment="center">
    <CModalHeader><CModalTitle>My Profile</CModalTitle></CModalHeader>
    <CModalBody>
      <div className="account-profile-card">
        <CAvatar src={photoUrl || undefined} className="account-profile-photo">{!photoUrl && accountInitials(account)}</CAvatar>
        <h2>{`${account?.firstName || ''} ${account?.lastName || ''}`.trim() || 'Account'}</h2>
        <p className="text-body-secondary">{account?.roleName || 'User'}</p>
        <CButton color="success" disabled={uploading} aria-busy={uploading} onClick={() => input.current?.click()}>
          {uploading ? <><CSpinner size="sm" className="me-2" />Uploading...</> : account?.hasPhoto ? 'Change Photo' : 'Add Photo'}
        </CButton>
        <CFormInput ref={input} type="file" accept="image/jpeg,image/png,image/webp" className="visually-hidden" aria-label="Profile photo" onChange={upload} disabled={uploading} />
        <small className="d-block mt-2 text-body-secondary">JPG, PNG or WebP · up to 2 MB</small>
      </div>
      {error && <CAlert color="danger" className="mt-3">{error}</CAlert>}
      {success && <CAlert color="success" className="mt-3">{success}</CAlert>}
      <dl className="account-profile-details">
        {[
          ['First name', account?.firstName], ['Last name', account?.lastName],
          ['Username', account?.userName], ['Email', account?.email],
          ['Role', account?.roleName], ['Account status', account?.isActive === false ? 'Inactive' : 'Active'],
        ].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || '—'}</dd></div>)}
      </dl>
    </CModalBody>
  </CModal>
}
