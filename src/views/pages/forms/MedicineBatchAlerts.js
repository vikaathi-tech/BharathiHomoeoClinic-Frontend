import React from 'react'
import { CAlert } from '@coreui/react'
import { medicineBatchWarning } from '../../../medicineBatchWarnings'

export default function MedicineBatchAlerts({ rows, catalog, homoeo = false, batches }) {
  const warnings = new Set(rows.map((row) => medicineBatchWarning(
    homoeo ? { ...row, isHomoeo: true } : row, catalog, batches,
  )).filter(Boolean))

  return [...warnings].map((warning) => (
    <CAlert key={warning} color="warning" className="mt-2 mb-0" role="alert">{warning}</CAlert>
  ))
}
