import { clinicLogoPdfObject } from './clinicDocumentLogo.mjs'
import { prescriptionAge } from './prescriptionAge.mjs'
import { prescriptionColumns, prescriptionMedicineDetails, prescriptionMedicines } from './prescriptionFormatting.mjs'
import { clinicPdfHeader, prescriptionDisclaimer, prescriptionDoctor, onlineAppointmentPdfLink } from './clinicDocuments.mjs'
import { pdfTextWidth } from './pdfFontMetrics.mjs'

const ascii = (value) => String(value ?? '')
  .replace(/[–—]/g, '-')
  .replace(/℞/g, 'Rx')
  .normalize('NFKD')
  .replace(/[^\x20-\x7E]/g, '')

const pdfEscape = (value) => ascii(value).replace(/([\\()])/g, '\\$1')
const wrap = (value, limit) => {
  const words = ascii(value).split(/\s+/).filter(Boolean).flatMap(word => word.match(new RegExp(`.{1,${limit}}`, 'g')) || [])
  if (!words.length) return ['']
  return words.reduce((lines, word) => {
    const current = lines[lines.length - 1]
    if (!current || `${current} ${word}`.length <= limit) lines[lines.length - 1] = current ? `${current} ${word}` : word
    else lines.push(word)
    return lines
  }, [''])
}



const text = (commands, x, y, size, value, font = 'F1') => {
  commands.push(`BT /${font} ${size} Tf ${x} ${y} Td (${pdfEscape(value)}) Tj ET`)
}
const wrapWidth = (value, width, bold = false) => {
  const result = []; let line = ''
  for (const word of ascii(value).split(/\s+/).filter(Boolean)) {
    if (line && pdfTextWidth(line + ' ' + word, 11, bold) <= width) { line += ' ' + word; continue }
    if (line) result.push(line)
    line = ''
    for (const letter of word) {
      if (line && pdfTextWidth(line + letter, 11, bold) > width) { result.push(line); line = '' }
      line += letter
    }
  }
  if (line || !result.length) result.push(line)
  return result
}

