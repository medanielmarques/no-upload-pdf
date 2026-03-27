import { PDFDocument } from "pdf-lib"
import {
  GlobalWorkerOptions,
  getDocument,
  type PageViewport,
  type PDFDocumentProxy,
  type PDFPageProxy,
} from "pdfjs-dist"
import pdfWorkerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url"

const PDF_MIME_TYPE = "application/pdf"

type CompressionPreset = {
  jpegQuality: number
  renderScale: number
}

export type CompressLevel = "low" | "medium" | "high"

export type CompressPdfProgress = {
  completedPageCount: number
  totalPageCount: number
}

export type CompressPdfOptions = {
  onProgress?: (progress: CompressPdfProgress) => void
}

export type CompressPdfResult = {
  blob: Blob
  compressionLevel: CompressLevel
  didReduceSize: boolean
  fileName: string
  inputSize: number
  outputSize: number
  sizeDelta: number
  sizeDeltaRatio: number
  sourceFileName: string
  sourcePageCount: number
}

const COMPRESSION_PRESETS: Record<CompressLevel, CompressionPreset> = {
  low: {
    jpegQuality: 0.82,
    renderScale: 1.25,
  },
  medium: {
    jpegQuality: 0.68,
    renderScale: 1,
  },
  high: {
    jpegQuality: 0.5,
    renderScale: 0.8,
  },
}

GlobalWorkerOptions.workerSrc = pdfWorkerUrl

export async function compressPdf(
  file: File,
  level: CompressLevel,
  options: CompressPdfOptions = {},
): Promise<CompressPdfResult> {
  const preset = COMPRESSION_PRESETS[level]

  if (!preset) {
    throw new Error("Choose a compression level before starting.")
  }

  const sourceBuffer = await file.arrayBuffer()
  const loadingTask = getDocument({
    data: new Uint8Array(sourceBuffer),
  })
  let sourcePdf: PDFDocumentProxy | null = null

  try {
    sourcePdf = await loadingTask.promise

    if (sourcePdf.numPages < 1) {
      throw new Error(
        "The selected PDF does not contain any pages to compress.",
      )
    }

    const compressedPdf = await PDFDocument.create()

    options.onProgress?.({
      completedPageCount: 0,
      totalPageCount: sourcePdf.numPages,
    })

    // Rebuild the document from rendered page images so the compression logic
    // stays isolated and can later be replaced by a stronger desktop pipeline.
    for (
      let pageNumber = 1;
      pageNumber <= sourcePdf.numPages;
      pageNumber += 1
    ) {
      const page = await sourcePdf.getPage(pageNumber)
      const originalViewport = page.getViewport({ scale: 1 })
      const renderViewport = page.getViewport({ scale: preset.renderScale })
      const pageImage = await renderPageToJpeg(
        page,
        renderViewport,
        preset.jpegQuality,
      )
      const embeddedImage = await compressedPdf.embedJpg(
        await pageImage.arrayBuffer(),
      )
      const compressedPage = compressedPdf.addPage([
        originalViewport.width,
        originalViewport.height,
      ])

      compressedPage.drawImage(embeddedImage, {
        x: 0,
        y: 0,
        width: originalViewport.width,
        height: originalViewport.height,
      })
      page.cleanup()

      options.onProgress?.({
        completedPageCount: pageNumber,
        totalPageCount: sourcePdf.numPages,
      })

      await waitForNextFrame()
    }

    const compressedBytes = await compressedPdf.save()
    const compressedBuffer = new ArrayBuffer(compressedBytes.byteLength)

    new Uint8Array(compressedBuffer).set(compressedBytes)

    const compressedBlob = new Blob([compressedBuffer], { type: PDF_MIME_TYPE })
    const inputSize = file.size
    const outputSize = compressedBlob.size
    const sizeDelta = inputSize - outputSize
    const sizeDeltaRatio = inputSize > 0 ? sizeDelta / inputSize : 0

    return {
      blob: compressedBlob,
      compressionLevel: level,
      didReduceSize: sizeDelta > 0,
      fileName: buildCompressedFileName(file.name, level),
      inputSize,
      outputSize,
      sizeDelta,
      sizeDeltaRatio,
      sourceFileName: file.name,
      sourcePageCount: sourcePdf.numPages,
    }
  } catch (error) {
    throw createCompressionError(error)
  } finally {
    if (sourcePdf) {
      await sourcePdf.destroy().catch(() => undefined)
    } else {
      await loadingTask.destroy().catch(() => undefined)
    }
  }
}

async function renderPageToJpeg(
  page: PDFPageProxy,
  viewport: PageViewport,
  quality: number,
) {
  const canvas = document.createElement("canvas")

  canvas.width = Math.max(1, Math.ceil(viewport.width))
  canvas.height = Math.max(1, Math.ceil(viewport.height))

  const context = canvas.getContext("2d", { alpha: false })

  if (!context) {
    throw new Error("Your browser could not create a canvas for compression.")
  }

  context.fillStyle = "#ffffff"
  context.fillRect(0, 0, canvas.width, canvas.height)

  await page.render({
    canvasContext: context,
    viewport,
  }).promise

  const pageImage = await canvasToBlob(canvas, "image/jpeg", quality)

  canvas.width = 0
  canvas.height = 0

  return pageImage
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number,
) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob)

          return
        }

        reject(new Error("The compressed PDF could not be encoded locally."))
      },
      type,
      quality,
    )
  })
}

function buildCompressedFileName(sourceFileName: string, level: CompressLevel) {
  const baseName = sourceFileName.replace(/\.pdf$/i, "")

  return `${baseName}-compressed-${level}.pdf`
}

function createCompressionError(error: unknown) {
  if (error instanceof Error) {
    if (
      error.name === "PasswordException" ||
      error.message.toLowerCase().includes("password")
    ) {
      return new Error(
        "This PDF is password protected and cannot be compressed locally right now.",
      )
    }

    if (error.name === "InvalidPDFException") {
      return new Error("The selected file could not be read as a valid PDF.")
    }

    if (error.message) {
      return new Error(error.message)
    }
  }

  return new Error(
    "The selected PDF could not be compressed locally. Try again with a different file.",
  )
}

function waitForNextFrame() {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => resolve())
  })
}
