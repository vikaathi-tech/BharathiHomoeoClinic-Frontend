import React, { useRef } from 'react'
import CIcon from '@coreui/icons-react'
import { cilCalendar } from '@coreui/icons'
import { CFormInput, CFormLabel } from '@coreui/react'

const ModernDateInput = ({ id, label, className = '', size, required = false, ...props }) => {
  const inputRef = useRef(null)
  const inputId = id || `date-${props.name || label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`

  const openPicker = () => {
    if (typeof inputRef.current?.showPicker === 'function') {
      inputRef.current.showPicker()
    } else {
      inputRef.current?.focus()
    }
  }

  return (
    <div className={`modern-date-field ${className}`.trim()}>
      <CFormLabel htmlFor={inputId} className="modern-date-field__label">
        {label}{required && <span aria-hidden="true"> *</span>}
      </CFormLabel>
      <div className="modern-date-field__control">
        <CFormInput
          {...props}
          ref={inputRef}
          id={inputId}
          type="date"
          size={size}
          required={required}
          aria-label={label}
          onClick={openPicker}
        />
        <button
          type="button"
          className="modern-date-field__button"
          aria-label={`Open ${label} calendar`}
          onClick={openPicker}
          tabIndex={-1}
        >
          <CIcon icon={cilCalendar} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export default ModernDateInput
