import { clinicLogoPdfObject } from './clinicDocumentLogo.mjs'
import { billColumns, billDocumentItems, billMetadata, billMoney, billSummary } from './billingFormatting.mjs'
import { pdfTextWidth } from './pdfFontMetrics.mjs'
import { billDisclaimer, clinicPdfHeader, onlineAppointmentPdfLink } from './clinicDocuments.mjs'

const ascii = (value) => String(value ?? '').replace(/[–—]/g, '-').replace(/℞/g, 'Rx').normalize('NFKD').replace(/[^\x20-\x7E]/g, '')
const escape = (value) => ascii(value).replace(/([\\()])/g, '\\$1')
const colors = {
  ink: '0.086 0.235 0.427', muted: '0.32 0.38 0.46',
  border: '0.63 0.70 0.79', pale: '0.94 0.96 0.98',
}
const wrap = (value, width, size = 10, bold = false) => {
  const words = ascii(value).trim().split(/\s+/).filter(Boolean)
  const lines = []; let line = ''
  for (const word of words) {
    if (line && pdfTextWidth(line + ' ' + word, size * 1.15, bold) <= width) { line += ' ' + word; continue }
    if (line) { lines.push(line); line = '' }
    // Split long identifiers too, so they cannot enter the numeric columns.
    for (const letter of word) {
      if (line && pdfTextWidth(line + letter, size * 1.15, bold) > width) { lines.push(line); line = '' }
      line += letter
    }
  }
  if (line || !lines.length) lines.push(line)
  return lines
}

export const buildBillPdf = (bill) => {
  const pages = []; let commands, y, tableCapacity
  const text = (x, baseline, size, value, { bold = false, color = colors.ink, align = 'left' } = {}) => {
    size *= 1.15
    const plain = ascii(value)
    const width = pdfTextWidth(plain, size, bold)
    const left = align === 'right' ? x - width : align === 'center' ? x - width / 2 : x
    commands.push(`${color} rg BT /${bold ? 'F2' : 'F1'} ${size} Tf ${left.toFixed(2)} ${baseline.toFixed(2)} Td (${escape(plain)}) Tj ET`)
  }
  const rect = (x, bottom, width, height, color) => commands.push(`${color} rg ${x} ${bottom} ${width} ${height} re f`)
  const rule = (x, baseline, end, color = colors.border) => commands.push(`${color} RG 0.6 w ${x} ${baseline} m ${end} ${baseline} l S`)
  const tableHeader = () => {
    rect(38, y - 28, 519, 28, colors.pale)
    rule(38, y, 557)
    rule(38, y - 28, 557)
    const positions = [50, 78, 371, 464, 545]
    const alignments = ['left', 'left', 'center', 'right', 'right']
    billColumns.forEach((label, index) => text(positions[index], y - 18, 8, label, { bold: true, align: alignments[index] }))
    for (const x of [38, 68, 350, 393, 475, 557]) commands.push(colors.border + ' RG 0.5 w ' + x + ' ' + y + ' m ' + x + ' ' + (y - 28) + ' l S')
    y -= 28
  }
  const startPage = () => {
    commands = []
    clinicPdfHeader(commands, 'BILL / INVOICE')
    y = 690
  }
  const nextPage = () => { pages.push(commands); startPage() }
  startPage()
  for (const [label, value] of billMetadata(bill)) {
    const lines = wrap(value ?? '-', 391, 9, label === 'Patient')
    for (const [index, line] of lines.entries()) {
      if (y < 106) nextPage()
      if (index === 0) {
        text(38, y, 9, label, { bold: true })
        text(145, y, 9, ':')
      }
      text(158, y, 9, line, { bold: label === 'Patient' })
      y -= 14
    }
    y -= 5
  }
  if (y < 152) nextPage()
  y -= 12
  tableHeader()
  tableCapacity = 690 - 28 - 72
  const nextTablePage = () => { nextPage(); tableHeader() }
  billDocumentItems(bill).forEach((item, index) => {
    const lines = wrap(item.itemName, 264, 10)
    const fullHeight = Math.max(36, lines.length * 15 + 18)
    if (fullHeight <= tableCapacity && y - fullHeight < 72) nextTablePage()
    let offset = 0
    while (offset < lines.length) {
      if (y < 112) nextTablePage()
      const count = Math.min(lines.length - offset, Math.max(1, Math.floor((y - 90) / 15)))
      const height = Math.max(36, count * 15 + 18)
      if (y - height < 72) { nextTablePage(); continue }
      rule(38, y, 557)
      if (offset === 0) {
        text(50, y - 21, 9, index + 1, { color: colors.muted })
        text(371, y - 21, 10, item.quantity, { align: 'center' })
        const unit = billMoney(item.unitPrice), amount = billMoney(item.unitPrice * item.quantity)
        text(464, y - 21, Math.min(10, 60 / pdfTextWidth(unit, 1)), unit, { align: 'right' })
        text(545, y - 21, Math.min(10, 61 / pdfTextWidth(amount, 1, true)), amount, { align: 'right', bold: true })
      }
      for (let i = 0; i < count; i++) text(78, y - 21 - i * 15, 10, lines[offset + i])
      for (const x of [38, 68, 350, 393, 475, 557]) commands.push(colors.border + " RG 0.5 w " + x + " " + y + " m " + x + " " + (y - height) + " l S")
      y -= height
      rule(38, y, 557)
      offset += count
    }
  })
  const summary = billSummary(bill)
  if (y < 153 + summary.length * 21) nextPage()
  y -= 22
  for (const [label, value] of summary) {
    rule(315, y, 557)
    text(327, y - 14, 9, label)
    text(545, y - 14, Math.min(10, 90 / Math.max(pdfTextWidth(value, 1, true), 1)), value, { bold: true, align: 'right' })
    y -= 21
  }
  rule(315, y, 557)
  text(38, y - 25, 11, 'Thank you for your visit.', { bold: true })
  text(38, y - 42, 9, 'Please retain this statement for your records.', { color: colors.muted })
  pages.push(commands)

  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>', clinicLogoPdfObject]
  const pageIds = []
  pages.forEach((page) => {
    commands = page
    rect(0, 0, 595, 64, '0.94 0.96 0.98')
    rule(38, 64, 557)
    text(38, 52, 7, 'Disclaimer:', { bold: true, color: colors.muted })
    wrap(billDisclaimer, 519, 7).forEach((line, i) => text(38, 41 - i * 9, 7, line, { color: colors.muted }))
    const stream = page.join('\n'), pageId = objects.length + 1
    pageIds.push(pageId)
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /ClinicLogo 5 0 R >> >> /Contents ${pageId + 1} 0 R /Annots [${pageId + 2} 0 R] >>`, `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`, onlineAppointmentPdfLink)
  })
  objects[1] = `<< /Type /Pages /Kids [${pageIds.map(id => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`
  let pdf = '%PDF-1.4\n%VHC-PDF\n'; const offsets = [0]
  objects.forEach((object, index) => { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n` })
  const xref = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  offsets.slice(1).forEach(offset => { pdf += `${String(offset).padStart(10, '0')} 00000 n \n` })
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`
  return new TextEncoder().encode(pdf)
}
