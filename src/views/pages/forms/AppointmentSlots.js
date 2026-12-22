import React, { useEffect, useRef, useState } from 'react'
import { authenticatedRequest } from '../../../authenticatedRequest'
import './AppointmentSlots.css'

export const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const emptyRow = () => Object.fromEntries(days.map((day) => [day.toLowerCase(), '']))
const hasTime = (row) => days.some((day) => row[day.toLowerCase()])
const durationTime = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

export default function AppointmentSlots() {
  const [rows, setRows] = useState([emptyRow()])
  const [duration, setDuration] = useState('00:30')
  const [loading, setLoading] = useState(true)
  const [loaded, setLoaded] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [retry, setRetry] = useState(0)
  const inputs = useRef({})
  useEffect(() => {
    let active = true
    setLoading(true); setLoaded(false); setError('')
    authenticatedRequest('AppointmentSlot/GetAll').then(async (response) => {
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to load the appointment schedule.')
      if (!active) return
      setDuration(durationTime(data.durationMinutes))
      const loaded = data.rows.map((row) => Object.fromEntries(days.map((day) => [day.toLowerCase(), row[day.toLowerCase()]?.slice(0, 5) || ''])))
      setRows([...loaded.filter(hasTime), emptyRow()])
      setLoaded(true)
    }).catch((e) => { if (active) setError(e.message) }).finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [retry])

  function changeTime(index, day, value) {
    setNotice('')
    setRows((current) => {
      const next = current.map((row, i) => i === index ? { ...row, [day]: value, _allDays: false, ...(value ? { _sourceDay: day } : {}) } : row)
      if (hasTime(next[next.length - 1])) next.push(emptyRow())
      return next
    })
  }
  function markAllDays(index, checked) {
    setNotice('')
    setRows((current) => current.map((row, i) => {
      if (i !== index) return row
      if (!checked) return { ...row, _allDays: false }
      const time = row[row._sourceDay] || days.map((day) => row[day.toLowerCase()]).find(Boolean)
      return time ? { ...row, ...Object.fromEntries(days.map((day) => [day.toLowerCase(), time])), _allDays: true } : row
    }))
  }
  function nextTime(event, index, day) {
    if (event.key !== 'Enter') return
    event.preventDefault()
    if (!event.currentTarget.value) return
    inputs.current[`${index + 1}-${day}`]?.focus()
  }
  async function save(event) {
    event.preventDefault(); setError(''); setNotice('')
    const [hours, minutes] = duration.split(':').map(Number)
    const durationMinutes = hours * 60 + minutes
    if (!duration || durationMinutes < 1 || durationMinutes > 720) { setError('Choose a duration between 1 minute and 12 hours.'); return }
    setSaving(true)
    try {
      const response = await authenticatedRequest('AppointmentSlot/Save', {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ durationMinutes, rows: rows.filter(hasTime).map((row) => Object.fromEntries(days.map((day) => [day.toLowerCase(), row[day.toLowerCase()] ? `${row[day.toLowerCase()]}:00` : null]))) }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.message || 'Unable to save appointment slots.')
      setNotice('Appointment slots saved. The website will use this schedule for new bookings.')
    } catch (e) { setError(e.message) } finally { setSaving(false) }
  }
  return <div className="card appointment-slot-editor">
    <div className="card-header"><h1 className="h4 mb-0">Appointment Slot</h1></div>
    <div className="card-body">
      <p className="text-body-secondary">Set start times for each weekday. All times are in IST. Leave a day blank when no appointments are available.</p>
      {error && <div className="alert alert-danger" role="alert">{error}</div>}
      {notice && <div className="alert alert-success" role="status">{notice}</div>}
      {loading ? <p role="status">Loading appointment slots…</p> : !loaded ? <button type="button" className="btn btn-outline-secondary" onClick={() => setRetry((value) => value + 1)}>Retry loading schedule</button> : <form onSubmit={save}>
        <fieldset disabled={saving}>
          <label className="form-label" htmlFor="slot-duration">Slot duration (hours : minutes)</label>
          <input id="slot-duration" className="form-control slot-duration-input" type="time" min="00:01" max="12:00" step="60" required value={duration} onChange={(e) => { setDuration(e.target.value); setNotice('') }} />
          <p className="form-text">For example, 00:30 means 30 minutes. Press Enter after a start time to move to the next row for that day. Mark All copies the most recently entered time across the row. Use − beside a time to clear only that day.</p>
          <div className="table-responsive">
            <table className="table table-bordered align-middle slot-week-table">
              <thead><tr>{days.map((day) => <th scope="col" key={day}>{day}</th>)}<th scope="col">Actions</th></tr></thead>
              <tbody>{rows.map((row, index) => <tr key={index}>
                {days.map((label) => {
                  const day = label.toLowerCase()
                  return <td key={day}><div className="slot-time-cell"><input className="form-control" type="time" step="60" aria-label={`${label} start time ${index + 1}`} value={row[day]} ref={(node) => { inputs.current[`${index}-${day}`] = node }} onChange={(e) => changeTime(index, day, e.target.value)} onKeyDown={(e) => nextTime(e, index, day)} /><button type="button" className="btn btn-sm btn-outline-secondary slot-minus" disabled={!row[day]} aria-label={`Clear ${label} time ${index + 1}`} title={`Clear ${label} time`} onClick={() => changeTime(index, day, '')}>−</button></div></td>
                })}
                <td><div className="slot-row-actions"><label className="slot-all-days"><span>Mark All</span><input type="checkbox" className="form-check-input" disabled={!hasTime(row)} checked={row._allDays ?? (hasTime(row) && days.every((day) => row[day.toLowerCase()] === row.sunday))} onChange={(e) => markAllDays(index, e.target.checked)} aria-label={`Mark All row ${index + 1}`} /></label><button type="button" className="btn btn-sm btn-outline-danger slot-minus" disabled={!hasTime(row)} aria-label={`Remove slot row ${index + 1}`} title="Remove entire row" onClick={() => { setRows((current) => [...current.filter((_, i) => i !== index).filter(hasTime), emptyRow()]); setNotice('') }}>−</button></div></td>
              </tr>)}</tbody>
            </table>
          </div>
          <button className="btn btn-primary" type="submit">{saving ? 'Saving…' : 'Save appointment slots'}</button>
          <button className="btn btn-outline-secondary ms-2" type="button" onClick={() => setRetry((value) => value + 1)}>Reload saved schedule</button>
        </fieldset>
      </form>}
    </div>
  </div>
}
