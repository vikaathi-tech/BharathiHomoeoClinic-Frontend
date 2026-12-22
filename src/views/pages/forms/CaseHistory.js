import React from 'react'
import { CTab, CTabContent, CTabList, CTabPanel, CTabs } from '@coreui/react'
import Case from './Case'
import MensturalHistory from './MensturalHistory'
import ObstetricalHistory from './ObstetricalHistory'
import MentalGenerals from './MentalGenerals'
import PhysicalGenerals from './PhysicalGenarals'
import VisitHistoryTable from './VisitHistoryTable'

const CaseHistory = ({ value, updateSection, history = {}, readOnly = false, showMensturalHistory = false }) => (
  <CTabs defaultActiveItemKey={1}>
    <CTabList className="casehistory-tabs" variant="tabs" layout="justified">
      <CTab itemKey={1}>Case</CTab>
      {showMensturalHistory && <CTab itemKey={2}>Menstural History</CTab>}
      {showMensturalHistory && <CTab itemKey={3}>Obstetrical History</CTab>}
      <CTab itemKey={4}>Physical Generals</CTab>
      <CTab itemKey={5}>Mental Generals</CTab>
    </CTabList>
    <CTabContent>
      <CTabPanel className="py-3" itemKey={1}>{!readOnly && <Case value={value.caseHistory} onChange={(change) => updateSection('caseHistory', change)} />}<VisitHistoryTable collapsible={!readOnly} title="Previous Case History" columns={['Date', { key: 'PresentingIllness', label: 'Presenting Illness' }, { key: 'PastHistory', label: 'Past History' }, { key: 'FamilyHistory', label: 'Family History' }, { key: 'OccupationalHistory', label: 'Occupational History' }, ...(readOnly ? ['Actions'] : [])]} items={history.caseHistory || []} /></CTabPanel>
      {showMensturalHistory && <CTabPanel className="py-3" itemKey={2}>{!readOnly && <MensturalHistory value={value.mensturalHistory} onChange={(change) => updateSection('mensturalHistory', change)} />}<VisitHistoryTable collapsible={!readOnly} title="Previous Menstural History" columns={['Date', 'LMP', 'Duration', 'Flow', 'Clots', 'Cycle', 'Others']} items={history.mensturalHistory || []} /></CTabPanel>}
      {showMensturalHistory && <CTabPanel className="py-3" itemKey={3}>{!readOnly && <ObstetricalHistory value={value.obstetricalHistory} onChange={(change) => updateSection('obstetricalHistory', change)} />}<VisitHistoryTable collapsible={!readOnly} title="Previous Obstetrical History" columns={['Date', 'Description']} items={history.obstetricalHistory || []} /></CTabPanel>}
      <CTabPanel className="py-3" itemKey={4}>{!readOnly && <PhysicalGenerals value={value.physicalGenerals} caseHistoryValue={value.caseHistory} onChange={(change) => updateSection('physicalGenerals', change)} onCaseHistoryChange={(change) => updateSection('caseHistory', change)} />}<VisitHistoryTable collapsible={!readOnly} title="Previous Physical Generals" columns={['Date', 'Appetite', 'Thirst', 'Sleep', 'Stool', 'Urine', 'Sweat', 'Modalities', 'Desires', 'Aversions', 'Thermal', 'Others']} items={history.physicalGenerals || []} /></CTabPanel>
      <CTabPanel className="py-3" itemKey={5}>{!readOnly && <MentalGenerals value={value.mentalGenerals} onChange={(change) => updateSection('mentalGenerals', change)} />}<VisitHistoryTable collapsible={!readOnly} title="Previous Mental Generals" columns={['Date', 'Description']} items={history.mentalGenerals || []} /></CTabPanel>
    </CTabContent>
  </CTabs>
)

export default CaseHistory
