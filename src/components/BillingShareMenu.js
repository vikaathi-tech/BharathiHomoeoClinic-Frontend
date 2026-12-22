import React, { useEffect, useMemo, useState } from 'react'
import { CAlert, CButton, CModal, CModalBody, CModalHeader, CModalTitle } from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilEnvelopeClosed, cibWhatsapp } from '@coreui/icons'
import { authenticatedRequest } from '../authenticatedRequest'
import { buildBillPdf } from '../billPdf.mjs'
import { buildPrescriptionPdf } from '../prescriptionPdf.mjs'
import { shareWhatsAppDocuments } from '../whatsappDocuments.mjs'

export default function BillingShareMenu({ billing, prescription, onClose, onEmail, sending }) {
  const [contact, setContact] = useState(null)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const files = useMemo(() => ({
    prescription: new File([buildPrescriptionPdf(prescription)], `Prescription-${billing.billingId}.pdf`, { type: 'application/pdf' }),
    bill: new File([buildBillPdf(billing)], `Bill-${billing.billingId}.pdf`, { type: 'application/pdf' }),
  }), [billing, prescription])
  useEffect(() => {
    const abort = new AbortController()
    authenticatedRequest(`Billing/DocumentContact/${billing.billingId}`, { signal: abort.signal })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.message || 'Unable to load patient contact.'); if (!abort.signal.aborted) setContact(data) })
      .catch(error => { if (!abort.signal.aborted) setMessage(error.message) })
    return () => abort.abort()
  }, [billing.billingId])
  const share = async document => {
    if (busy || !contact) return
    setBusy(true); setMessage('')
    try {
      const result = await shareWhatsAppDocuments({ ...contact, files: document === 'both' ? [files.prescription, files.bill] : [files[document]] })
      setMessage(result === 'shared' ? 'Sharing completed. Confirm delivery in WhatsApp.' : result === 'downloaded-popup-blocked' ? 'PDFs downloaded. Allow pop-ups, then click WhatsApp again to open the patient chat and attach the PDFs.' : 'PDFs downloaded and the patient chat opened. Attach the downloaded PDFs in WhatsApp, then send.')
    } catch (error) { if (error.name !== 'AbortError') setMessage(error.message || 'Unable to prepare WhatsApp documents.') }
    finally { setBusy(false) }
  }
  return <CModal visible onClose={onClose} aria-labelledby="billing-share-title">
    <CModalHeader><CModalTitle id="billing-share-title">Document folder · Bill #{billing.billingId}</CModalTitle></CModalHeader>
    <CModalBody>
      <p className="mb-1"><strong>{billing.patientName}</strong>{contact && <> · WhatsApp: {contact.mobile}</>}</p>
      <p className="small text-body-secondary">Use your signed-in WhatsApp account. On supported devices, choose WhatsApp and the patient in your device’s sharing menu. Otherwise, PDFs download and the patient chat opens so you can attach them.</p>
      {message && <CAlert color="info" role="status">{message}</CAlert>}
      <table className="table align-middle"><thead><tr><th>Document</th><th>Email</th><th>WhatsApp</th></tr></thead><tbody>
        {[['prescription', 'Prescription'], ['bill', 'Bill'], ['both', 'Prescription & bill']].map(([key, label]) => <tr key={key}>
          <th scope="row">{label}</th>
          <td><CButton size="sm" color="primary" variant="outline" aria-label={`Email ${key === 'both' ? 'prescription and bill' : key} ${billing.billingId}`} disabled={!billing.isOnlineConsultation || billing.paymentStatus === 'Pending' || sending || busy} onClick={() => onEmail(key)} title={!billing.isOnlineConsultation ? 'A registered online appointment email is required' : `Email ${label.toLowerCase()}`}><CIcon icon={cilEnvelopeClosed} className="me-1" />Email</CButton></td>
          <td><CButton size="sm" color="success" variant="outline" aria-label={`WhatsApp ${key === 'both' ? 'prescription and bill' : key} ${billing.billingId}`} disabled={!contact || billing.paymentStatus === 'Pending' || busy} onClick={() => share(key)}><CIcon icon={cibWhatsapp} className="me-1" />WhatsApp</CButton></td>
        </tr>)}
      </tbody></table>
      {billing.paymentStatus === 'Pending' && <p className="text-warning">Generate the bill before sharing documents.</p>}
    </CModalBody>
  </CModal>
}
