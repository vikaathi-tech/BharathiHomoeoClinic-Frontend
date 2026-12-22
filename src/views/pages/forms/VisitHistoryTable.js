import React, { useEffect, useId, useState } from 'react'
import CIcon from '@coreui/icons-react'
import { cilChevronBottom, cilChevronTop } from '@coreui/icons'
import { CTable } from '@coreui/react'

const VisitHistoryTable = ({ title, columns, items = [], collapsible = true, openSignal }) => {
  const [isHistoryVisible, setIsHistoryVisible] = useState(!collapsible)
  const historyId = useId()
  const showHistory = !collapsible || isHistoryVisible

  useEffect(() => {
    if (openSignal !== undefined && openSignal !== null) setIsHistoryVisible(true)
  }, [openSignal])

  return (
    <div className="mt-4">
      {collapsible && (
        <button
          type="button"
          className="visit-history-toggle"
          aria-expanded={isHistoryVisible}
          aria-controls={historyId}
          onClick={() => setIsHistoryVisible((visible) => !visible)}
        >
          <span>{isHistoryVisible ? 'Hide History' : 'View History'}</span>
          <CIcon icon={isHistoryVisible ? cilChevronTop : cilChevronBottom} aria-hidden="true" />
        </button>
      )}
      {showHistory && (
        <div id={historyId} className={collapsible ? 'mt-3' : ''}>
          <h6 className="mb-3">{title}</h6>
          <CTable bordered responsive className="consultation-grid" columns={columns} items={items} />
          {!items.length && <div className="text-body-secondary small">No previous details available.</div>}
        </div>
      )}
    </div>
  )
}

export default VisitHistoryTable
