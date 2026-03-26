export type PdfTool = "merge" | "split" | "compress"

export type PdfFileStatus = "ready" | "loading" | "error"

export type PdfValidationErrorCode = "invalid-type" | "too-many-files"

export type PdfValidationError = {
  code: PdfValidationErrorCode
  message: string
  fileName?: string
}

export type PdfSelectionOptions = {
  allowMultiple?: boolean
  maxFiles?: number
}

export type PdfSelectionResult = {
  acceptedFiles: File[]
  errors: PdfValidationError[]
}

export type SelectedPdfFile = {
  id: string
  file: File
  name: string
  size: number
  type: string
  lastModified: number
  pageCount?: number
  status: PdfFileStatus
  errorMessage?: string
}

export type StatusTone = "info" | "success" | "warning" | "error"
