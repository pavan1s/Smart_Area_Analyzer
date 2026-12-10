import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { useState } from 'react'
import { Download } from 'lucide-react'
import { formatINR } from '../utils/formatCurrency'

export default function ReportExporter({ venue, theme, seating, budget, guests = 0, layout }) {
  const [busy, setBusy] = useState(false)

  async function downloadReport() {
    setBusy(true)
    try {
      const pdf = new jsPDF('p', 'mm', 'a4')
      const pageW = pdf.internal.pageSize.getWidth()

      // Header
      pdf.setFillColor(15, 23, 42)
      pdf.rect(0, 0, pageW, 28, 'F')
      pdf.setTextColor(56, 189, 248)
      pdf.setFontSize(18)
      pdf.text('SmartVenue - Event Space Proposal', 14, 15)
      pdf.setTextColor(148, 163, 184)
      pdf.setFontSize(10)
      pdf.text(`Generated ${new Date().toLocaleDateString()}`, 14, 22)

      // Event Specifications Table
      const area = (venue.length || 0) * (venue.width || 0)
      const grid = layout?.seating_grid
      const manifest = layout?.manifest

      autoTable(pdf, {
        startY: 34,
        head: [['Specification', 'Value']],
        body: [
          ['Venue Dimensions', `${venue.length} ft x ${venue.width} ft (${area} sqft)`],
          ['Event Theme', theme],
          ['Seating Style', seating],
          ['Requested Guests', `${guests}`],
          ['Max Seating Capacity', grid ? `${grid.capacity} (${grid.fits ? 'Fits' : `Overflow by ${grid.overflow}`})` : 'N/A'],
          ['Furniture Placed', manifest ? `${manifest.units_placed} ${manifest.unit_label}(s) (${manifest.total_seats} seats)` : 'N/A'],
          ['Space Utilization', grid ? `${grid.utilization_pct}% (Free: ${manifest?.free_area_sqft ?? 0} sqft)` : 'N/A'],
          ['Planned Budget', formatINR(budget, 'Rs ')],
          ['Est. Rental Cost', manifest ? formatINR(manifest.total_rental_cost, 'Rs ') : 'N/A'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [14, 165, 233] },
      })

      let nextY = pdf.lastAutoTable.finalY + 10

      // Capture 2D Blueprint Canvas if visible
      const canvas2D = document.querySelector('#blueprint-2d-container canvas')
      if (canvas2D) {
        const img2D = canvas2D.toDataURL('image/png')
        pdf.setTextColor(15, 23, 42)
        pdf.setFontSize(12)
        pdf.text('2D Floor Plan Blueprint', 14, nextY)
        const imgW = pageW - 28
        const imgH = Math.min(95, (canvas2D.height * imgW) / canvas2D.width)
        pdf.addImage(img2D, 'PNG', 14, nextY + 4, imgW, imgH)
        nextY += imgH + 12
      }

      // Capture 3D Canvas if visible
      const canvas3D = document.querySelector('#three-canvas-container canvas')
      if (canvas3D) {
        if (nextY > 200) {
          pdf.addPage()
          nextY = 18
        }
        const img3D = canvas3D.toDataURL('image/png')
        pdf.setTextColor(15, 23, 42)
        pdf.setFontSize(12)
        pdf.text('3D Venue Visualization', 14, nextY)
        const imgW = pageW - 28
        const imgH = Math.min(95, (canvas3D.height * imgW) / canvas3D.width)
        pdf.addImage(img3D, 'PNG', 14, nextY + 4, imgW, imgH)
      }

      pdf.save(`SmartVenue-${venue.length}x${venue.width}-${theme}.pdf`)
    } catch (err) {
      console.error(err)
      alert('Failed to export PDF: ' + err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      className="btn"
      onClick={downloadReport}
      disabled={busy}
      style={{ opacity: busy ? 0.6 : 1 }}
    >
      <Download size={16} />
      {busy ? 'Generating PDF…' : 'Export PDF Report'}
    </button>
  )
}
