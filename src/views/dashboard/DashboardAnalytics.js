import React, { useMemo, useState } from 'react'
import { CButton, CCard, CCardBody, CCardHeader } from '@coreui/react'
import { CChartBar, CChartLine } from '@coreui/react-chartjs'
import { appointmentStatus, getPeriod, inRange, localDateKey, money, ranges, received, trend } from './dashboardData'

const series = (records, key, value = () => 1) => {
  const groups = new Map()
  records.forEach((record) => {
    const label = key(record)
    if (!label) return
    const group = groups.get(label) ?? { label, records: [], value: 0 }
    group.records.push(record)
    group.value += value(record)
    groups.set(label, group)
  })
  return Array.from(groups.values()).sort((left, right) => right.value - left.value)
}

const rate = (count, total) => total ? Math.round(100 * count / total) + '%' : '—'

const comparison = (current, previous, format) => {
  if (previous === 0) return current ? 'Previous period ' + format(previous) : 'No change'
  const change = Math.round(100 * (current - previous) / previous)
  return (change > 0 ? '+' : '') + change + '% vs previous period'
}

function Chart({ title, points, format = String, select, selection, overTime = false }) {
  const [pointIndex, setPointIndex] = useState(null)
  const activeIndex = points[pointIndex]?.records.length ? pointIndex : points.findIndex((point) => point.records.length)
  if (!points.some((point) => point.value > 0)) return (
    <section className="dash-analysis-chart"><h3>{title}</h3><p>No records with values in this period.</p></section>
  )
  const open = (index) => {
    const point = points[index]
    if (!point?.records.length) return
    select({ title, ...point })
    setPointIndex(index)
  }
  const chartColor = Array.from(points, (_, index) => (
    selection?.title === title && selection.label === points[index].label ? '#298565' : '#5479c9'
  ))
  const ChartComponent = overTime ? CChartLine : CChartBar
  return (
    <section className="dash-analysis-chart">
      <h3>{title}</h3>
      <div className="dash-chart-canvas" aria-hidden="true">
        <ChartComponent
          data={{ labels: points.map((point) => point.label), datasets: [{
            data: points.map((point) => point.value), ...(overTime ? {
              fill: true, tension: .25, borderColor: '#5479c9', backgroundColor: 'rgba(84, 121, 201, .15)',
              pointBackgroundColor: chartColor, pointRadius: points.length > 32 ? 2 : 4,
            } : { backgroundColor: chartColor, borderRadius: 5, maxBarThickness: 42 }),
          }] }}
          options={{
            maintainAspectRatio: false, animation: false,
            onClick: (_event, elements) => open(elements[0]?.index),
            plugins: { legend: { display: false }, tooltip: { callbacks: { label: ({ raw }) => format(raw) } } },
            scales: { x: { grid: { display: false }, ticks: { maxTicksLimit: 8 } }, y: { beginAtZero: true } },
          }}
        />
      </div>
      {activeIndex >= 0 && <div className="dash-chart-actions">
        <select className="form-select form-select-sm" aria-label={title + ' segment'} value={activeIndex}
          onChange={(event) => setPointIndex(Number(event.target.value))}>
          {points.map((point, index) => point.records.length > 0 &&
            <option key={point.label} value={index}>{point.label} · {format(point.value)}</option>)}
        </select>
        <CButton size="sm" color="primary" variant="outline" onClick={() => open(activeIndex)}>View records</CButton>
      </div>}
    </section>
  )
}

const category = (bill) => {
  const categories = new Set((bill.items ?? []).map((item) => item.itemType?.toLowerCase()).filter(Boolean))
  if (bill.consultationFees > 0) categories.add('consultation')
  if (bill.medicines?.length) categories.add('medicine')
  if (bill.procedures?.length) categories.add('procedure')
  return categories.size === 1 ? [...categories][0] : categories.size > 1 ? 'Mixed' : 'Unclassified'
}

