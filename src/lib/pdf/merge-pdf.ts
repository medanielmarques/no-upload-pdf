import { PDFDocument } from "pdf-lib"

export type MergePdfProgress = {
  completedFileCount: number
  totalFileCount: number
}

export type MergePdfOptions = {
  onProgress?: (progress: MergePdfProgress) => void
}

export type MergePdfResult = {
  blob: Blob
  fileName: string
  inputFileCount: number
  pageCount: number
  size: number
}

export async function mergePdfFiles(
  files: File[],
  options: MergePdfOptions = {},
): Promise<MergePdfResult> {
  if (files.length === 0) {
    throw new Error("Select at least one PDF before starting the merge.")
  }

  const mergedPdf = await PDFDocument.create()
  let mergedPageCount = 0

  options.onProgress?.({
    completedFileCount: 0,
    totalFileCount: files.length,
  })

  for (const [index, file] of files.entries()) {
    const sourceBytes = await file.arrayBuffer()
    const sourcePdf = await PDFDocument.load(sourceBytes)
    const pageIndices = sourcePdf.getPageIndices()
    const copiedPages = await mergedPdf.copyPages(sourcePdf, pageIndices)

    for (const page of copiedPages) {
      mergedPdf.addPage(page)
    }

    mergedPageCount += copiedPages.length
    options.onProgress?.({
      completedFileCount: index + 1,
      totalFileCount: files.length,
    })
  }

  const mergedBytes = await mergedPdf.save()
  const mergedBuffer = new ArrayBuffer(mergedBytes.byteLength)

  new Uint8Array(mergedBuffer).set(mergedBytes)

  const mergedBlob = new Blob([mergedBuffer], { type: "application/pdf" })

  return {
    blob: mergedBlob,
    fileName: buildMergedFileName(files),
    inputFileCount: files.length,
    pageCount: mergedPageCount,
    size: mergedBlob.size,
  }
}

function buildMergedFileName(files: File[]) {
  const [firstFile] = files
  const firstFileName = firstFile?.name ?? "merged-document.pdf"
  const baseName = firstFileName.replace(/\.pdf$/i, "")

  return `${baseName}-merged.pdf`
}
