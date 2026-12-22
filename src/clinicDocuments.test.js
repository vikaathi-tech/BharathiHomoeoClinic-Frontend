import { TextEncoder } from 'util'
import { buildBillPdf } from './billPdf.mjs'
import { buildPrescriptionPdf } from './prescriptionPdf.mjs'
beforeAll(() => { global.TextEncoder = TextEncoder })
test('bill and prescription PDFs contain website branding, letterpad details, electronic disclaimers and page footers', () => {
  const bill = Buffer.from(buildBillPdf({ billingId: 1, patientName: 'Test', billingDate: '2026-11-01', paymentStatus: 'Paid', totalFee: 0, amountReceived: 0, pendingAmount: 0 })).toString()
  const prescription = Buffer.from(buildPrescriptionPdf({ patientName: 'Test', date: '2026-11-01', doctorName: 'B. J. Devi', description: 'As directed' })).toString()
  for (const pdf of [bill, prescription]) {
    for (const phrase of ["Dr Bharathi's Homeo Care", 'Dr.K.Lakshmi Bharathi,', 'B.H.M.S', 'Reg No : 6260', '90258 54711', 'Disclaimer:']) expect(pdf).toContain(phrase)
    expect(pdf).not.toContain('0810588033')
    expect(pdf).not.toContain('Doctor signature')
    expect(pdf).not.toMatch(/\(Page \d+ \/ \d+\)/)
    expect(pdf).toContain('/F2 8 Tf 113 788 Td (Dr.K.Lakshmi Bharathi,)')
    expect(pdf).toContain('/F1 8 Tf 113 776 Td (Reg No : 6260)')
    expect(pdf).toContain('Phone / WhatsApp: +91 90258 54711')
    expect(pdf).toContain('/Subtype /Image')
    expect(pdf).toContain('/Subtype /Link')
    expect(pdf).toContain('/URI (https://www.bharathihomeopathy.com/appointment)')
  }
  expect(bill).toContain('computer-generated bill')
  expect([...prescription.matchAll(/\(([^)]*)\) Tj/g)].map(match => match[1]).join(' ')).toContain('reviewed and approved by the treating doctor')
})
