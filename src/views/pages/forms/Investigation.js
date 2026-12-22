import React, { useRef, useState } from 'react'
import { CButton, CForm, CFormLabel, CFormTextarea } from '@coreui/react'

const Investigation = ({ inputId = 'investigation', disabled = false, value = {}, onChange = () => {}, onUpload = async () => {} }) => {
  const fileInputRef = useRef(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')

  const uploadSelectedFile = async (event) => {
    const file = event.target.files?.[0]
    if (!file || isUploading) return
    setIsUploading(true)
    setUploadError('')
    try {
      await onUpload(file)
      event.target.value = ''
    } catch (error) {
      setUploadError(error.message || 'Unable to upload investigation attachment.')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <CForm>
      <div className="form-floating mb-3">
        <CFormTextarea id={inputId} placeholder="Investigation" style={{ height: '8rem' }} value={value.description || ''} onChange={(event) => onChange({ description: event.target.value })} />
        <CFormLabel htmlFor={inputId}>Investigation</CFormLabel>
      </div>
      <input
        ref={fileInputRef}
        type="file"
        className="d-none"
        accept="application/pdf,image/jpeg,image/png,image/webp"
        onChange={uploadSelectedFile}
      />
      <CButton type="button" color="primary" variant="outline" disabled={disabled || isUploading} onClick={() => fileInputRef.current?.click()}>
        {isUploading ? 'Uploading...' : 'Browse & Attach'}
      </CButton>
      <small className="d-block text-body-secondary mt-2">PDF, JPG, PNG, or WebP up to 10 MB.</small>
      {uploadError && <div className="alert alert-danger mt-3 mb-0" role="alert">{uploadError}</div>}
    </CForm>
  )
}

export default Investigation