const download = (records) => {
  const cell = (value) => {
    const string = String(value ?? '')
    const safe = /^[\s]*[=+\-@\t\r\n]/.test(string) ? "'" + string : string
    return '"' + safe.replace(/"/g, '""') + '"'
  }
  const rows = records.map(({ kind, id, date, doctor, detail, amount }) => [kind, id, date, doctor, detail, amount])
  const blob = new Blob([['Type', 'Record ID', 'Date', 'Doctor', 'Status or category', 'Received'].join(',') +
    '\r\n' + rows.map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'clinic-dashboard-analytics.csv'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function DashboardAnalytics({ today, appointments, billings, navigate }) {
  const [range, setRange] = useState('7')
  const [custom, setCustom] = useState([today, today])
  const [doctor, setDoctor] = useState('')
  const [status, setStatus] = useState('')
  const [visit, setVisit] = useState('')
  const [billingCategory, setBillingCategory] = useState('')
  const [selection, select] = useState(null)
  const [page, setPage] = useState(0)
  const canBook = Boolean(appointments)
  const canBill = Boolean(billings)
  const records = useMemo(() => [
    ...(appointments ?? []).map((item) => ({
      kind: 'Appointment', id: item.appointmentId, date: item.appointmentDate, time: item.appointmentTime,
      doctor: item.doctorName, doctorId: String(item.doctorId || ''), mode: item.modeOfAppointment,
      detail: appointmentStatus(item), patient: item.patientName,
    })),
    ...(billings ?? []).filter((bill) => bill.paymentStatus !== 'Pending').map((bill) => ({
      kind: 'Bill', id: bill.billingId, date: localDateKey(bill.billingDate), doctor: bill.doctorName,
      doctorId: String(bill.doctorId || ''), detail: category(bill), amount: received(bill), patient: bill.patientName,
    })),
  ], [appointments, billings])
  const doctors = new Map(records.filter((item) => item.doctorId).map((item) => [
    item.doctorId, item.doctor || 'Doctor #' + item.doctorId,
  ]))
  const categories = [...new Set(records.filter((item) => item.kind === 'Bill').map((item) => item.detail))].sort()
  const period = getPeriod(range, today, custom)
  const filtered = records.filter((item) => (!doctor || item.doctorId === doctor) && (
    item.kind === 'Appointment' ? (!status || status === item.detail) && (!visit || visit === item.mode)
      : !billingCategory || billingCategory === item.detail
  ))
  const current = period ? filtered.filter((item) => inRange(item.date, period.startKey, period.endKey)) : []
  const previous = period ? filtered.filter((item) => inRange(item.date, period.previousStart, period.previousEnd)) : []
  const bookings = current.filter((item) => item.kind === 'Appointment')
  const bills = current.filter((item) => item.kind === 'Bill')
  const collections = bills.reduce((sum, item) => sum + item.amount, 0)
  const closed = bookings.filter((item) => item.detail === 'Closed').length
  const cancelled = bookings.filter((item) => item.detail === 'Cancelled').length
  const pastCollections = previous.reduce((sum, item) => sum + (item.amount || 0), 0)
  const recordKeys = selection && new Set(selection.records.map((item) => item.kind + ':' + item.id))
  const active = recordKeys && current.filter((item) => recordKeys.has(item.kind + ':' + item.id))
  const activePage = Math.min(page, Math.max(0, Math.ceil((active?.length || 0) / 10) - 1))
  const update = (setter, value) => {
    setter(value)
    select(null)
    setPage(0)
  }
  const selectPoint = (point) => { select(point); setPage(0) }
  const clear = () => {
    setRange('7')
    setCustom([today, today])
    setDoctor('')
    setStatus('')
    setVisit('')
    update(setBillingCategory, '')
  }
  const chartProps = { select: selectPoint, selection }
  return (
    <CCard className="dashboard-card">
      <CCardHeader className="dashboard-card-header">
        <div><strong>Clinic performance</strong><small>Compare historical activity across equivalent periods</small></div>
        <CButton size="sm" color="primary" variant="outline" disabled={!current.length}
          onClick={() => download(current)}>Export CSV</CButton>
      </CCardHeader>
      <CCardBody>
        <div className="dash-filters">
          <label>Period<select className="form-select form-select-sm" value={range} onChange={(event) => update(setRange, event.target.value)}>
            {ranges.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
          </select></label>
          {range === 'custom' && custom.map((value, index) => (
            <label key={index}>{index ? 'End date' : 'Start date'}<input className="form-control form-control-sm" type="date"
              value={value} max={today} onChange={(event) => update(setCustom, custom.map((date, i) => i === index ? event.target.value : date))} /></label>
          ))}
          {doctors.size > 0 && <label>Doctor<select className="form-select form-select-sm" value={doctor} onChange={(event) => update(setDoctor, event.target.value)}>
            <option value="">All doctors</option>{Array.from(doctors, ([id, name]) => <option key={id} value={id}>{name}</option>)}
          </select></label>}
          {canBook && <>
            <label>Appointment mode<select className="form-select form-select-sm" value={visit} onChange={(event) => update(setVisit, event.target.value)}>
              <option value="">All modes</option><option value="InPerson">In person</option><option value="Online">Online</option>
            </select></label>
            <label>Appointment status<select className="form-select form-select-sm" value={status} onChange={(event) => update(setStatus, event.target.value)}>
              <option value="">All statuses</option>{[...new Set(records.filter((item) => item.kind === 'Appointment').map((item) => item.detail))].sort()
                .map((detail) => <option key={detail}>{detail}</option>)}
            </select></label>
          </>}
          {canBill && <label>Bill category<select className="form-select form-select-sm" value={billingCategory} onChange={(event) => update(setBillingCategory, event.target.value)}>
            <option value="">All categories</option>{categories.map((detail) => <option key={detail}>{detail}</option>)}
          </select></label>}
          <CButton size="sm" color="secondary" variant="outline" onClick={clear}>Clear filters</CButton>
        </div>
        {!period ? <p role="alert" className="dashboard-empty">Choose a valid date range ending today or earlier.</p> : <>
          <p className="dash-period text-body-secondary">{period.startKey} to {period.endKey} · Compared with {period.previousStart} to {period.previousEnd}</p>
          <div className="dash-insights">
            {canBook && <>
              <div><small>Appointment records</small><strong>{bookings.length}</strong><small>{comparison(bookings.length, previous.filter((item) => item.kind === 'Appointment').length, String)}</small></div>
              <div><small>Closed appointments</small><strong>{rate(closed, bookings.length)}</strong><small>{closed} of {bookings.length} visible records</small></div>
              <div><small>Cancelled appointments</small><strong>{rate(cancelled, bookings.length)}</strong><small>{cancelled} of {bookings.length} visible records</small></div>
            </>}
            {canBill && <div><small>Collected revenue</small><strong>{money(collections)}</strong><small>{comparison(collections, pastCollections, money)}</small></div>}
          </div>
          {!current.length ? <div className="dashboard-empty">No records match these filters.
            <CButton color="link" size="sm" onClick={() => navigate(canBill ? '/billing' : '/appointment')}>{canBill ? 'View billing' : 'View appointments'}</CButton>
          </div> : <div className="dash-analysis-grid">
            {canBook && <>
              <Chart title="Appointments over time" overTime points={trend(bookings, period, () => 1)} {...chartProps} />
              <Chart title="Appointments by doctor" points={series(bookings, (item) => doctors.get(item.doctorId) || 'Unassigned')} {...chartProps} />
              <Chart title="Appointments by mode" points={series(bookings, (item) =>
                item.mode === 'InPerson' ? 'In person' : item.mode || 'Unspecified')} {...chartProps} />
              <Chart title="Peak booking hours" points={series(bookings, (item) => {
                const hour = item.time?.match(/^(\d{1,2}):/)?.[1]
                return hour == null ? '' : hour.padStart(2, '0') + ':00'
              }).sort((a, b) => a.label.localeCompare(b.label))} {...chartProps} />
            </>}
            {canBill && <>
              <Chart title="Collections over time" overTime points={trend(bills, period, (item) => item.amount)} format={money} {...chartProps} />
              <Chart title="Collections by bill category" points={series(bills, (item) => item.detail, (item) => item.amount)} format={money} {...chartProps} />
            </>}
          </div>}
          {active?.length > 0 && <section className="dash-drilldown" aria-label="Selected records">
            <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
              <h3>{selection.title} · {selection.label} ({active.length})</h3>
              <CButton size="sm" color="secondary" variant="outline" onClick={() => select(null)}>Close records</CButton>
            </div>
            <ul className="list-group list-group-flush">
              {active.slice(activePage * 10, activePage * 10 + 10).map((item) => <li className="list-group-item px-0" key={item.kind + item.id}>
                <strong>{item.patient || item.kind + ' #' + item.id}</strong>
                <small className="d-block text-body-secondary">{item.kind} #{item.id} · {item.date} · {item.detail}{item.kind === 'Bill' ? ' · ' + money(item.amount) : ''}</small>
              </li>)}
            </ul>
            <div className="dash-chart-actions">
              <CButton size="sm" color="secondary" variant="outline" disabled={!activePage} onClick={() => setPage(activePage - 1)}>Previous</CButton>
              <CButton size="sm" color="secondary" variant="outline" disabled={(activePage + 1) * 10 >= active.length} onClick={() => setPage(activePage + 1)}>Next</CButton>
            </div>
          </section>}
        </>}
      </CCardBody>
    </CCard>
  )
}
