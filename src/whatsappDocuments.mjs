export const whatsappNumber = value => {
  let digits = String(value || '').replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1)
  if (digits.length === 10) digits = '91' + digits
  if (!/^[1-9]\d{9,14}$/.test(digits)) throw new Error('The patient WhatsApp number is missing or invalid. Update the patient contact first.')
  return digits
}

export async function shareWhatsAppDocuments({ mobile, patientName, files, navigatorImpl = navigator, windowImpl = window, documentImpl = document }) {
  const phone = whatsappNumber(mobile)
  const text = `Hello ${patientName}, please find your clinic documents: ${files.map(file => file.name).join(', ')}.`
  if (navigatorImpl.canShare?.({ files }) && navigatorImpl.share) {
    await navigatorImpl.share({ files, title: 'Dr Bharathi’s Homeo Care', text: `${text} Patient WhatsApp: +${phone}` })
    return 'shared'
  }
  const chat = windowImpl.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer')
  for (const file of files) {
    const url = URL.createObjectURL(file)
    const link = documentImpl.createElement('a')
    link.href = url; link.download = file.name
    documentImpl.body.appendChild(link); link.click(); link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30000)
  }
  return chat === null ? 'downloaded-popup-blocked' : 'downloaded'
}
