import { shareWhatsAppDocuments, whatsappNumber } from './whatsappDocuments.mjs'
test('WhatsApp file sharing uses the user share sheet with exactly the selected PDFs', async () => {
  const files = [new File(['pdf'], 'Prescription-12.pdf', { type: 'application/pdf' })]
  const share = jest.fn().mockResolvedValue(undefined)
  const open = jest.fn()
  expect(await shareWhatsAppDocuments({ mobile: '9715914083', patientName: 'Patient', files, navigatorImpl: { canShare: () => true, share }, windowImpl: { open } })).toBe('shared')
  expect(share).toHaveBeenCalledWith(expect.objectContaining({ files, text: expect.stringContaining('+919715914083') }))
  expect(open).not.toHaveBeenCalled()
})
test('desktop fallback downloads the selected files and opens the patient chat without the Business API', async () => {
  const create = jest.fn().mockReturnValue('blob:test'), revoke = jest.fn()
  URL.createObjectURL = create; URL.revokeObjectURL = revoke
  const open = jest.fn().mockReturnValue({})
  const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
  try {
    const result = await shareWhatsAppDocuments({ mobile: '+91 97159 14083', patientName: 'Patient', files: [new File(['pdf'], 'Bill-12.pdf')], navigatorImpl: {}, windowImpl: { open } })
    expect(result).toBe('downloaded')
    expect(open.mock.calls[0][0]).toMatch(/^https:\/\/wa.me\/919715914083\?text=/)
    expect(click).toHaveBeenCalledTimes(1)
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ name: 'Bill-12.pdf' }))
    expect(() => whatsappNumber('not a number')).toThrow('missing or invalid')
  } finally { click.mockRestore() }
})
