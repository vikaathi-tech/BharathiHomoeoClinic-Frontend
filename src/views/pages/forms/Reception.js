import React from 'react'
import { CTab, CTabContent, CTabList, CTabPanel, CTabs } from '@coreui/react'
import Patients from '../grids/Patient'

const Reception = () => {
  return (
    <CTabs defaultActiveItemKey="all" className="reception-tabs">
      <CTabList className="stock-tabs" variant="tabs">
        <CTab itemKey="all">All</CTab>
        <CTab itemKey="in-patient">In Patient</CTab>
      </CTabList>
      <CTabContent>
        <CTabPanel itemKey="all" className="pt-2"><Patients /></CTabPanel>
        <CTabPanel itemKey="in-patient" className="pt-2"><Patients admittedOnly /></CTabPanel>
      </CTabContent>
    </CTabs>
  )
}

export default Reception
