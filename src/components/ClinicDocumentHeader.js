import React from 'react'
import { clinicDetails, clinicHeaderDoctor, clinicHeaderQualification, clinicRegistrationLine, billDisclaimer, prescriptionDisclaimer, clinicWebsite, onlineAppointmentUrl } from '../clinicDocuments.mjs'
import { clinicLogoDataUrl } from '../clinicDocumentLogo.mjs'
const ClinicLogo = () => (
  <div className="d-flex align-items-center gap-3"><img src={clinicLogoDataUrl} alt="Bharathi clinic logo" style={{ width: 64, height: 56, objectFit: 'contain', borderRight: '1px solid #bac9db', paddingRight: 8 }} /><div><strong style={{ fontSize: 18 }}>Dr Bharathi’s Homeo Care</strong><div style={{ fontSize: 10, marginTop: 5 }}><strong>{clinicHeaderDoctor}</strong> {clinicHeaderQualification}<br />{clinicRegistrationLine}</div></div></div>
)
export const ClinicDocumentHeader = ({ prescription = false }) => <header style={{ color: '#163c6d', marginTop: 24, marginBottom: 24 }}>
  <div className="d-flex justify-content-between align-items-center flex-wrap gap-3" style={{ borderBottom: '2px solid #234b7c', paddingBottom: 16 }}>
    <ClinicLogo />
    <div className="text-end ms-auto" style={{ fontSize: 10, lineHeight: 1.8 }}><div>Phone / WhatsApp: {clinicDetails.phone}</div><div>{clinicWebsite}</div><a style={{ position: 'relative', top: -6 }} href={onlineAppointmentUrl} target="_blank" rel="noopener noreferrer">{onlineAppointmentUrl}</a></div>
  </div>
  <div className="text-center fw-bold mt-3" style={{ fontSize: 14, letterSpacing: 2 }}>{prescription ? 'PRESCRIPTION' : 'BILL / INVOICE'}</div>
</header>
export const ClinicDocumentFooter = ({ prescription = false }) => <footer className="small text-body-secondary border-top mt-4 pt-3" style={{ fontSize: 11, lineHeight: 1.6, background: "#f0f3f7", padding: 12 }}><p><strong>Disclaimer:</strong> {prescription ? prescriptionDisclaimer : billDisclaimer}</p></footer>