export const buildPrescriptionPdf = (prescription) => {
  let commands = ['0.15 0.20 0.32 rg', '0.15 0.20 0.32 RG']
  clinicPdfHeader(commands, 'MEDICAL PRESCRIPTION', true)

  const age = prescriptionAge(prescription)
  const prescribedDate = prescription?.date ? new Date(prescription.date).toLocaleDateString('en-GB') : ''
  const patientLines = wrapWidth(prescription?.patientName || '-', 210, true)
  const doctor = prescriptionDoctor(prescription)
  const doctorName = doctor.name + (doctor.qualification ? ',' : '')
  const doctorDetails = doctor.qualification ? ' ' + doctor.qualification : ''
  const registration = doctor.registration
  const patientTop = 690
  text(commands, 130, patientTop, 11, ':'); text(commands, 60, patientTop, 11, 'Patient', 'F2'); patientLines.forEach((line, index) => text(commands, 145, patientTop - index * 14, 11, line, 'F2'))
  const ageY = patientTop - patientLines.length * 14 - 6
  text(commands, 130, ageY, 11, ':'); text(commands, 60, ageY, 11, 'Age', 'F2'); text(commands, 145, ageY, 11, age === '' ? 'Not recorded' : `${age} years`)
  const dateY = ageY - 18
  text(commands, 130, dateY, 11, ':'); text(commands, 60, dateY, 11, 'Date', 'F2'); text(commands, 145, dateY, 11, prescribedDate)
  const idY = dateY - 18
  text(commands, 130, idY, 11, ':'); text(commands, 60, idY, 11, 'Op Number', 'F2'); text(commands, 145, idY, 11, prescription?.patientId != null ? String(prescription.patientId).padStart(5, '0') : '-')
  const ruleY = idY - 16
  commands.push(`0.73 0.79 0.86 RG 0.5 w 38 ${ruleY} m 557 ${ruleY} l S`)
  text(commands, 60, ruleY - 30, 20, 'Rx', 'F2')

  const tableTop = ruleY - 67
  let y = tableTop
  commands.push(`0.88 0.91 0.95 rg 38 ${y} 519 25 re f`, '0.086 0.235 0.427 rg')
  const edges = [38, 75, 208, 275, 359, 484, 557]
  prescriptionColumns.forEach((label, index) => text(commands, edges[index] + 4, y + 8, 10, label, 'F2'))
  const borders = (top, bottom) => {
    commands.push(`0.73 0.79 0.86 RG 0.5 w 38 ${bottom} m 557 ${bottom} l S`)
    for (const x of edges) commands.push(`0.5 w ${x} ${top} m ${x} ${bottom} l S`)
  }
  borders(y + 25, y)
  commands.push(`38 ${y + 25} m 557 ${y + 25} l S`)

  const pages = []
  const header = [...commands]
  const newPage = () => {
    pages.push(commands)
    commands = [...header]
    y = tableTop
  }
  const renderLines = (columns, index) => {
    const lineCount = Math.max(...columns.map((column) => column.lines.length))
    for (let offset = 0; offset < lineCount;) {
      if (y < 180) newPage()
      const count = Math.min(lineCount - offset, Math.floor((y - 150) / 14))
      const height = count * 14 + 16
      const top = y - 17
      if (index !== null) text(commands, 46, top, 11, offset ? '' : index + 1)
      for (const column of columns) {
        for (const [lineIndex, line] of column.lines.slice(offset, offset + count).entries()) {
          text(commands, column.x, top - lineIndex * 14, 11, line, column.boldLines > offset + lineIndex ? 'F2' : 'F1')
        }
      }
      borders(y, y - height)
      y -= height
      offset += count
      if (offset < lineCount) newPage()
    }
  }
  const medicines = prescriptionMedicines(prescription)
  medicines.forEach((medicine, index) => {
    const [name, type, quantity, dose, mode, duration] = prescriptionMedicineDetails(medicine)
    const nameLines = wrapWidth(name, 123, true)
    renderLines([
      { x: 80, lines: [...nameLines, ...(type ? wrapWidth(type, 123) : [])], boldLines: nameLines.length },
      { x: 213, lines: wrapWidth(quantity, 57) },
      { x: 280, lines: wrapWidth(dose, 74) },
      { x: 364, lines: wrapWidth(mode, 115) },
      { x: 489, lines: wrapWidth(duration, 63) },
    ], index)
  })
  if (!medicines.length) renderLines([{ x: 80, lines: wrapWidth('No medicine details available.', 123) }], null)
  if (prescription?.description) {
    if (y < 210) newPage()
    y -= 28; text(commands, 38, y, 11, 'Advice / Notes:', 'F2')
    for (const line of String(prescription.description).split(/\r?\n/).flatMap(part => wrapWidth(part, 519))) {
      if (y < 145) { newPage(); y -= 24 }
      y -= 14; text(commands, 38, y, 11, line)
    }
  }

  // Keep the doctor block together below the medicine details and notes.
  const signatureExtraGap = 842 * 0.03
  const doctorBlockHeight = 60 + signatureExtraGap
  if (y - doctorBlockHeight < 120) newPage()
  y -= 30 + signatureExtraGap
  const signatureWidth = pdfTextWidth(ascii(doctorName), 11, true) + pdfTextWidth(ascii(doctorDetails), 11)
  const signatureSize = Math.min(11, 519 * 11 / signatureWidth)
  const signatureX = 557 - signatureWidth * signatureSize / 11
  commands.push(` 0.32 0.38 0.46 RG 0.5 w ${signatureX} ${y} m 557 ${y} l S`.trim())
  text(commands, signatureX, y - 20, signatureSize, doctorName, 'F2')
  text(commands, signatureX + pdfTextWidth(ascii(doctorName), signatureSize, true), y - 20, signatureSize, doctorDetails)
  if (registration) text(commands, signatureX, y - 36, signatureSize, registration)
  pages.push(commands)

  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>',
    clinicLogoPdfObject,
  ]
  const pageIds = []
  pages.forEach((page) => {
    page.push('0.94 0.96 0.98 rg 0 0 595 91 re f', '0.086 0.235 0.427 rg', '0.8 0.87 0.91 RG 0.5 w 55 91 m 540 91 l S')
    text(page, 60, 79, 8, 'Disclaimer:', 'F2')
    wrap(prescriptionDisclaimer, 94).forEach((line, i) => text(page, 60, 66 - i * 10, 8, line))
    const stream = page.join('\n')
    const pageId = objects.length + 1
    pageIds.push(pageId)
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /ClinicLogo 5 0 R >> >> /Contents ${pageId + 1} 0 R /Annots [${pageId + 2} 0 R] >>`,
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
      onlineAppointmentPdfLink,
    )
  })
  objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`

  let pdf = '%PDF-1.4\n%VHC-PDF\n'
  const offsets = [0]
  objects.forEach((object, index) => {
    offsets.push(pdf.length)
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  offsets.slice(1).forEach((offset) => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n` })
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new TextEncoder().encode(pdf)
}
