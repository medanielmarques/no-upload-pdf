import { FilePdf, UploadSimple } from "@phosphor-icons/react"
import { type KeyboardEvent, useId, useRef, useState } from "react"

import { StatusMessage } from "@/components/status-message"
import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import {
  PDF_ACCEPT,
  summarizePdfValidationErrors,
  validatePdfFiles,
} from "@/lib/files"
import { formatBytes } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { SelectedPdfFile } from "@/types/pdf"

type FileDropzoneProps = React.ComponentProps<"div"> & {
  title: string
  description: string
  helperText?: string
  selectedFiles?: SelectedPdfFile[]
  allowMultiple?: boolean
  maxFiles?: number
  disabled?: boolean
  isLoading?: boolean
  loadingTitle?: string
  loadingDescription?: string
  error?: string | null
  onFilesSelected: (files: File[]) => void
}

function FileDropzone({
  className,
  title,
  description,
  helperText = "Click to browse or drag and drop PDFs here.",
  selectedFiles = [],
  allowMultiple = true,
  maxFiles,
  disabled = false,
  isLoading = false,
  loadingTitle = "Preparing files",
  loadingDescription = "Your PDF selection is being prepared locally.",
  error = null,
  onFilesSelected,
  ...props
}: FileDropzoneProps) {
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [validationMessage, setValidationMessage] = useState<string | null>(
    null,
  )
  const hasSelectedFiles = selectedFiles.length > 0
  const previewFiles = selectedFiles.slice(0, 3)
  const hiddenPreviewCount = selectedFiles.length - previewFiles.length
  const selectionLabel = allowMultiple ? "Select PDFs" : "Select a PDF"
  const selectionModeLabel = allowMultiple ? "Multiple PDFs" : "Single PDF"
  const statusDescription = error ?? validationMessage

  function openFilePicker() {
    if (disabled) {
      return
    }

    inputRef.current?.click()
  }

  function handleFileSelection(fileList: FileList | null) {
    if (!fileList) {
      return
    }

    const { acceptedFiles, errors } = validatePdfFiles(Array.from(fileList), {
      allowMultiple,
      maxFiles,
    })
    const nextValidationMessage = summarizePdfValidationErrors(errors)

    setValidationMessage(nextValidationMessage)

    if (acceptedFiles.length > 0) {
      onFilesSelected(acceptedFiles)
    }
  }

  function handleInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    handleFileSelection(event.target.files)
    event.target.value = ""
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const isOpenKey = event.key === "Enter" || event.key === " "

    if (!isOpenKey) {
      return
    }

    event.preventDefault()
    openFilePicker()
  }

  return (
    <div className={cn("space-y-3", className)} {...props}>
      <input
        id={inputId}
        ref={inputRef}
        type="file"
        accept={PDF_ACCEPT}
        multiple={allowMultiple}
        className="sr-only"
        onChange={handleInputChange}
      />
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-disabled={disabled}
        aria-labelledby={`${inputId}-title`}
        className={cn(
          "rounded-none border border-dashed transition-colors",
          disabled && "cursor-not-allowed opacity-60",
          !disabled && "cursor-pointer",
          isDragging && "border-primary bg-muted/40",
        )}
        onClick={openFilePicker}
        onKeyDown={handleKeyDown}
        onDragEnter={(event) => {
          event.preventDefault()
          if (!disabled) {
            setIsDragging(true)
          }
        }}
        onDragLeave={() => {
          setIsDragging(false)
        }}
        onDragOver={(event) => {
          event.preventDefault()
          event.dataTransfer.dropEffect = "copy"
          if (!disabled) {
            setIsDragging(true)
          }
        }}
        onDrop={(event) => {
          event.preventDefault()
          setIsDragging(false)

          if (!disabled) {
            handleFileSelection(event.dataTransfer.files)
          }
        }}
      >
        <Empty className="border-0 px-4 py-8 sm:px-6">
          <EmptyHeader className="gap-3">
            <EmptyMedia
              variant="icon"
              className={cn(
                isDragging && "bg-primary text-primary-foreground",
                isLoading && "bg-muted text-foreground",
              )}
            >
              {isLoading ? (
                <UploadSimple className="animate-pulse" />
              ) : (
                <UploadSimple />
              )}
            </EmptyMedia>
            <EmptyTitle id={`${inputId}-title`}>{title}</EmptyTitle>
            <EmptyDescription>{description}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent className="max-w-2xl gap-3">
            <div className="flex flex-wrap justify-center gap-2">
              <Badge variant="outline">{selectionModeLabel}</Badge>
              <Badge variant="outline">PDF only</Badge>
              {typeof maxFiles === "number" ? (
                <Badge variant="outline">
                  Up to {maxFiles} file{maxFiles === 1 ? "" : "s"}
                </Badge>
              ) : null}
            </div>
            <p className="text-muted-foreground text-xs/relaxed">
              {helperText}
            </p>
            <span
              className={cn(
                buttonVariants({ size: "sm" }),
                "pointer-events-none",
              )}
            >
              {selectionLabel}
            </span>
            {hasSelectedFiles ? (
              <div className="flex flex-wrap justify-center gap-2">
                {previewFiles.map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center gap-2 border bg-card px-2 py-1 text-xs"
                  >
                    <FilePdf className="size-3.5 shrink-0 text-muted-foreground" />
                    <span className="max-w-40 truncate">{file.name}</span>
                    <span className="text-muted-foreground">
                      {formatBytes(file.size)}
                    </span>
                  </div>
                ))}
                {hiddenPreviewCount > 0 ? (
                  <Badge variant="outline">
                    +{hiddenPreviewCount} more file
                    {hiddenPreviewCount === 1 ? "" : "s"}
                  </Badge>
                ) : null}
              </div>
            ) : null}
          </EmptyContent>
        </Empty>
      </div>
      {isLoading ? (
        <StatusMessage
          isLoading
          title={loadingTitle}
          description={loadingDescription}
        />
      ) : null}
      {statusDescription ? (
        <StatusMessage
          tone="error"
          title="Selection issue"
          description={statusDescription}
        />
      ) : null}
    </div>
  )
}

export { FileDropzone }
