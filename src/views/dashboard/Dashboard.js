import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import CIcon from '@coreui/icons-react'
import {
  cilArrowRight, cilBriefcase, cilCalendar, cilChartLine, cilClock, cilCreditCard, cilList,
  cilMedicalCross, cilMoney, cilPeople, cilPlus, cilReload, cilWarning,
} from '@coreui/icons'
import {
  CBadge, CButton, CButtonGroup, CCard, CCardBody, CCardHeader, CCol, CRow, CSpinner, CTable, CTableBody,
  CTableDataCell, CTableHead, CTableHeaderCell, CTableRow,
} from '@coreui/react'
import { CChartBar } from '@coreui/react-chartjs'
import { getStyle } from '@coreui/utils'
import { useFetchData } from '../../Api'
import { useAuthorization } from '../../AuthorizationContext'
import { LOW_STOCK_ROUTE, lowStockItems } from '../../lowStock'
import { EXPIRING_STOCKS_ROUTE, stocksExpiringWithin60Days } from '../../stockExpiry'
import routes from '../../routes'
import { appointmentStatus, localDateKey, money, outstanding, received } from './dashboardData'
import './dashboardenhancement.scss'

const DashboardAnalytics = lazy(() => import('./DashboardAnalytics'))
const WAIT_MINUTES = 30

const REVENUE_RANGES = [
  { key: '7d', label: '7 Days', days: 7 },
  { key: '1m', label: '1 Month', days: 30 },
  { key: '6m', label: '6 Months', months: 6 },
  { key: '1y', label: '1 Year', months: 12 },
]


const visit = (item, id) => ({
  id, patient: item.patientName, patientId: item.patientId, token: item.tokenNumber,
})

const withWait = (record, timestamp, now) => {
  const time = timestamp ? new Date(timestamp).getTime() : NaN
  return { ...record, minutes: Number.isFinite(time) ? Math.max(0, Math.floor((now - time) / 60000)) : null }
}

const uniquePatients = (records) => [...new Map(records.map((item) => [item.patientId, item])).values()]
const available = (request) => !request.isLoading && !request.fetchError

function Panel({ title, subtitle, action, children, className = '', bodyClassName }) {
  return <CCard className={'dashboard-card ' + className}>
    <CCardHeader className="dashboard-card-header">
      <div><strong>{title}</strong>{subtitle && <small>{subtitle}</small>}</div>{action}
    </CCardHeader>
    <CCardBody className={bodyClassName}>{children}</CCardBody>
  </CCard>
}

function Loading({ label }) {
  return <CSpinner as="span" size="sm" className="dash-loading-spinner" role="status" aria-label={label} />
}

