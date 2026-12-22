import { authenticatedRequest as authorizedRequest } from '../../../authenticatedRequest'
import React, { useEffect, useId, useRef, useState } from 'react'
import CIcon from '@coreui/icons-react'
import { cilPencil, cilPlus, cilTrash } from '@coreui/icons'
import {
  CButton,
  CCol,
  CForm,
  CFormCheck,
  CFormInput,
  CFormSelect,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CRow,
} from '@coreui/react'
import config from '../../../Config.json'
import { useFetchData } from '../../../Api'
import { PostData } from '../../../ApiPost'
import PaginatedTable, { GridLoader } from './PaginatedTable'
import ModernDateInput from '../../../components/ModernDateInput'
import { apiValidationMessage, fieldValidationMessage } from '../../../formValidation'

const EntityCrudTable = ({ controller, title, idKey, fields, columns, className, fetchForEdit = false, renderRowActions, filterItems, hideDeleteAction = false, hideAddAction = false, payloadDefaults = {}, refreshInterval = 0, defaultSort, groupKey, groupColumns = [], sortGroupEntries, onCreate, canEdit = () => true }) => {
  const usesAlignedFormLayout = title === 'Patient' || title === 'Staff'
  const emptyForm = fields.reduce((values, field) => ({ ...values, [field.key]: field.defaultValue ?? '' }), {})
  const [expandedGroup, setExpandedGroup] = useState(null)
  const [visible, setVisible] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [deletingItem, setDeletingItem] = useState(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')
  const [requestData, setRequestData] = useState(emptyForm)
  const [submitError, setSubmitError] = useState('')
  const [fieldErrors, setFieldErrors] = useState({})
  const formId = useId()
  const formRef = useRef(null)
  const [isSaving, setIsSaving] = useState(false)
  const { datalist, isLoading, fetchError, fetchItems } = useFetchData(controller, 'GetAll')
  useEffect(() => {
    if (!refreshInterval) return undefined
    const interval = window.setInterval(() => fetchItems(true), refreshInterval)
    return () => window.clearInterval(interval)
  }, [refreshInterval, fetchItems])

  const openCreate = () => {
    setEditingId(null)
    setRequestData(emptyForm)
    setSubmitError('')
    setFieldErrors({})
    setVisible(true)
  }

  const openEdit = async (item) => {
    setSubmitError('')
    setFieldErrors({})
    setEditingId(item[idKey])
    let editItem = item
    if (fetchForEdit) {
      const response = await authorizedRequest(`${config.API_URL}/${controller}/GetById/${item[idKey]}`)
      if (!response.ok) throw new Error(`Unable to load ${title.toLowerCase()}`)
      editItem = await response.json()
    }
    setRequestData(fields.reduce((values, field) => ({
      ...values,
      [field.key]: editItem[field.key] ?? (field.type === 'multicheckbox' ? [] : ''),
    }), {}))
    setVisible(true)
  }

  const showSaveError = (message, validationErrors) => {
    const errors = {}
    for (const [path, messages] of Object.entries(validationErrors || {})) {
      const key = path.split('.').at(-1).toLowerCase()
      const field = fields.find((candidate) => candidate.key.toLowerCase() === key)
      if (!field || !messages?.length) continue
      const text = messages[0]
      errors[field.key] = /could not be converted|invalid json|supplied value is invalid/i.test(text)
        ? `Enter a valid value for ${field.label}.`
        : text.replace(new RegExp(`\\b${field.key}\\b`, 'gi'), field.label)
    }
    setFieldErrors(errors)
    setSubmitError(Object.keys(errors).length ? '' : message)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (isSaving) return

    const errors = {}
    for (const field of fields) {
      const input = formRef.current?.elements.namedItem(field.key)
      if (!input || input.disabled || input.readOnly) continue
      if (field.selectionMessage && !field.options.some((option) => String(option.value) === input.value)) {
        errors[field.key] = field.selectionMessage
      } else if (!input.validity.valid) {
        errors[field.key] = fieldValidationMessage(input, field.label)
      } else if (input.required && !input.value.trim()) {
        errors[field.key] = `${field.label} is required.`
      }
    }
    setFieldErrors(errors)
    setSubmitError('')
    const firstError = Object.keys(errors)[0]
    if (firstError) {
      formRef.current.elements.namedItem(firstError)?.focus()
      return
    }

    const payload = fields.reduce((values, field) => {
      const value = requestData[field.key]
      const isBlankOptionalValue = field.required === false
        && ['date', 'number', 'select-number'].includes(field.type)
        && (value === null || value === undefined || value === '')
      return {
        ...values,
        [field.key]: isBlankOptionalValue
          ? null
          : ['number', 'select-number'].includes(field.type) ? Number(value) : value,
      }
    }, { ...payloadDefaults })

    setIsSaving(true)
    setSubmitError('')
    try {
      if (editingId === null) {
        if (onCreate) await onCreate(payload)
        else await PostData(controller, `Add${title}`, payload)
      } else {
        const response = await authorizedRequest(
          `${config.API_URL}/${controller}/Update${title}/${editingId}`,
          { method: 'PUT', body: JSON.stringify(payload) },
        )
        if (!response.ok) {
          let message = `Unable to update ${title.toLowerCase()}.`
          try {
            const errorData = await response.json()
            showSaveError(apiValidationMessage(errorData, message), errorData.errors)
            return
          } catch {
            // Keep the user-friendly fallback when the server does not return JSON.
          }
          setSubmitError(message)
          return
        }
      }

      setVisible(false)
      await fetchItems()
    } catch (error) {
      showSaveError(error.message || `Unable to save ${title.toLowerCase()}.`, error.validationErrors)
    } finally {
      setIsSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deletingItem || isDeleting) return
    setIsDeleting(true)
    setDeleteError('')
    try {
      const response = await authorizedRequest(
        `${config.API_URL}/${controller}/Delete${title}/${deletingItem[idKey]}`,
        { method: 'DELETE' },
      )
      if (!response.ok) {
        let message = `Unable to delete ${title.toLowerCase()}.`
        try {
          const errorData = await response.json()
          message = errorData.message || errorData.detail || message
        } catch {
          // Keep the user-friendly fallback when the server does not return JSON.
        }
        setDeleteError(message)
        return
      }
      setDeletingItem(null)
      await fetchItems()
    } catch {
      setDeleteError(`Unable to delete ${title.toLowerCase()}. Please try again.`)
    } finally {
      setIsDeleting(false)
    }
  }

  const visibleItems = filterItems ? datalist.filter(filterItems) : datalist
  const renderActions = (item) => (
      <div className="d-flex gap-2">
        {renderRowActions?.(item, { refresh: fetchItems, request: authorizedRequest })}
        {canEdit(item) && <CButton color="primary" variant="ghost" size="sm" className="grid-edit-action" title={`Edit ${title}`} onClick={() => openEdit(item)}>
          <CIcon icon={cilPencil} />
        </CButton>}
        {!hideDeleteAction && (
        <CButton
          color="danger"
          variant="ghost"
          size="sm"
          className="grid-delete-action"
          title={`Delete ${title}`}
          onClick={() => {
            setDeleteError('')
            setDeletingItem(item)
          }}
        >
          <CIcon icon={cilTrash} />
        </CButton>
        )}
      </div>
  )

  const groups = new Map()
  visibleItems.forEach((item, index) => {
    const key = groupKey ? groupKey(item) : index
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(item)
  })
  const items = Array.from(groups, ([key, entries]) => ({
    ...(groupKey && { groupId: key }),
    ...(entries.length > 1 && { batchSearch: entries.flatMap((entry) => columns.map((column) => column.value(entry))).join(" ") }),
    ...columns.reduce((row, column) => ({
      ...row,
      [column.key]: entries.length === 1 || groupColumns.includes(column.key) ? column.value(entries[0]) : null,
    }), {}),
    actions: entries.length === 1 ? renderActions(entries[0]) : (
      <CButton size="sm" variant="outline" aria-expanded={expandedGroup === key}
        onClick={() => setExpandedGroup(expandedGroup === key ? null : key)}>
        {expandedGroup === key ? 'Hide' : 'View'} {entries.length} batches
      </CButton>
    ),
  }))

  const renderExpandedRow = (item) => {
    if (item.groupId !== expandedGroup || groups.get(item.groupId).length < 2) return null
    const entries = groups.get(item.groupId)
    const orderedEntries = sortGroupEntries ? [...entries].sort(sortGroupEntries) : entries
    return (
      <table className="table table-sm align-middle mb-0" aria-label={item.name + ' batches'}>
        <thead><tr>
          {columns.map((column) => <th key={column.key} scope="col">{column.label}</th>)}
          <th scope="col">Actions</th>
        </tr></thead>
        <tbody>{orderedEntries.map((entry) => (
          <tr key={entry[idKey]}>
            {columns.map((column) => <td key={column.key}>{column.value(entry)}</td>)}
            <td>{renderActions(entry)}</td>
          </tr>
        ))}</tbody>
      </table>
    )
  }

  const tableColumns = [
    ...columns.map(({ key, label }) => ({ key, label, _props: { scope: 'col' } })),
    {
      key: 'actions',
      label: (
        <div className="d-flex justify-content-between align-items-center">
          <span>Actions</span>
          {!hideAddAction && (
            <CButton
              color="success"
              variant="ghost"
              size="sm"
              className="grid-add-action"
              title={`Add ${title}`}
              aria-label={`Add ${title}`}
              onClick={openCreate}
            >
              <CIcon icon={cilPlus} />
            </CButton>
          )}
        </div>
      ),
      _props: { scope: 'col' },
    },
  ]

  return (
    <>
      {isLoading && <GridLoader />}
      {fetchError && <div className="text-danger">{fetchError}</div>}
      {!isLoading && !fetchError && (
        <PaginatedTable
          className={className}
          columns={tableColumns}
          items={items}
          gridTitle={title === 'Staff' ? 'Staff' : `${title}s`}
          defaultSort={defaultSort}
          {...(groupKey && { rowKey: "groupId", renderExpandedRow })}
        />
      )}

      <CModal visible={visible} onClose={() => setVisible(false)} size="lg" className={usesAlignedFormLayout ? 'patient-form-modal' : undefined} backdrop="static">
        <CModalHeader><CModalTitle>{editingId === null ? 'Add' : 'Edit'} {title}</CModalTitle></CModalHeader>
        <CModalBody>
          <CForm id={formId} ref={formRef} noValidate onSubmit={handleSubmit} className={usesAlignedFormLayout ? 'patient-form' : undefined}>
            <CRow className={usesAlignedFormLayout ? 'g-3 patient-form__grid' : undefined}>
              {fields.map((field) => {
                if (field.visible && !field.visible(requestData, editingId)) return null
                const options = field.options || (field.optionsFromItems ? field.optionsFromItems(datalist) : null)
                const error = fieldErrors[field.key]
                const inputProps = {
                  name: field.key,
                  'aria-invalid': error ? true : undefined,
                  'aria-describedby': error ? `${formId}-${field.key}-error` : undefined,
                }
                return (
                  <CCol md={field.width || 6} key={field.key} onChangeCapture={() => {
                    if (error) setFieldErrors((current) => ({ ...current, [field.key]: undefined }))
                  }}>
                    {field.render ? field.render(requestData, setRequestData, editingId) : field.type === 'multicheckbox' ? (
                      <fieldset className="permission-selector mb-3">
                        <div className="permission-selector__header">
                          <div>
                            <legend>{field.label}</legend>
                            <small>Choose the pages this role can access.</small>
                          </div>
                          <div className="permission-selector__actions">
                            <span>{(requestData[field.key] || []).length} of {options?.length || 0} selected</span>
                            <CButton
                              type="button"
                              color="primary"
                              variant="ghost"
                              size="sm"
                              onClick={() => setRequestData({
                                ...requestData,
                                [field.key]: options?.map((option) => option.value) || [],
                              })}
                            >
                              Select all
                            </CButton>
                            <CButton
                              type="button"
                              color="secondary"
                              variant="ghost"
                              size="sm"
                              onClick={() => setRequestData({ ...requestData, [field.key]: [] })}
                            >
                              Clear
                            </CButton>
                          </div>
                        </div>
                        <CRow className="g-2 permission-selector__grid">
                          {options?.map((option) => {
                            const selected = (requestData[field.key] || []).includes(option.value)
                            return (
                            <CCol sm={6} lg={4} key={option.value}>
                              <div className={`permission-selector__option${selected ? ' is-selected' : ''}`}>
                              <CFormCheck
                                className="permission-selector__check"
                                label={option.label}
                                checked={selected}
                                onChange={(event) => {
                                  const selected = requestData[field.key] || []
                                  setRequestData({
                                    ...requestData,
                                    [field.key]: event.target.checked
                                      ? [...selected, option.value]
                                      : selected.filter((value) => value !== option.value),
                                  })
                                }}
                              />
                              </div>
                            </CCol>
                            )
                          })}
                        </CRow>
                      </fieldset>
                    ) : field.type === 'checkbox' ? (
                      <CFormCheck
                        className="mb-3 mt-2"
                        label={field.label}
                        checked={Boolean(requestData[field.key])}
                        onChange={(event) => setRequestData({ ...requestData, [field.key]: event.target.checked })}
                      />
                    ) : field.type === 'date' ? (
                      <ModernDateInput
                        {...inputProps}
                        className="mb-3 entity-crud-date-field"
                        size="sm"
                        label={field.label}
                        value={requestData[field.key]}
                        onChange={(event) => setRequestData((current) => field.updateValue
                          ? field.updateValue(current, event.target.value)
                          : { ...current, [field.key]: event.target.value })}
                        required={field.required !== false}
                      />
                    ) : options ? (
                      <CFormSelect
                        {...inputProps}
                        className="mb-3"
                        size="sm"
                        floatingLabel={field.label}
                        value={requestData[field.key]}
                        onChange={(event) => setRequestData((current) => field.updateValue
                          ? field.updateValue(current, event.target.value)
                          : { ...current, [field.key]: event.target.value })}
                        required={field.required !== false}
                      >
                        <option value="">Select {field.label}</option>
                        {options.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </CFormSelect>
                    ) : (
                      <CFormInput
                        {...inputProps}
                        className="mb-3"
                        size="sm"
                        type={field.type || 'text'}
                        step={field.type === 'number' ? field.step ?? 'any' : undefined}
                        floatingLabel={field.label}
                        placeholder={field.label}
                        value={requestData[field.key]}
                        onChange={(event) => setRequestData((current) => field.updateValue
                          ? field.updateValue(current, event.target.value)
                          : { ...current, [field.key]: event.target.value })}
                        readOnly={typeof field.readOnly === 'function' ? field.readOnly(requestData) : Boolean(field.readOnly)}
                        required={field.required !== false}
                      />
                    )}
                    {error && <div id={inputProps['aria-describedby']} className="field-validation-message" role="alert">{error}</div>}
                  </CCol>
                )
              })}
            </CRow>
          </CForm>
          {submitError && <div className="alert alert-danger mb-0" role="alert">{submitError}</div>}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" disabled={isSaving} onClick={() => setVisible(false)}>Cancel</CButton>
          <CButton type="submit" form={formId} color="primary" disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Save'}
          </CButton>
        </CModalFooter>
      </CModal>

      <CModal visible={Boolean(deletingItem)} onClose={() => !isDeleting && setDeletingItem(null)} backdrop="static">
        <CModalHeader>
          <CModalTitle>Delete {title}</CModalTitle>
        </CModalHeader>
        <CModalBody>
          <p>Are you sure you want to delete this {title.toLowerCase()}? This action cannot be undone.</p>
          {deleteError && <div className="alert alert-danger mb-0" role="alert">{deleteError}</div>}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" disabled={isDeleting} onClick={() => setDeletingItem(null)}>
            Go Back
          </CButton>
          <CButton color="danger" disabled={isDeleting} onClick={confirmDelete}>
            {isDeleting ? 'Deleting...' : 'Confirm'}
          </CButton>
        </CModalFooter>
      </CModal>
    </>
  )
}

export default EntityCrudTable
