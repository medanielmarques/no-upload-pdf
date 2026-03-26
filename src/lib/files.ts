import type {
  PdfSelectionOptions,
  PdfSelectionResult,
  PdfValidationError,
  SelectedPdfFile,
} from "@/types/pdf"

const PDF_MIME_TYPE = "application/pdf"
const PDF_EXTENSION = ".pdf"

export const PDF_ACCEPT = `${PDF_MIME_TYPE},${PDF_EXTENSION}`

export function isPdfFile(file: File) {
  const normalizedName = file.name.toLowerCase()
  const hasPdfMimeType = file.type === PDF_MIME_TYPE
  const hasPdfExtension = normalizedName.endsWith(PDF_EXTENSION)

  return hasPdfMimeType || hasPdfExtension
}

export function validatePdfFiles(
  files: File[],
  options: PdfSelectionOptions = {},
): PdfSelectionResult {
  const { allowMultiple = true, maxFiles } = options
  const fileLimit = allowMultiple ? maxFiles : 1
  const acceptedFiles: File[] = []
  const errors: PdfValidationError[] = []

  for (const file of files) {
    const hasReachedFileLimit =
      typeof fileLimit === "number" && acceptedFiles.length >= fileLimit

    if (hasReachedFileLimit) {
      errors.push({
        code: "too-many-files",
        message: `Only ${fileLimit} PDF${fileLimit === 1 ? "" : "s"} can be selected here.`,
      })
      continue
    }

    if (!isPdfFile(file)) {
      errors.push({
        code: "invalid-type",
        fileName: file.name,
        message: `${file.name} is not a PDF file.`,
      })
      continue
    }

    acceptedFiles.push(file)
  }

  return { acceptedFiles, errors }
}

export function createSelectedPdfFiles(files: File[]): SelectedPdfFile[] {
  return files.map((file) => ({
    id: crypto.randomUUID(),
    file,
    name: file.name,
    size: file.size,
    type: file.type || PDF_MIME_TYPE,
    lastModified: file.lastModified,
    status: "ready",
  }))
}

export function summarizePdfValidationErrors(errors: PdfValidationError[]) {
  const [firstError, ...remainingErrors] = errors

  if (!firstError) {
    return null
  }

  if (remainingErrors.length === 0) {
    return firstError.message
  }

  return `${firstError.message} + ${remainingErrors.length} more issue${remainingErrors.length === 1 ? "" : "s"}.`
}