const Dashboard = () => {
  const navigate = useNavigate()
  const { hasPermission } = useAuthorization()
  const canAccess = (path) => {
    const route = routes.find((item) => item.path === path)
    return Boolean(route && hasPermission(route.permission))
  }
  const canReception = canAccess('/reception')
  const canConsult = canAccess('/tokens')
  const canVitals = canAccess('/vitals')
  const canBook = canAccess('/appointment')
  const canBill = canAccess('/billing')
  const canStock = canAccess('/stocks')
  const canPharmacy = canAccess('/prescription-supplies')
  const canViewHistory = canAccess('/case-history')
  const tokens = useFetchData('Token', 'GetOpen', canReception || canConsult)
  const vitals = useFetchData('Token', 'GetVitalsQueue', canVitals && !(canReception || canConsult))
  const appointments = useFetchData('Appointment', 'GetAll', canBook)
  const billing = useFetchData('Billing', 'GetAll', canBill)
  const stocks = useFetchData('Stock', 'GetAll', canStock)
  const pharmacy = useFetchData('PharmacySupply', 'GetPrescriptions', canPharmacy)
  const followUps = useFetchData('CaseHistory', 'UpcomingFollowUpCount', canViewHistory)
  const [isRefreshing, setRefreshing] = useState(false)
  const [stageId, setStageId] = useState(null)
  const [queuePage, setQueuePage] = useState(0)
  const [revenueRange, setRevenueRange] = useState('7d')
  const refreshLock = useRef(false)
  const queuedRefresh = useRef(false)
  const queueTitle = useRef(null)

  const fetchTokens = tokens.fetchItems
  const fetchVitals = vitals.fetchItems
  const fetchAppointments = appointments.fetchItems
  const fetchBilling = billing.fetchItems
  const fetchStocks = stocks.fetchItems
  const fetchPharmacy = pharmacy.fetchItems
  const fetchFollowUps = followUps.fetchItems
  const refresh = useCallback(async (includeAll = false, fromMutation = false) => {
    if (document.hidden) return
    if (refreshLock.current) {
      if (fromMutation) queuedRefresh.current = true
      return
    }
    refreshLock.current = true
    setRefreshing(true)
    try {
      do {
        queuedRefresh.current = false
        await Promise.allSettled([
          fetchTokens(), fetchVitals(),
          ...(includeAll ? [fetchAppointments(), fetchBilling(), fetchStocks(), fetchPharmacy(), fetchFollowUps()] : []),
        ])
        includeAll = true
      } while (queuedRefresh.current && !document.hidden)
    } finally {
      refreshLock.current = false
      setRefreshing(false)
    }
  }, [fetchTokens, fetchVitals, fetchAppointments, fetchBilling, fetchStocks, fetchPharmacy, fetchFollowUps])

  useEffect(() => {
    const handleFocus = () => refresh(true)
    const handleMutation = () => refresh(true, true)
    const queueTimer = window.setInterval(() => refresh(), 20000)
    const overviewTimer = window.setInterval(() => refresh(true), 90000)
    window.addEventListener('focus', handleFocus)
    window.addEventListener('clinicDataChanged', handleMutation)
    document.addEventListener('visibilitychange', handleFocus)
    return () => {
      window.clearInterval(queueTimer)
      window.clearInterval(overviewTimer)
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('clinicDataChanged', handleMutation)
      document.removeEventListener('visibilitychange', handleFocus)
    }
  }, [refresh])

  const now = new Date()
  const today = localDateKey(now)
  const tokenRows = (filter) => tokens.datalist.filter(filter).map((item) =>
    withWait(visit(item, item.tokenId), item.createdAt, now))
  const due = billing.datalist.filter((item) => outstanding(item) > 0)
  const totalDue = due.reduce((sum, item) => sum + outstanding(item), 0)
  const todayRevenue = billing.datalist.filter((item) => localDateKey(item.billingDate) === today)
    .reduce((sum, item) => sum + received(item), 0)
  const todayAppointments = appointments.datalist.filter((item) => item.appointmentDate === today)
    .sort((a, b) => String(a.appointmentTime).localeCompare(String(b.appointmentTime)))
  const vitalsRequest = canReception || canConsult ? tokens : vitals
  const stages = [
    { id: 'reception', label: 'Reception', icon: cilList, tone: 'primary', route: '/reception',
      enabled: canReception, request: tokens, rows: tokenRows((item) =>
        item.isActive && !item.vitalQueue && !item.consultationQueue && !item.pharmacyQueue && !item.billingQueue) },
    { id: 'vitals', label: 'Waiting for vitals', icon: cilMedicalCross, tone: 'info', route: '/vitals',
      enabled: canVitals, request: vitalsRequest, timed: true, rows: vitalsRequest === tokens
        ? tokenRows((item) => item.isActive && item.vitalQueue)
        : vitals.datalist.map((item) => withWait(visit(item, item.tokenId), item.createdAt, now)) },
    { id: 'consultation', label: 'Waiting for consultation', icon: cilPeople, tone: 'purple',
      route: canConsult ? '/tokens' : '/reception', enabled: canConsult || canReception, request: tokens, timed: true,
      rows: tokenRows((item) => item.isActive && item.consultationQueue && !item.pharmacyQueue && !item.billingQueue) },
    { id: 'pharmacy', label: 'Pharmacy', icon: cilBriefcase, tone: 'success', route: '/prescription-supplies',
      enabled: canPharmacy, request: pharmacy, rows: uniquePatients(pharmacy.datalist.filter((item) => item.canMoveToBilling)
        .map((item) => withWait(visit(item, item.key), item.date, now))) },
    { id: 'billing', label: 'Billing', icon: cilCreditCard, tone: 'warning', route: '/billing',
      enabled: canBill, request: billing, rows: uniquePatients(billing.datalist.filter((item) => item.paymentStatus === 'Pending')
        .map((item) => visit(item, item.billingId))) },
  ].filter((stage) => stage.enabled).map((stage) => ({
    ...stage,
    delayed: stage.timed ? stage.rows.filter((item) => item.minutes != null && item.minutes >= WAIT_MINUTES).length : 0,
  }))
  const chosenStage = stages.find((stage) => stage.id === stageId)
  const visibleStages = chosenStage ? [chosenStage] : stages
  const queue = visibleStages.filter((stage) => available(stage.request)).flatMap((stage) =>
    stage.rows.map((item) => ({ ...item, stage }))).sort((a, b) => (b.minutes ?? -1) - (a.minutes ?? -1))
  const activeCount = new Set(stages.filter((stage) => available(stage.request))
    .flatMap((stage) => stage.rows.map((item) => item.patientId))).size
  const page = Math.min(queuePage, Math.max(0, Math.ceil(queue.length / 8) - 1))
  const showStage = (id) => {
    setStageId(id)
    setQueuePage(0)
    queueTitle.current?.focus()
  }
  const activeStocks = stocks.datalist.filter((item) => !item.expiryDate || item.expiryDate >= today)
  const expiring = stocksExpiringWithin60Days(stocks.datalist, now).length
  const emptyStocks = activeStocks.filter((item) => Number(item.quantity) === 0).length
  const lowStocks = lowStockItems(activeStocks).filter((item) => Number(item.quantity) > 0).length
  const billingRecords = billing.datalist
  const revenueSeries = useMemo(() => {
    const selectedRange = REVENUE_RANGES.find((range) => range.key === revenueRange) || REVENUE_RANGES[0]
    if (selectedRange.days) {
      return Array.from({ length: selectedRange.days }, (_, index) => {
        const date = new Date()
        date.setDate(date.getDate() - (selectedRange.days - 1 - index))
        const key = localDateKey(date)
        return {
          key,
          label: date.toLocaleDateString('en-IN', selectedRange.days > 7
            ? { day: 'numeric', month: 'short' }
            : { weekday: 'short' }),
          value: billingRecords
            .filter((item) => localDateKey(item.billingDate) === key)
            .reduce((sum, item) => sum + Number(item.amountReceived || 0), 0),
        }
      })
    }

    return Array.from({ length: selectedRange.months }, (_, index) => {
      const date = new Date()
      date.setDate(1)
      date.setMonth(date.getMonth() - (selectedRange.months - 1 - index))
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
      return {
        key,
        label: date.toLocaleDateString('en-IN', { month: 'short', year: selectedRange.months > 6 ? '2-digit' : undefined }),
        value: billingRecords
          .filter((item) => localDateKey(item.billingDate).startsWith(key))
          .reduce((sum, item) => sum + Number(item.amountReceived || 0), 0),
      }
    })
  }, [billingRecords, revenueRange])

  const requests = [
    [canReception || canConsult, 'Tokens', tokens], [canVitals && vitalsRequest === vitals, 'Vitals', vitals],
    [canBook, 'Appointments', appointments], [canBill, 'Billing', billing],
    [canStock, 'Stock', stocks], [canPharmacy, 'Pharmacy', pharmacy],
    [canViewHistory, 'Follow-ups', followUps],
  ].filter(([enabled]) => enabled)
  const failures = requests.filter(([, , request]) => request.fetchError)
  const loading = requests.some(([, , request]) => request.isLoading)

  const metrics = [
    { enabled: canBook, request: appointments, label: 'Today’s appointments', value: todayAppointments.length,
      icon: cilCalendar, tone: 'primary', route: '/appointment' },
    { enabled: canBill, request: billing, label: 'Today’s revenue', value: money(todayRevenue),
      icon: cilMoney, tone: 'success', route: '/billing' },
    { enabled: canBill, request: billing, label: 'Outstanding amount', value: money(totalDue),
      icon: cilChartLine, tone: 'danger', route: '/billing' },
    { enabled: canStock, request: stocks, label: 'Low-stock medicines', value: lowStocks,
      icon: cilWarning, tone: 'danger', route: LOW_STOCK_ROUTE + '&available=1', critical: true },
    { enabled: canStock, request: stocks, label: 'Out-of-stock items', value: emptyStocks,
      icon: cilWarning, tone: 'danger', route: '/stocks?quantity=out', critical: true },
    { enabled: canStock, request: stocks, label: 'Expiring within 60 days', value: expiring,
      icon: cilClock, tone: 'warning', route: EXPIRING_STOCKS_ROUTE },
    { enabled: canViewHistory, label: 'Patient History', value: 'View history',
      icon: cilList, tone: 'primary', route: '/case-history' },
    { enabled: canViewHistory, request: followUps, label: 'Upcoming follow-ups in the next 3 days',
      value: followUps.datalist.count, icon: cilCalendar, tone: 'info', route: '/case-history' },
  ].filter((metric) => metric.enabled)
  const actions = [
    { label: 'Register Patient', route: '/patients', icon: cilPlus, tone: 'primary' },
    { label: 'Issue Token', route: '/patients', icon: cilList, tone: 'success' },
    { label: 'Book Appointment', route: '/appointment', icon: cilCalendar, tone: 'info' },
    { label: 'Enter Vitals', route: '/vitals', icon: cilMedicalCross, tone: 'warning' },
    { label: 'Generate Bill', route: '/billing', icon: cilCreditCard, tone: 'purple' },
  ].filter((action) => canAccess(action.route))
  const link = (label, route) => <CButton color="link" size="sm" onClick={() => navigate(route)}>{label}</CButton>

  return <div className="clinic-dashboard dashboardenhancement">
    <div className="dashboard-heading">
      <div className="dashboard-heading-summary">
        <span className="dashboard-eyebrow">Clinic overview</span>
        <div className="dashboard-greeting-row">
          <div className="dashboard-greeting">
            <h2>Good day</h2>
            {stages.length > 0 && !loading && <p>{activeCount} {activeCount === 1 ? 'patient' : 'patients'} in available queues</p>}
          </div>
          <p className="dashboard-greeting-date">{now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>
      </div>
      {requests.length > 0 && <div className="dashboard-live-indicator"><span aria-hidden="true" />
        {isRefreshing ? 'Refreshing' : failures.length ? 'Some feeds unavailable' : loading ? 'Loading operations' : 'Live operations'}
        <CIcon icon={cilReload} className={'dashboard-refresh-loader' + (isRefreshing ? ' is-refreshing' : '')} aria-hidden="true" />
      </div>}
    </div>
    {failures.length > 0 && <div className="alert alert-warning py-2" role="status">
      Could not load {failures.map(([, name]) => name).join(', ')}. The dashboard will retry automatically.
    </div>}

    {metrics.length > 0 && <CRow className="g-3 dashboard-metrics">
      {metrics.map((metric) => <CCol xs={12} sm={6} xl={3} key={metric.label}>
        <button type="button" onClick={() => navigate(metric.route)}
          className={'dashboard-metric dashboard-tone-' + metric.tone + (metric.critical ? ' dash-metric-critical' : '')}>
          <span className="dashboard-metric__icon"><CIcon icon={metric.icon} /></span>
          <span className="dashboard-metric__content"><small>{metric.label}</small><strong>
            {metric.request?.isLoading ? <Loading label={`Loading ${metric.label}`} />
              : metric.request?.fetchError ? 'Unavailable' : metric.value}
          </strong></span><CIcon icon={cilArrowRight} className="dashboard-metric__arrow" />
        </button>
      </CCol>)}
    </CRow>}

    {stages.length > 0 && <Panel title="Patient journey" subtitle="Select a stage to see its queue">
      <ol className="dash-pipeline">
        {stages.map((stage) => {
          const measured = stage.timed ? stage.rows.filter((item) => item.minutes != null) : []
          const average = measured.length ? Math.round(measured.reduce((sum, item) => sum + item.minutes, 0) / measured.length) : null
          return <li key={stage.id}>
            <button type="button" className={'dash-stage dashboard-tone-' + stage.tone}
              aria-pressed={stageId === stage.id} aria-controls="dashboard-live-queue"
              onClick={() => showStage(stageId === stage.id ? null : stage.id)}>
              <span className="dashboard-metric__icon"><CIcon icon={stage.icon} /></span>
              <strong>{stage.label}</strong>
              {stage.request.isLoading ? <Loading label={`Loading ${stage.label}`} /> : stage.request.fetchError
                ? <small>Unavailable</small> : <>
                  <span className="dash-stage-count">{stage.rows.length}</span>
                  {average != null && <small>{average} min avg. since token issue</small>}
                  {stage.delayed > 0 && <CBadge color="warning" className="text-dark">{stage.delayed} delayed</CBadge>}
                </>}
            </button>
          </li>
        })}
      </ol>
    </Panel>}

    {(stages.length > 0 || actions.length > 0) && <CRow className="g-3">
      {stages.length > 0 && <CCol xl={actions.length > 0 ? 8 : 12} id="dashboard-live-queue">
        <Panel title={<span tabIndex={-1} ref={queueTitle}>{chosenStage?.label || 'Live patient queue'}</span>}
          className="h-100" bodyClassName="p-0 dashboard-table-wrap"
          subtitle={queue.length ? queue.length + ' queue entries' : null}
          action={chosenStage && <CButton color="link" size="sm" onClick={() => showStage(null)}>Show all stages</CButton>}>
          {queue.length > 0 ? <>
            <CTable hover responsive align="middle" className="dashboard-table mb-0">
              <CTableHead><CTableRow>
                <CTableHeaderCell scope="col">Token</CTableHeaderCell><CTableHeaderCell scope="col">Patient</CTableHeaderCell>
                <CTableHeaderCell scope="col">Stage</CTableHeaderCell>
                <CTableHeaderCell scope="col">Since token issue</CTableHeaderCell><CTableHeaderCell scope="col">Action</CTableHeaderCell>
              </CTableRow></CTableHead>
              <CTableBody>{queue.slice(page * 8, page * 8 + 8).map(({ id, patient, patientId, token, minutes, stage }) => (
                <CTableRow key={stage.id + '-' + id}>
                  <CTableDataCell><span className="dashboard-token">{token ?? '—'}</span></CTableDataCell>
                  <CTableDataCell><strong>{patient || 'Unknown patient'}</strong><small>OP {String(patientId || 0).padStart(5, '0')}</small></CTableDataCell>
                  <CTableDataCell><CBadge color={stage.tone === 'purple' ? 'primary' : stage.tone} shape="rounded-pill">{stage.label}</CBadge></CTableDataCell>
                  <CTableDataCell>{!stage.timed || minutes == null ? '—' : minutes + ' min'}</CTableDataCell>
                  <CTableDataCell>{link('Open', stage.route)}</CTableDataCell>
                </CTableRow>
              ))}</CTableBody>
            </CTable>
            {queue.length > 8 && <div className="dash-chart-actions p-2">
              <CButton size="sm" color="secondary" variant="outline" disabled={page === 0} onClick={() => setQueuePage(page - 1)}>Previous</CButton>
              <CButton size="sm" color="secondary" variant="outline" disabled={(page + 1) * 8 >= queue.length} onClick={() => setQueuePage(page + 1)}>Next</CButton>
            </div>}
          </> : visibleStages.some((stage) => stage.request.isLoading) ? <div className="p-3"><Loading label="Loading queues" /></div>
            : <div className="dashboard-empty">{visibleStages.some((stage) => stage.request.fetchError)
              ? 'No entries in the available queues.' : 'No patients in this queue.'}
              {chosenStage ? link('Open ' + chosenStage.label.toLowerCase(), chosenStage.route)
                : canAccess('/patients') && link('Register Patient', '/patients')}
            </div>}
        </Panel>
      </CCol>}
      {actions.length > 0 && <CCol xl={stages.length > 0 ? 4 : 12}>
        <Panel title="Quick actions" subtitle="Common clinic workflows" className="h-100" bodyClassName="dashboard-quick-actions">
          {actions.map((action) => (
            <button type="button" key={action.label} className={'dashboard-quick-action dashboard-tone-' + action.tone}
              onClick={() => navigate(action.route)}>
              <span><CIcon icon={action.icon} /></span><strong>{action.label}</strong><CIcon icon={cilArrowRight} />
            </button>
          ))}
        </Panel>
      </CCol>}
    </CRow>}

      {(canBill || canBook) && <CRow className="g-3">
        {canBill && <CCol lg={canBook ? 7 : 12}>
          <CCard className="dashboard-card h-100">
            <CCardHeader className="dashboard-card-header dashboard-revenue-header">
              <div><strong>Revenue overview</strong><small>Payments received in the selected period</small></div>
              <div className="dashboard-revenue-controls">
                <strong>{money(revenueSeries.reduce((sum, period) => sum + period.value, 0))}</strong>
                <CButtonGroup size="sm" aria-label="Revenue period">
                  {REVENUE_RANGES.map((range) => (
                    <CButton key={range.key} color="primary" variant="outline" active={revenueRange === range.key} onClick={() => setRevenueRange(range.key)}>
                      {range.label}
                    </CButton>
                  ))}
                </CButtonGroup>
              </div>
            </CCardHeader>
            <CCardBody>
              {billing.isLoading ? <Loading label="Loading revenue" /> : billing.fetchError
                ? <div className="dashboard-empty">Revenue is temporarily unavailable.</div> : <CChartBar
                height={220}
                data={{ labels: revenueSeries.map((period) => period.label), datasets: [{ label: 'Revenue', data: revenueSeries.map((period) => period.value), backgroundColor: 'rgba(46, 184, 92, .72)', borderRadius: 6, maxBarThickness: revenueRange === '1m' ? 20 : 42 }] }}
                options={{ maintainAspectRatio: false, plugins: { legend: { display: false }, tooltip: { callbacks: { label: (context) => money(context.raw) } } }, scales: { x: { grid: { display: false }, ticks: { color: getStyle('--cui-secondary-color') } }, y: { beginAtZero: true, grid: { color: getStyle('--cui-border-color-translucent') }, ticks: { color: getStyle('--cui-secondary-color'), callback: (value) => `₹${value}` } } } }}
              />}
            </CCardBody>
          </CCard>
        </CCol>}

        {canBook && <CCol lg={canBill ? 5 : 12}>
          <CCard className="dashboard-card h-100">
            <CCardHeader className="dashboard-card-header"><div><strong>Today’s appointments</strong><small>Upcoming and active bookings</small></div><CButton color="link" size="sm" onClick={() => navigate('/appointment')}>View all</CButton></CCardHeader>
            <CCardBody className="dashboard-appointments">
              {todayAppointments.slice(0, 6).map((appointment) => (
                <div className="dashboard-appointment" key={appointment.appointmentId}>
                  <div className="dashboard-appointment__time">{appointment.appointmentTime || '—'}</div>
                  <div><strong>{appointment.patientName}</strong><small>{appointment.doctorName || 'Doctor not assigned'}</small></div>
                  <CBadge color={appointment.isClosed ? 'success' : appointment.isTokenActive ? 'info' : 'warning'} shape="rounded-pill">
                    {appointmentStatus(appointment)}
                  </CBadge>
                </div>
              ))}
              {!todayAppointments.length && (appointments.isLoading ? <Loading label="Loading appointments" /> : appointments.fetchError ? <div className="dashboard-empty">Appointments are temporarily unavailable.</div> : <div className="dashboard-empty">No appointments booked for today.</div>)}
            </CCardBody>
          </CCard>
        </CCol>}
      </CRow>}

    {(canBook || canBill) && <Suspense fallback={<Loading label="Loading clinic performance" />}>
        {(canBook && available(appointments)) || (canBill && available(billing))
          ? <DashboardAnalytics today={today} navigate={navigate}
              appointments={canBook && available(appointments) ? appointments.datalist : null}
              billings={canBill && available(billing) ? billing.datalist : null} />
          : <Panel title="Clinic performance">
              {loading ? <Loading label="Loading analytics data" /> : <div className="dashboard-empty">Analytics data is temporarily unavailable.</div>}
            </Panel>}
    </Suspense>}
  </div>
}

export default Dashboard
