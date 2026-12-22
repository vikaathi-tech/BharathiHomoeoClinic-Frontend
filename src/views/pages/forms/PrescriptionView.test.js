import { printPrescription } from './PrescriptionView'
import { buildPrescriptionPdf } from '../../../prescriptionPdf.mjs'
import { TextEncoder } from 'util'
beforeAll(() => { global.TextEncoder = TextEncoder })
test('print opens the same PDF generator used for email and waits for loading', () => {
  jest.useFakeTimers()
  URL.createObjectURL = jest.fn(() => 'blob:prescription')
  URL.revokeObjectURL = jest.fn()
  const popup = { focus: jest.fn(), print: jest.fn() }
  const open = jest.spyOn(window, 'open').mockReturnValue(popup)
  const prescription = { patientName: 'Patient', doctorName: 'Devi BJ' }
  try {
    printPrescription(prescription)
    const blob = URL.createObjectURL.mock.calls[0][0]
    expect(blob.type).toBe('application/pdf')
    expect(blob.size).toBe(buildPrescriptionPdf(prescription).length)
    expect(open).toHaveBeenCalledWith('blob:prescription', '_blank', 'width=900,height=700')
    expect(popup.print).not.toHaveBeenCalled()
    popup.onload()
    expect(popup.print).toHaveBeenCalledTimes(1)
    jest.runAllTimers()
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:prescription')
  } finally { open.mockRestore(); jest.useRealTimers() }
})
