import { FilePdf, UploadSimple } from "@phosphor-icons/react"
import { type KeyboardEvent, useId, useRef, useState } from "react"

import { StatusMessage } from "@/components/status-message"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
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
  helperText,
  selectedFiles = [],
  allowMultiple = true,
  maxFiles,
  disabled = false,
  isLoading = false,
  loadingTitle = "Preparing…",
  loadingDescription = "Processing your selection.",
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
          "rounded-2xl border-2 border-border border-dashed bg-white p-10 text-center transition-colors",
          disabled && "cursor-not-allowed opacity-60",
          !disabled &&
            "cursor-pointer hover:border-accent/40 hover:bg-accent/[0.03]",
          isDragging && "border-accent/60 bg-accent/5",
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
        <div className="flex flex-col items-center gap-4">
          <div
            className={cn(
              "flex size-12 items-center justify-center rounded-xl bg-accent/8 transition-colors",
              isDragging && "bg-accent/15",
            )}
          >
            <UploadSimple
              size={24}
              weight="duotone"
              className={cn(
                "text-accent transition-transform",
                isLoading && "animate-pulse",
                isDragging && "scale-110",
              )}
            />
          </div>
          <div className="space-y-1">
            <p
              id={`${inputId}-title`}
              className="font-semibold text-[15px] tracking-tight"
            >
              {title}
            </p>
            <p className="text-muted-foreground text-sm">{description}</p>
            {helperText ? (
              <p className="text-muted-foreground/70 text-xs">{helperText}</p>
            ) : null}
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="pointer-events-none"
            tabIndex={-1}
          >
            {selectionLabel}
          </Button>
          {hasSelectedFiles ? (
            <div className="flex flex-wrap justify-center gap-2">
              {previewFiles.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 px-2.5 py-1.5"
                >
                  <FilePdf size={13} className="shrink-0 text-accent" />
                  <span className="max-w-40 truncate font-mono text-[11px]">
                    {file.name}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {formatBytes(file.size)}
                  </span>
                </div>
              ))}
              {hiddenPreviewCount > 0 ? (
                <Badge
                  variant="outline"
                  className="border-border font-mono text-[10px]"
                >
                  +{hiddenPreviewCount} more file
                  {hiddenPreviewCount === 1 ? "" : "s"}
                </Badge>
              ) : null}
            </div>
          ) : null}
        </div>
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
