import { PDFDocument } from "pdf-lib"

import { formatPageRangeLabel, type PdfPageRange } from "@/lib/pdf/page-ranges"

const PDF_MIME_TYPE = "application/pdf"

export type SplitPdfProgress = {
  completedOutputCount: number
  totalOutputCount: number
}

export type SplitPdfOptions = {
  onProgress?: (progress: SplitPdfProgress) => void
}

export type SplitPdfOutput = {
  blob: Blob
  fileName: string
  label: string
  pageCount: number
  size: number
}

export type SplitPdfResult = {
  outputCount: number
  outputs: SplitPdfOutput[]
  sourceFileName: string
  sourcePageCount: number
  totalOutputSize: number
}

type LoadedPdfDocument = {
  pageCount: number
  pdfDocument: PDFDocument
}

export async function getPdfPageCount(file: File) {
  const { pageCount } = await loadPdfDocument(file)

  return pageCount
}

export async function splitPdfEveryPage(
  file: File,
  options: SplitPdfOptions = {},
): Promise<SplitPdfResult> {
  const { pageCount, pdfDocument } = await loadPdfDocument(file)
  const pageRanges = Array.from({ length: pageCount }, (_, index) => ({
    startPage: index + 1,
    endPage: index + 1,
    label: formatPageRangeLabel({
      startPage: index + 1,
      endPage: index + 1,
    }),
  }))

  return createSplitResult(file, pdfDocument, pageRanges, options)
}

export async function splitPdfByRanges(
  file: File,
  pageRanges: PdfPageRange[],
  options: SplitPdfOptions = {},
): Promise<SplitPdfResult> {
  if (pageRanges.length === 0) {
    throw new Error("Enter at least one page or range before splitting.")
  }

  const { pageCount, pdfDocument } = await loadPdfDocument(file)

  for (const range of pageRanges) {
    if (range.startPage < 1 || range.endPage > pageCount) {
      throw new Error(
        `${range.label} is outside this ${pageCount}-page PDF. Review the selected ranges and try again.`,
      )
    }
  }

  return createSplitResult(file, pdfDocument, pageRanges, options)
}

async function loadPdfDocument(file: File): Promise<LoadedPdfDocument> {
  const sourceBytes = await file.arrayBuffer()
  const pdfDocument = await PDFDocument.load(sourceBytes)
  const pageCount = pdfDocument.getPageCount()

  if (pageCount < 1) {
    throw new Error("The selected PDF does not contain any pages to split.")
  }

  return { pageCount, pdfDocument }
}

async function createSplitResult(
  file: File,
  sourcePdf: PDFDocument,
  pageRanges: PdfPageRange[],
  options: SplitPdfOptions,
): Promise<SplitPdfResult> {
  options.onProgress?.({
    completedOutputCount: 0,
    totalOutputCount: pageRanges.length,
  })

  const sourcePageCount = sourcePdf.getPageCount()
  const outputs: SplitPdfOutput[] = []

  for (const [index, range] of pageRanges.entries()) {
    const splitDocument = await PDFDocument.create()
    const pageIndices = createPageIndices(range)
    const copiedPages = await splitDocument.copyPages(sourcePdf, pageIndices)

    for (const page of copiedPages) {
      splitDocument.addPage(page)
    }

    const splitBytes = await splitDocument.save()
    const splitBuffer = new ArrayBuffer(splitBytes.byteLength)

    new Uint8Array(splitBuffer).set(splitBytes)

    const splitBlob = new Blob([splitBuffer], { type: PDF_MIME_TYPE })

    outputs.push({
      blob: splitBlob,
      fileName: buildSplitFileName(file.name, range, sourcePageCount),
      label: range.label,
      pageCount: range.endPage - range.startPage + 1,
      size: splitBlob.size,
    })

    options.onProgress?.({
      completedOutputCount: index + 1,
      totalOutputCount: pageRanges.length,
    })
  }

  const totalOutputSize = outputs.reduce(
    (currentSize, output) => currentSize + output.size,
    0,
  )

  return {
    outputCount: outputs.length,
    outputs,
    sourceFileName: file.name,
    sourcePageCount,
    totalOutputSize,
  }
}

function createPageIndices(range: PdfPageRange) {
  return Array.from(
    { length: range.endPage - range.startPage + 1 },
    (_, index) => range.startPage - 1 + index,
  )
}

function buildSplitFileName(
  sourceFileName: string,
  range: PdfPageRange,
  sourcePageCount: number,
) {
  const baseName = sourceFileName.replace(/\.pdf$/i, "")
  const pageNumberLength = String(sourcePageCount).length
  const startPage = String(range.startPage).padStart(pageNumberLength, "0")
  const endPage = String(range.endPage).padStart(pageNumberLength, "0")

  if (range.startPage === range.endPage) {
    return `${baseName}-page-${startPage}.pdf`
  }

  return `${baseName}-pages-${startPage}-${endPage}.pdf`
}
