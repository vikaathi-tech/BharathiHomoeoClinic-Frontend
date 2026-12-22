import { authenticatedRequest } from '../../../authenticatedRequest'
import React, { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { lowStockItems } from '../../../lowStock'
import { stocksExpiringWithin60Days } from '../../../stockExpiry'
import CIcon from '@coreui/icons-react'
import { cilCheckAlt, cilPlus, cilX } from '@coreui/icons'
import {
  CButton,
  CFormInput,
  CFormSelect,
  CModal, CModalHeader, CModalTitle, CModalBody, CModalFooter,
  CTab,
  CTabContent,
  CTabList,
  CTabPanel,
  CTabs,
} from '@coreui/react'
import config from '../../../Config.json'
import { useFetchData } from '../../../Api'
import PaginatedTable, { GridLoader } from './PaginatedTable'

const formatDate = (value) => {
  if (!value) return ''
  const [year, month, day] = value.split('-')
  return `${day}-${month}-${year}`
}

const Stocks = () => {
  const [searchParams] = useSearchParams()
  const expiringOnly = searchParams.get('expiry') === '60'
  const lowStockOnly = searchParams.get('quantity') === 'low'
  const outOnly = searchParams.get('quantity') === 'out'
  const expiredOnly = searchParams.get('expiry') === 'expired'
  const availableOnly = searchParams.get('available') === '1'
  const { datalist, isLoading, fetchError, fetchItems } = useFetchData('Stock', 'GetAll')
  const { datalist: stockItems } = useFetchData('Stock', 'Items')
  const [creating, setCreating] = useState(false)
  const [medicineId, setMedicineId] = useState('')
  const [newQuantity, setNewQuantity] = useState('0')
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)
  const [modalError, setModalError] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [quantity, setQuantity] = useState('')
  const [savingId, setSavingId] = useState(null)
  const [saveError, setSaveError] = useState('')
  const invalidNewQuantity = newQuantity.trim() === '' || !Number.isInteger(Number(newQuantity))
    || Number(newQuantity) < 0 || Number(newQuantity) > 2147483647
  const invalidQuantity = !Number.isInteger(Number(quantity)) || Number(quantity) < 0

  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const liveStocks = useMemo(
    () => datalist.filter((item) => !item.expiryDate || item.expiryDate >= today),
    [datalist, today],
  )
  const expiredStocks = useMemo(
    () => datalist.filter((item) => item.expiryDate && item.expiryDate < today),
    [datalist, today],
  )

  const cancelEdit = () => {
    setEditingId(null)
    setQuantity('')
    setSaveError('')
  }

  const saveQuantity = async (stock) => {
    const parsedQuantity = Number(quantity)
    if (invalidQuantity) {
      setSaveError('Quantity must be a whole number of zero or more.')
      return
    }

    setSavingId(stock.stockId)
    setSaveError('')
    try {
      const url = `${config.API_URL}/Stock/UpdateStock/${stock.stockId}`
      const response = await authenticatedRequest(url, { method: 'PUT', body: JSON.stringify({ quantity: parsedQuantity }) })
      if (!response.ok) {
        let message = 'Unable to update stock quantity.'
        try {
          const error = await response.json()
          message = error.message || error.detail || message
        } catch {
          // Retain the readable fallback for non-JSON errors.
        }
        throw new Error(message)
      }
      cancelEdit()
      await fetchItems()
    } catch (error) {
      setSaveError(error.message || 'Unable to update stock quantity.')
    } finally {
      setSavingId(null)
    }
  }

  const mutateStock = async () => {
    if (busy) return
    const amount = Number(newQuantity)
    if (!deleting && (!medicineId || invalidNewQuantity)) {
      setModalError([
        !medicineId && 'Select a stock item.',
        invalidNewQuantity && 'Enter a whole quantity from 0 to 2,147,483,647.',
      ].filter(Boolean).join(' '))
      return
    }
    setBusy(true)
    setModalError('')
    try {
      const response = await authenticatedRequest(
        deleting ? `${config.API_URL}/Stock/DeleteStock/${deleting.stockId}` : `${config.API_URL}/Stock/AddStock`,
        deleting ? { method: 'DELETE' } : { method: 'POST', body: JSON.stringify({ medicineId: Number(medicineId), quantity: amount }) },
      )
      if (!response.ok) {
        const error = await response.json().catch(() => ({}))
        throw new Error(error.message || error.detail || 'Unable to save stock changes.')
      }
      setCreating(false)
      setDeleting(null)
      cancelEdit()
      await fetchItems()
    } catch (error) { setModalError(error.message || 'Unable to save stock changes.') }
    finally { setBusy(false) }
  }

  const columns = [
    { key: 'medicineName', label: 'Medicine', _props: { scope: 'col' } },
    { key: 'potency', label: 'Potency', _props: { scope: 'col' } },
    { key: 'type', label: 'Type', _props: { scope: 'col' } },
    { key: 'expiryDateDisplay', label: 'Expiry Date', _props: { scope: 'col' } },
    { key: 'quantityDisplay', label: 'Quantity', _props: { scope: 'col', className: 'text-center' } },
    {
      key: 'actions',
      label: (
        <div className="d-flex justify-content-between align-items-center">
          <span>Actions</span>
          <CButton color="success" variant="ghost" size="sm" className="grid-add-action" title="Add Stock" aria-label="Add Stock"
            onClick={() => { setCreating(true); setMedicineId(''); setNewQuantity('0'); setModalError('') }}>
            <CIcon icon={cilPlus} />
          </CButton>
        </div>
      ),
      _props: { scope: 'col' },
    },
  ]

  const makeRows = (stocks) => [...stocks].sort((left, right) =>
    Number(!left.expiryDate) - Number(!right.expiryDate) ||
    (left.expiryDate || '').localeCompare(right.expiryDate || '')
  ).map((stock) => {
    const isEditing = editingId === stock.stockId
    return {
      ...stock,
      expiryDateDisplay: formatDate(stock.expiryDate),
      quantityDisplay: isEditing ? (
        <CFormInput
          type="number"
          min="0"
          step="1"
          size="sm"
          className="stock-inline-quantity mx-auto text-center"
          aria-label={`Quantity for ${stock.medicineName}`}
          aria-invalid={Boolean(saveError && invalidQuantity)}
          value={quantity}
          autoFocus
          onChange={(event) => setQuantity(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') saveQuantity(stock)
            if (event.key === 'Escape') cancelEdit()
          }}
        />
      ) : (
        <button
          type="button"
          className="border-0 bg-transparent p-0 text-reset w-100 text-center"
          style={{ font: 'inherit', cursor: 'pointer' }}
          title="Edit quantity"
          aria-label={`Edit quantity for ${stock.medicineName}: ${stock.quantity}`}
          onClick={() => {
            setEditingId(stock.stockId)
            setQuantity(String(stock.quantity))
            setSaveError('')
          }}
        >
          {stock.quantity}
        </button>
      ),
      actions: isEditing ? (
        <div className="d-flex gap-1">
          <CButton color="success" variant="ghost" size="sm" title="Save quantity" disabled={savingId === stock.stockId} onClick={() => saveQuantity(stock)}>
            <CIcon icon={cilCheckAlt} />
          </CButton>
          <CButton color="secondary" variant="ghost" size="sm" title="Cancel edit" disabled={savingId === stock.stockId} onClick={cancelEdit}>
            <CIcon icon={cilX} />
          </CButton>
        </div>
      ) : <CButton color="danger" variant="ghost" size="sm" title="Delete stock" onClick={() => { setDeleting(stock); setModalError('') }}>Delete</CButton>,
    }
  })

  // Filtered destinations from dashboardenhancement.
  const filteredStock = expiringOnly ? stocksExpiringWithin60Days(datalist, now)
    : expiredOnly ? expiredStocks
      : outOnly ? liveStocks.filter((item) => Number(item.quantity) === 0)
        : lowStockOnly ? lowStockItems(availableOnly ? liveStocks : datalist)
          .filter((item) => !availableOnly || Number(item.quantity) > 0) : null
  const filteredTitle = expiringOnly ? 'Expiring within 60 days'
    : expiredOnly ? 'Expired Stocks' : outOnly ? 'Out-of-stock items' : 'Low-stock medicines'

  if (isLoading) return <GridLoader />
  if (fetchError) return <div className="text-danger">{fetchError}</div>

  return (
    <>
      {saveError && <div className="alert alert-danger py-2 mb-2" role="alert">{saveError}</div>}
      {filteredStock ? (
        <>
          <Link to="/stocks" className="btn btn-outline-secondary btn-sm mb-2">Show all stock</Link>
          <PaginatedTable
            columns={columns}
            items={makeRows(filteredStock)}
            gridTitle={filteredTitle}
          />
        </>
      ) : <CTabs defaultActiveItemKey="live" className="stock-page-tabs">
        <CTabList className="stock-tabs" variant="tabs">
          <CTab itemKey="live">Live ({liveStocks.length})</CTab>
          <CTab itemKey="expired">Expired ({expiredStocks.length})</CTab>
        </CTabList>
        <CTabContent>
          <CTabPanel itemKey="live" className="pt-2">
            <PaginatedTable columns={columns} items={makeRows(liveStocks)} gridTitle="Live Stocks" />
          </CTabPanel>
          <CTabPanel itemKey="expired" className="pt-2">
            <PaginatedTable columns={columns} items={makeRows(expiredStocks)} gridTitle="Expired Stocks" />
          </CTabPanel>
        </CTabContent>
      </CTabs>}
      <CModal visible={creating || Boolean(deleting)} backdrop="static" onClose={() => { if (!busy) { setCreating(false); setDeleting(null) } }}>
        <CModalHeader><CModalTitle>{deleting ? 'Delete Stock' : 'Add Stock'}</CModalTitle></CModalHeader>
        <CModalBody>
          {deleting ? <p>Delete the stock record for {deleting.medicineName} with quantity {deleting.quantity}?</p> : <>
            <CFormSelect label="Item" aria-label="Stock item" aria-invalid={Boolean(modalError && !medicineId)} value={medicineId} onChange={(event) => setMedicineId(event.target.value)} className="mb-3">
              <option value="">Select item</option>
              {stockItems.map((item) => <option key={item.medicineId} value={item.medicineId}>{item.medicineName} - {item.type}</option>)}
            </CFormSelect>
            <CFormInput label="Quantity" aria-label="New stock quantity" aria-invalid={Boolean(modalError && invalidNewQuantity)} type="number" min="0" max="2147483647" step="1" value={newQuantity} onChange={(event) => setNewQuantity(event.target.value)} />
          </>}
          {modalError && <div role="alert" className="alert alert-danger mt-3">{modalError}</div>}
        </CModalBody>
        <CModalFooter>
          <CButton color="secondary" disabled={busy} onClick={() => { setCreating(false); setDeleting(null) }}>Cancel</CButton>
          <CButton color={deleting ? 'danger' : 'primary'} disabled={busy} onClick={mutateStock}>{busy ? 'Saving...' : deleting ? 'Confirm Delete' : 'Save Stock'}</CButton>
        </CModalFooter>
      </CModal>
    </>
  )
}

export default Stocks

