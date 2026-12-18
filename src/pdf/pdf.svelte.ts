import { getDocument, GlobalWorkerOptions, InvalidPDFException, OPS, PasswordException, Util } from 'pdfjs-dist'
import type { PDFDocumentLoadingTask, PDFPageProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import type { Box, PagePositions } from '../extract/cut'

// pdf.js does the heavy work in a separate thread (a "worker"), so the page stays responsive.
GlobalWorkerOptions.workerSrc = workerUrl

// Image decoders (for scans) and fonts that pdf.js loads only when a PDF needs them.
// "npm install" copies them to public/pdfjs. Without a decoder, a scan shows as a blank page.
const FILES = `${import.meta.env.BASE_URL}pdfjs/`

const PAGE_WIDTH = 1600

// blob is the JPEG itself; url is an address for it that <img src> can use.
export type PageImage = { blob: Blob; url: string }

// Shared by every component that imports it. All pages are ready when pages.length === total and total > 0.
export const pdfState = $state({ pages: [] as (PageImage & { positions: PagePositions })[], total: 0 })

// The browser keeps each image in memory until its url is released.
export function clearPages() {
  for (const page of pdfState.pages) URL.revokeObjectURL(page.url)
  pdfState.pages = []
  pdfState.total = 0
}

// Replaces the current pages with those of this file, adding them one by one.
// Throws an Error with a message for the user if the PDF can't be read.
export async function renderPages(file: File) {
  clearPages()

  // Declared out here so that "finally" can use it. Stays undefined if the file can't be read.
  let task: PDFDocumentLoadingTask | undefined
  try {
    task = getDocument({
      data: await file.arrayBuffer(),
      wasmUrl: `${FILES}wasm/`,
      standardFontDataUrl: `${FILES}standard_fonts/`,
    })
    const pdf = await task.promise
    pdfState.total = pdf.numPages

    const canvas = document.createElement('canvas')
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number)
      const scale = PAGE_WIDTH / page.getViewport({ scale: 1 }).width
      const viewport = page.getViewport({ scale })
      canvas.width = viewport.width
      canvas.height = viewport.height
      // 'print' keeps rendering in a hidden tab; the default intent pauses there.
      await page.render({ canvas, viewport, intent: 'print' }).promise

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg'))
      const positions = await readPositions(page)
      pdfState.pages.push({ blob: blob!, url: URL.createObjectURL(blob!), positions })
      page.cleanup()
    }
  } catch (error) {
    throw readError(error)
  } finally {
    await task?.destroy()
  }
}

// Only the words and pictures of each page, no images: for a separate answer key PDF.
// Throws the same messages as renderPages.
export async function readPositionsOnly(file: File) {
  let task: PDFDocumentLoadingTask | undefined
  try {
    task = getDocument({ data: await file.arrayBuffer(), wasmUrl: `${FILES}wasm/`, standardFontDataUrl: `${FILES}standard_fonts/` })
    const pdf = await task.promise
    const pages: PagePositions[] = []
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number)
      pages.push(await readPositions(page))
      page.cleanup()
    }
    return pages
  } catch (error) {
    throw readError(error)
  } finally {
    await task?.destroy()
  }
}

// A message for the user about a PDF that can't be read.
function readError(error: unknown) {
  if (error instanceof InvalidPDFException) return new Error("This file isn't a PDF, or it's damaged. Choose another file.")
  if (error instanceof PasswordException) return new Error('This PDF is password-protected. Remove the password and try again.')
  return new Error("Couldn't read this PDF. Choose another file.")
}

// Where the words and embedded pictures are on the page. Page width = 1000, top left corner = 0, 0.
async function readPositions(page: PDFPageProxy): Promise<PagePositions> {
  const viewport = page.getViewport({ scale: 1000 / page.getViewport({ scale: 1 }).width })

  const words = []
  for (const item of (await page.getTextContent()).items) {
    if (!('str' in item) || !item.str.trim()) continue
    const [, , c, d, x, bottom] = Util.transform(viewport.transform, item.transform)
    const height = Math.hypot(c, d)
    words.push({ text: item.str, x, y: bottom - height, width: item.width * viewport.scale, height })
  }

  // The page is a list of drawing commands. "transform" commands move and scale what comes after them,
  // so we follow them to know where each picture lands. A picture always fills the square from 0,0 to 1,1.
  const images: Box[] = []
  const { fnArray, argsArray } = await page.getOperatorList({ intent: 'print' })
  let matrix = viewport.transform
  const saved: number[][] = []
  fnArray.forEach((command, i) => {
    const args = argsArray[i]
    if (command === OPS.save) saved.push(matrix)
    else if (command === OPS.restore) matrix = saved.pop() ?? matrix
    else if (command === OPS.transform) matrix = Util.transform(matrix, args)
    else if (command === OPS.paintFormXObjectBegin) {
      saved.push(matrix)
      if (args[0]) matrix = Util.transform(matrix, args[0])
    } else if (command === OPS.paintFormXObjectEnd) matrix = saved.pop() ?? matrix
    else if (command === OPS.paintImageXObject || command === OPS.paintInlineImageXObject) {
      const [a, b, c, d, e, f] = matrix
      const width = Math.abs(a) + Math.abs(c)
      const height = Math.abs(b) + Math.abs(d)
      images.push({ x: e + Math.min(a, 0) + Math.min(c, 0), y: f + Math.min(b, 0) + Math.min(d, 0), width, height })
    }
  })
  return { height: viewport.height, words, images }
}
