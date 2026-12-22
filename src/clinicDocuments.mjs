import { pdfTextWidth } from './pdfFontMetrics.mjs'
import { clinicLogoDataUrl } from './clinicDocumentLogo.mjs'
export const clinicWebsite = 'www.bharathihomeopathy.com'
export const onlineAppointmentUrl = 'https://' + clinicWebsite + '/appointment'
export const onlineAppointmentPdfLink = `<< /Type /Annot /Subtype /Link /Rect [330 754 557 767] /Border [0 0 0] /A << /S /URI /URI (${onlineAppointmentUrl}) >> >>`
export const clinicDetails = { name: 'Dr Bharathi’s Homeo Care', doctor: 'Dr.K.Lakshmi Bharathi, B.H.M.S', registration: '6260', phone: '+91 90258 54711' }
export const clinicHeaderDoctor = 'Dr.K.Lakshmi Bharathi,'
export const clinicHeaderQualification = 'B.H.M.S'
export const clinicRegistrationLine = 'Reg No : ' + clinicDetails.registration
export const prescribingDoctorName = value => value ? /^Dr[.\s]/i.test(value) ? value : `Dr. ${value}` : clinicHeaderDoctor.slice(0, -1)
export function prescriptionDoctor(prescription) {
  const doctorName = prescription?.doctorName?.trim()
  const name = doctorName ? prescribingDoctorName(doctorName).replace(/^Dr\.\s*/i, 'Dr.') : ''
  const qualification = name ? prescription.doctorQualification?.trim() || '' : ''
  const registration = name && prescription.doctorRegistration?.trim()
  return {
    name: name || 'Prescribing doctor not recorded',
    qualification,
    registration: registration ? 'Reg No : ' + registration : '',
  }
}

export const billDisclaimer = 'This is a computer-generated bill issued electronically by the clinic. No handwritten signature is required where permitted under applicable law.'
export const prescriptionDisclaimer = "This prescription has been generated electronically and reviewed and approved by the treating doctor. The prescribing doctor's details and registration number are provided for verification."
export const clinicFooterHtml = (prescription = false) => `<footer style="margin-top:28px;border-top:1px solid #cfdee7;background:#f0f3f7;padding:12px 16px;font:11px/1.6 Arial,sans-serif;color:#496477"><p><strong>Disclaimer:</strong> ${prescription ? prescriptionDisclaimer : billDisclaimer}</p></footer>`
const logoHtml = '<div style="display:flex;align-items:center;gap:13px"><img src="' + clinicLogoDataUrl + '" alt="Bharathi clinic logo" style="width:64px;height:56px;object-fit:contain;border-right:1px solid #bac9db;padding-right:8px"><div><strong style="font-size:18px">Dr Bharathi’s Homeo Care</strong><div style="font-size:10px;margin-top:5px"><strong>' + clinicHeaderDoctor + '</strong> ' + clinicHeaderQualification + '<br>' + clinicRegistrationLine + '</div></div></div>'
export const clinicHeaderHtml = title => `<header style="margin-top:24px;margin-bottom:24px;font-family:Arial,sans-serif;color:#163c6d"><div style="display:flex;justify-content:space-between;align-items:center;gap:20px;flex-wrap:wrap;border-bottom:2px solid #234b7c;padding-bottom:16px">${logoHtml}<div style="text-align:right;font-size:10px;line-height:1.8;margin-left:auto"><div>Phone / WhatsApp: ${clinicDetails.phone}</div><div>${clinicWebsite}</div><a href="${onlineAppointmentUrl}" style="color:#145b94;position:relative;top:-6px">${onlineAppointmentUrl}</a></div></div><div style="text-align:center;letter-spacing:2px;font-size:14px;font-weight:bold;margin-top:14px">${title}</div></header>`
export const prescriptionHeaderHtml = () => clinicHeaderHtml('PRESCRIPTION')

export const clinicPdfHeader = (commands, title, prescription = false) => {
  commands.push('q 1 0 0 1 0 -24 cm')
  const text = (x, y, size, value, font = 'F1', color = '0.086 0.235 0.427') => commands.push(`${color} rg BT /${font} ${size} Tf ${x} ${y} Td (${value}) Tj ET`)
  const right = (y, value) => text(557 - pdfTextWidth(value, 8, false), y, 8, value)
  commands.push('q 56 0 0 56 36 778 cm /ClinicLogo Do Q')
  commands.push('0.73 0.79 0.86 RG 0.6 w 101 783 m 101 821 l S')
  text(112, 803, 17, clinicDetails.name.replace('\u2019', "'"), 'F2')
  text(113, 788, 8, clinicHeaderDoctor, 'F2')
  text(113 + pdfTextWidth(clinicHeaderDoctor + ' ', 8, true), 788, 8, clinicHeaderQualification)
  text(113, 776, 8, clinicRegistrationLine)
  right(806, 'Phone / WhatsApp: ' + clinicDetails.phone)
  right(794, clinicWebsite)
  const bookingLabel = onlineAppointmentUrl
  const linkX = 557 - pdfTextWidth(bookingLabel, 7)
  text(linkX, 782, 7, bookingLabel, 'F1', '0.08 0.36 0.58')
  commands.push('0.14 0.29 0.49 RG 1 w 38 766 m 557 766 l S')
  const heading = prescription ? 'PRESCRIPTION' : title.includes('BILL') ? 'BILL / INVOICE' : title
  text((595 - pdfTextWidth(heading, 11, true)) / 2, 744, 11, heading, 'F2')
  commands.push('Q')
}
