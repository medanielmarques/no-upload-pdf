import { GitMerge } from "@phosphor-icons/react"
import { useState } from "react"

import { FileDropzone } from "@/components/file-dropzone"
import { SelectedFileList } from "@/components/selected-file-list"
import { StatusMessage } from "@/components/status-message"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { downloadBlob } from "@/lib/download"
import { formatBytes, formatFileCount } from "@/lib/format"
import {
  type MergePdfProgress,
  type MergePdfResult,
  mergePdfFiles,
} from "@/lib/pdf/merge-pdf"
import type { SelectedPdfFile, StatusTone } from "@/types/pdf"

const MINIMUM_MERGE_FILES = 2
const DEFAULT_MERGE_ERROR =
  "The selected PDFs could not be merged locally. Try again with different files."

type MergeToolProps = {
  files: SelectedPdfFile[]
  onFilesSelected: (files: File[]) => void
  onRemoveFile: (fileId: string) => void
  onMoveFile: (fileId: string, direction: "up" | "down") => void
}

type MergeToolStatus = {
  badgeLabel: string
  description: string
  isLoading?: boolean
  progress?: number
  title: string
  tone: StatusTone
}

type MergeSummaryMetricProps = {
  label: string
  value: string
}

type MergeToolError = {
  message: string
  queueKey: string
}

type MergeToolResult = {
  data: MergePdfResult
  queueKey: string
}

