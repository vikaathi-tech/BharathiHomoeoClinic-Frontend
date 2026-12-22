export const printClinicPdf = (bytes) => {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }))
  const printWindow = window.open(url, '_blank', 'width=900,height=700')
  if (!printWindow) { URL.revokeObjectURL(url); return }
  printWindow.onload = () => { printWindow.focus(); printWindow.print() }
  // Keep the URL available while the browser loads its PDF viewer.
  setTimeout(() => URL.revokeObjectURL(url), 60000)
}
