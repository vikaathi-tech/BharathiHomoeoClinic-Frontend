import React, { useEffect, useMemo, useState } from 'react'
import {
  CButton,
  CFormInput,
  CFormSelect,
  CModal,
  CModalBody,
  CModalFooter,
  CModalHeader,
  CModalTitle,
  CPagination,
  CPaginationItem,
  CSpinner,
  CTable,
  CTableHead,
  CTableBody,
  CTableRow,
  CTableHeaderCell,
  CTableDataCell,
} from '@coreui/react'

const ROW_OPTIONS = [5, 10, 25, 50, 100]
const CELL_TEXT_LIMIT = 45

export const GridLoader = () => (
  <div className="grid-loading-state" role="status" aria-live="polite">
    <CSpinner color="primary" className="grid-loading-spinner" />
    <span className="visually-hidden">Loading grid data</span>
  </div>
)

const cellText = (value) => value == null ? '' : typeof value !== 'object' ? String(value) : Array.isArray(value) ? value.map(cellText).join(' ') : React.isValidElement(value) ? cellText(value.props.children) : ''
const PaginatedTable = ({ items = [], columns, gridTitle = 'Records', className = 'data-grid', tableHeadProps, renderExpandedRow, rowKey = 'id', defaultSort = null, ...tableProps }) => {
  const [sort, setSort] = useState(defaultSort)
  const [searchText, setSearchText] = useState('')
  const [rowsPerPage, setRowsPerPage] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [expandedCell, setExpandedCell] = useState(null)
  const filteredItems = useMemo(() => {
    const query = searchText.trim().toLowerCase()
    if (!query) return items

    return items.filter((item) => Object.values(item).some((value) => (
      (typeof value === 'string' || typeof value === 'number')
      && String(value).toLowerCase().includes(query)
    )))
  }, [items, searchText])

  const pageCount = Math.max(1, Math.ceil(filteredItems.length / rowsPerPage))

  useEffect(() => {
    setCurrentPage((page) => Math.min(page, pageCount))
  }, [pageCount])

  const sortedItems = useMemo(() => {
    if (!sort) return filteredItems
    const column = columns.find(column => column.key === sort.key)
    const value = item => {
      const raw = column?.sortValue ? column.sortValue(item) : item._sortValues?.[sort.key] ?? cellText(item[sort.key])
      return typeof raw === 'string' && /^-?\d[\d,]*(\.\d+)?$/.test(raw.trim()) ? Number(raw.replace(/,/g, '')) : raw
    }
    return filteredItems.map((item, index) => ({ item, index })).sort((a, b) => {
      const left = value(a.item), right = value(b.item)
      const compared = typeof left === 'number' && typeof right === 'number' ? left - right : String(left ?? '').localeCompare(String(right ?? ''), undefined, { numeric: true, sensitivity: 'base' })
      return (sort.direction === 'desc' ? -compared : compared) || a.index - b.index
    }).map(entry => entry.item)
  }, [filteredItems, columns, sort])
  const sortableColumns = columns.map(column => {
    if (column.sortable === false || /action/i.test(column.key)) return column
    const active = sort?.key === column.key
    return { ...column, _props: { ...column._props, 'aria-sort': active ? sort.direction === 'asc' ? 'ascending' : 'descending' : 'none' },
      label: <button type="button" className="btn btn-link p-0 text-reset text-decoration-none fw-semibold" onClick={() => { setSort({ key: column.key, direction: active && sort.direction === 'asc' ? 'desc' : 'asc' }); setCurrentPage(1) }}>
        {column.label} <span aria-hidden="true">{active ? sort.direction === 'asc' ? '↑' : '↓' : '↕'}</span>
      </button> }
  })
  const visibleItems = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage
    return sortedItems.slice(start, start + rowsPerPage)
  }, [currentPage, sortedItems, rowsPerPage])

  const displayItems = useMemo(() => visibleItems.map((item) => {
    const displayItem = { ...item }
    columns.forEach((column) => {
      const value = item[column.key]
      if (typeof value !== 'string' || value.length <= CELL_TEXT_LIMIT) return

      displayItem[column.key] = (
        <div className="grid-truncated-cell">
          <span>{value.slice(0, CELL_TEXT_LIMIT)}...</span>
          <CButton
            color="link"
            size="sm"
            className="grid-read-more"
            onClick={() => setExpandedCell({
              title: typeof column.label === 'string' ? column.label : 'Details',
              value,
            })}
          >
            Read more
          </CButton>
        </div>
      )
    })
    return displayItem
  }), [columns, visibleItems])

  const pageNumbers = useMemo(() => {
    const start = Math.max(1, Math.min(currentPage - 2, pageCount - 4))
    return Array.from({ length: Math.min(5, pageCount) }, (_, index) => start + index)
  }, [currentPage, pageCount])

  const firstRow = filteredItems.length === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1
  const lastRow = Math.min(currentPage * rowsPerPage, filteredItems.length)

  return (
    <div className="grid-pagination-container">
      <div className="grid-search-toolbar">
        <div className="grid-search-label">
          <span>{gridTitle}</span>
          <small>{filteredItems.length} {searchText ? 'matching ' : ''}record{filteredItems.length === 1 ? '' : 's'}</small>
        </div>
        <div className="grid-search-field">
          <CFormInput
            type="search"
            size="sm"
            placeholder={`Search ${gridTitle.toLowerCase()}...`}
            aria-label="Search grid"
            value={searchText}
            onChange={(event) => {
              setSearchText(event.target.value)
              setCurrentPage(1)
            }}
          />
        </div>
      </div>
      <div className="grid-scroll-area">
        <CTable
          {...tableProps}
          className={className}
          columns={renderExpandedRow ? undefined : sortableColumns}
          items={renderExpandedRow ? undefined : displayItems}
          tableHeadProps={tableHeadProps}
          hover
          align="middle"
        >
          {renderExpandedRow && <>
            <CTableHead {...tableHeadProps}><CTableRow>
              {sortableColumns.map((column) => <CTableHeaderCell key={column.key} {...column._props}>{column.label}</CTableHeaderCell>)}
            </CTableRow></CTableHead>
            <CTableBody>{displayItems.map((item, index) => {
              const expanded = renderExpandedRow(visibleItems[index])
              return <React.Fragment key={item[rowKey] ?? index}>
                <CTableRow {...item._props}>
                  {columns.map((column) => <CTableDataCell key={column.key} {...item._cellProps?.[column.key]}>{item[column.key]}</CTableDataCell>)}
                </CTableRow>
                {expanded && <CTableRow className="grid-detail-row"><CTableDataCell colSpan={columns.length}>{expanded}</CTableDataCell></CTableRow>}
              </React.Fragment>
            })}</CTableBody>
          </>}
        </CTable>
        {filteredItems.length === 0 && (
          <div className="grid-empty-state" role="status">No Data</div>
        )}
      </div>

      <div className="grid-pagination-footer">
        <div className="d-flex align-items-center gap-2">
          <span className="grid-footer-label">Rows per page</span>
          <CFormSelect
            size="sm"
            className="grid-row-count"
            aria-label="Rows per page"
            value={rowsPerPage}
            onChange={(event) => {
              setRowsPerPage(Number(event.target.value))
              setCurrentPage(1)
            }}
          >
            {ROW_OPTIONS.map((count) => <option key={count} value={count}>{count}</option>)}
          </CFormSelect>
          <span className="grid-record-range">{firstRow}-{lastRow} of {filteredItems.length}</span>
        </div>

        <CPagination size="sm" className="mb-0" aria-label="Grid pages">
          <CPaginationItem
            disabled={currentPage === 1}
            onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
          >Previous</CPaginationItem>
          {pageNumbers.map((page) => (
            <CPaginationItem key={page} active={page === currentPage} onClick={() => setCurrentPage(page)}>
              {page}
            </CPaginationItem>
          ))}
          <CPaginationItem
            disabled={currentPage === pageCount}
            onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}
          >Next</CPaginationItem>
        </CPagination>
      </div>

      <CModal visible={Boolean(expandedCell)} onClose={() => setExpandedCell(null)} backdrop="static">
        <CModalHeader>
          <CModalTitle>{expandedCell?.title}</CModalTitle>
        </CModalHeader>
        <CModalBody className="grid-expanded-content">{expandedCell?.value}</CModalBody>
        <CModalFooter>
          <CButton color="secondary" onClick={() => setExpandedCell(null)}>Close</CButton>
        </CModalFooter>
      </CModal>
    </div>
  )
}

export default PaginatedTable
