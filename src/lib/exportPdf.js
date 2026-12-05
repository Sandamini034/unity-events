// Render a DOM node to a PDF file (used for reports and certificates).
// Sinhala and Tamil text is rendered by the browser first, so it keeps the
// correct Unicode shaping in the PDF.
export async function nodeToPdf(node, filename, { orientation = 'portrait' } = {}) {
  const [{ toPng }, { jsPDF }] = await Promise.all([import('html-to-image'), import('jspdf')])
  const dataUrl = await toPng(node, { pixelRatio: 2, backgroundColor: '#ffffff', cacheBust: true })
  const img = new Image()
  img.src = dataUrl
  await img.decode()
  const pdf = new jsPDF({ orientation, unit: 'pt', format: 'a4' })
  const pageW = pdf.internal.pageSize.getWidth()
  const pageH = pdf.internal.pageSize.getHeight()
  const margin = orientation === 'landscape' ? 0 : 24
  const w = pageW - margin * 2
  const h = (img.height * w) / img.width
  if (h <= pageH - margin * 2) {
    pdf.addImage(dataUrl, 'PNG', margin, margin, w, h)
  } else {
    // split a tall report over several pages
    let y = 0
    while (y < h) {
      pdf.addImage(dataUrl, 'PNG', margin, margin - y, w, h)
      y += pageH - margin * 2
      if (y < h) pdf.addPage()
    }
  }
  pdf.save(filename)
}
