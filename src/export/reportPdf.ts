// The report as a PDF (#13). Pure: plain text and JPEG bytes in, a Blob out. jsPDF loads on the first call.

// One question block: bold heading, picture (null = none), then text lines.
export type PdfQuestion = { heading: string; picture: Uint8Array | null; lines: string[] }
// A grid table: header row, then rows; the first column wraps, the last row (Total) is bold.
export type PdfTable = { head: string[]; rows: string[][] }
// Page 1: title, summary lines, the table, "Topics to revise" lines. Then the questions from page 2.
export type PdfData = { title: string; lines: string[]; table: PdfTable; topics: string[]; questions: PdfQuestion[] }

const MARGIN = 15 // mm
const WIDTH = 180 // A4 210 mm minus margins
const BOTTOM = 297 - MARGIN
const LINE = 5.5 // mm per 11 pt line
const MAX_HEIGHT = 250 // mm, tallest picture
const FIRST = 60 // mm, first table column; the others share the rest
const CELL_LINE = 4.5 // mm per 10 pt line in a table cell
const PAD = 1.5 // mm above and below the text in a cell

const LOOKALIKES: Record<string, string> = { '–': '-', '—': '-', '−': '-', '‘': "'", '’': "'", '“': '"', '”': '"', '·': '|', '×': 'x' }

// Built-in Helvetica can't draw most non-ASCII: dashes, quotes, · and × become look-alikes, the rest "?".
export function ascii(text: string) {
  return text.replace(/\s/g, ' ').replace(/[^\x20-\x7e]/g, (c) => LOOKALIKES[c] ?? '?')
}

export async function buildReportPdf(data: PdfData): Promise<Blob> {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  let y = MARGIN
  const wrap = (text: string) => doc.splitTextToSize(ascii(text), WIDTH) as string[]
  const write = (lines: string[]) => {
    for (const line of lines) {
      if (y + LINE > BOTTOM) {
        doc.addPage()
        y = MARGIN
      }
      doc.text(line, MARGIN, y + 4)
      y += LINE
    }
  }

  doc.setFont('helvetica', 'bold').setFontSize(16)
  write(wrap(data.title))
  doc.setFont('helvetica', 'normal').setFontSize(11)
  y += 2
  write(data.lines.flatMap(wrap))
  y += 2

  // The table: each row is drawn cell by cell with a border; a row that doesn't fit starts a page with the header again.
  doc.setFontSize(10)
  const widths = data.table.head.map((_, i) => (i === 0 ? FIRST : (WIDTH - FIRST) / (data.table.head.length - 1)))
  const row = (cells: string[], header: boolean) => {
    const first = doc.splitTextToSize(ascii(cells[0]), FIRST - 2 * PAD) as string[]
    const height = first.length * CELL_LINE + 2 * PAD
    let x = MARGIN
    for (const [i, cell] of cells.entries()) {
      // Text sets the fill colour too, so the header fill is set again for every cell.
      if (header) doc.setFillColor(243, 231, 216)
      doc.rect(x, y, widths[i], height, header ? 'FD' : 'S')
      const lines = i === 0 ? first : [ascii(cell)]
      for (const [k, line] of lines.entries()) {
        const top = y + PAD + 3.4 + k * CELL_LINE
        if (i === 0) doc.text(line, x + PAD, top)
        else doc.text(line, x + widths[i] / 2, top, { align: 'center' })
      }
      x += widths[i]
    }
    y += height
  }
  const head = () => {
    doc.setFont('helvetica', 'bold')
    row(data.table.head, true)
    doc.setFont('helvetica', 'normal')
  }
  doc.setDrawColor(120).setLineWidth(0.2)
  head()
  for (const [i, cells] of data.table.rows.entries()) {
    const lines = (doc.splitTextToSize(ascii(cells[0]), FIRST - 2 * PAD) as string[]).length
    if (y + lines * CELL_LINE + 2 * PAD > BOTTOM) {
      doc.addPage()
      y = MARGIN
      head()
    }
    if (i === data.table.rows.length - 1) doc.setFont('helvetica', 'bold')
    row(cells, false)
    doc.setFont('helvetica', 'normal')
  }
  doc.setFontSize(11)
  y += LINE
  doc.setFont('helvetica', 'bold')
  write(['Topics to revise'])
  doc.setFont('helvetica', 'normal')
  write(data.topics.flatMap(wrap))

  for (const [i, question] of data.questions.entries()) {
    const heading = wrap(question.heading)
    const lines = (question.picture ? [] : ['No picture found for this question. See the PDF.']).concat(question.lines).flatMap(wrap)
    // Prints at the paper's own size: a 1600 px wide page picture = 210 mm.
    let width = 0
    let height = 0
    if (question.picture) {
      const { width: px, height: py } = doc.getImageProperties(question.picture)
      width = Math.min(WIDTH, (px * 210) / 1600)
      height = (width * py) / px
      if (height > MAX_HEIGHT) [width, height] = [(width * MAX_HEIGHT) / height, MAX_HEIGHT]
    }
    const block = (heading.length + lines.length) * LINE + height + 2
    if (i === 0 || y + block > BOTTOM) {
      doc.addPage()
      y = MARGIN
    }
    doc.setFont('helvetica', 'bold')
    write(heading)
    doc.setFont('helvetica', 'normal')
    if (question.picture) {
      // Own alias: jsPDF's default one hashes only the first half of the bytes, so similar pictures could merge.
      doc.addImage(question.picture, 'JPEG', MARGIN, y, width, height, `q${i}`)
      y += height + 2
    }
    write(lines)
    y += LINE
  }
  return doc.output('blob')
}