function MergeTool({
  files,
  onFilesSelected,
  onRemoveFile,
  onMoveFile,
}: MergeToolProps) {
  const [isMerging, setIsMerging] = useState(false)
  const [mergeError, setMergeError] = useState<MergeToolError | null>(null)
  const [mergeProgress, setMergeProgress] = useState<MergePdfProgress | null>(
    null,
  )
  const [mergeResult, setMergeResult] = useState<MergeToolResult | null>(null)
  const queueKey = getMergeQueueKey(files)
  const hasBlockedFiles = files.some((file) => file.status !== "ready")
  const canMerge =
    files.length >= MINIMUM_MERGE_FILES && !hasBlockedFiles && !isMerging
  const currentMergeError =
    mergeError?.queueKey === queueKey ? mergeError.message : null
  const currentMergeResult =
    mergeResult?.queueKey === queueKey ? mergeResult.data : null
  const status = getMergeToolStatus({
    fileCount: files.length,
    hasBlockedFiles,
    isMerging,
    mergeError: currentMergeError,
    mergeProgress,
    mergeResult: currentMergeResult,
  })

  async function handleMerge() {
    if (!canMerge) {
      return
    }

    const sourceFiles = files.map((file) => file.file)
    const queueKeyAtStart = queueKey

    setIsMerging(true)
    setMergeError(null)
    setMergeResult(null)
    setMergeProgress({
      completedFileCount: 0,
      totalFileCount: sourceFiles.length,
    })

    try {
      const nextResult = await mergePdfFiles(sourceFiles, {
        onProgress: setMergeProgress,
      })

      setMergeResult({
        data: nextResult,
        queueKey: queueKeyAtStart,
      })
    } catch (error) {
      const nextError =
        error instanceof Error && error.message
          ? error.message
          : DEFAULT_MERGE_ERROR

      setMergeError({
        message: nextError,
        queueKey: queueKeyAtStart,
      })
    } finally {
      setIsMerging(false)
      setMergeProgress(null)
    }
  }

  function handleDownloadMergedPdf() {
    if (!currentMergeResult) {
      return
    }

    downloadBlob(currentMergeResult.blob, currentMergeResult.fileName)
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.9fr)]">
      <div className="rounded-xl border border-border bg-white p-6">
        <FileDropzone
          title="Add PDFs to merge"
          description="Drag and drop or browse to add files."
          selectedFiles={files}
          allowMultiple
          disabled={isMerging}
          onFilesSelected={onFilesSelected}
        />
      </div>

      <div className="flex flex-col gap-6">
        <SelectedFileList
          files={files}
          title="Merge queue"
          description="Order determines the final document."
          emptyTitle="No files yet"
          emptyDescription="Add at least two PDFs to start."
          showOrder
          disableActions={isMerging}
          onRemove={onRemoveFile}
          onMoveUp={(fileId) => onMoveFile(fileId, "up")}
          onMoveDown={(fileId) => onMoveFile(fileId, "down")}
        />

        <div className="rounded-xl border border-border bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-border border-b px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex size-7 items-center justify-center rounded-lg bg-accent/8">
                <GitMerge size={14} weight="duotone" className="text-accent" />
              </div>
              <p className="font-semibold text-[15px]">Merged output</p>
            </div>
            <Badge
              variant="outline"
              className="font-mono text-[10px] text-muted-foreground"
            >
              {status.badgeLabel}
            </Badge>
          </div>
          <div className="space-y-4 p-4">
            <StatusMessage
              tone={status.tone}
              title={status.title}
              description={status.description}
              isLoading={status.isLoading}
              progress={status.progress}
            />

            {currentMergeResult ? (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <MergeSummaryMetric
                    label="Input queue"
                    value={formatFileCount(currentMergeResult.inputFileCount)}
                  />
                  <MergeSummaryMetric
                    label="Total pages"
                    value={formatPageCount(currentMergeResult.pageCount)}
                  />
                  <MergeSummaryMetric
                    label="Output size"
                    value={formatBytes(currentMergeResult.size)}
                  />
                </div>

                <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
                  <p className="mb-1 font-mono text-[10px] text-muted-foreground uppercase tracking-widest">
                    File name
                  </p>
                  <p
                    className="truncate font-medium font-mono text-[12px]"
                    title={currentMergeResult.fileName}
                  >
                    {currentMergeResult.fileName}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="bg-accent text-accent-foreground shadow-[0_1px_3px_rgba(232,97,60,0.3)] hover:bg-accent/90"
                    onClick={handleDownloadMergedPdf}
                  >
                    Download merged PDF
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleMerge}
                    disabled={!canMerge}
                  >
                    Merge again
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={handleMerge}
                disabled={!canMerge}
              >
                Merge PDFs
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function MergeSummaryMetric({ label, value }: MergeSummaryMetricProps) {
  return (
    <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
      <p className="mb-1 font-mono text-[10px] text-muted-foreground uppercase tracking-widest">
        {label}
      </p>
      <p className="truncate font-medium font-mono text-[13px]" title={value}>
        {value}
      </p>
    </div>
  )
}

function formatPageCount(pageCount: number) {
  return `${pageCount} page${pageCount === 1 ? "" : "s"}`
}

function getMergeQueueKey(files: SelectedPdfFile[]) {
  return files.map((file) => file.id).join(":")
}

function getMergeToolStatus({
  fileCount,
  hasBlockedFiles,
  isMerging,
  mergeError,
  mergeProgress,
  mergeResult,
}: {
  fileCount: number
  hasBlockedFiles: boolean
  isMerging: boolean
  mergeError: string | null
  mergeProgress: MergePdfProgress | null
  mergeResult: MergePdfResult | null
}): MergeToolStatus {
  if (isMerging) {
    const completedFileCount = mergeProgress?.completedFileCount ?? 0
    const totalFileCount = mergeProgress?.totalFileCount ?? fileCount
    const progress =
      totalFileCount > 0
        ? Math.round((completedFileCount / totalFileCount) * 100)
        : 0

    return {
      badgeLabel: "Working",
      tone: "info",
      title: "Merging…",
      description: `${completedFileCount} of ${totalFileCount} PDFs processed.`,
      isLoading: true,
      progress,
    }
  }

  if (mergeError) {
    return {
      badgeLabel: "Needs attention",
      tone: "error",
      title: "Merge failed",
      description: mergeError,
    }
  }

  if (mergeResult) {
    return {
      badgeLabel: "Ready to download",
      tone: "success",
      title: "Merged PDF ready",
      description: `${formatFileCount(mergeResult.inputFileCount)} combined — ${formatPageCount(mergeResult.pageCount)}.`,
    }
  }

  if (fileCount === 0) {
    return {
      badgeLabel: "Waiting on files",
      tone: "info",
      title: "Add at least two PDFs",
      description: "The queue order sets the final document order.",
    }
  }

  if (fileCount === 1) {
    return {
      badgeLabel: "Waiting on files",
      tone: "warning",
      title: "Add one more PDF",
      description: "Merge requires at least two files.",
    }
  }

  if (hasBlockedFiles) {
    return {
      badgeLabel: "Needs attention",
      tone: "warning",
      title: "Resolve file issues first",
      description: "All files in the queue must be ready before merging.",
    }
  }

  return {
    badgeLabel: "Ready",
    tone: "success",
    title: "Ready to merge",
    description: "Files are in order. Click merge when ready.",
  }
}

export { MergeTool }
