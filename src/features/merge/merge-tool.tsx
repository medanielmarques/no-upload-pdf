import { useState } from "react"

import { FileDropzone } from "@/components/file-dropzone"
import { SelectedFileList } from "@/components/selected-file-list"
import { StatusMessage } from "@/components/status-message"
import { ToolHeader } from "@/components/tool-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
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
      <Card className="border">
        <CardContent className="space-y-5 pt-4">
          <ToolHeader
            title="Combine PDFs in a single local workflow"
            description="Add multiple PDFs, arrange them in the final order, and merge them into one local download without uploading anything."
            badge="Order matters"
            action={
              <Badge variant="outline">{formatFileCount(files.length)}</Badge>
            }
          />
          <FileDropzone
            title="Drop PDFs for merge"
            description="Select the PDFs you want to combine. You can keep adding more files as you build the final order."
            helperText="PDF only. Drag files here or browse from your device. The merged file is created entirely in the browser."
            selectedFiles={files}
            allowMultiple
            disabled={isMerging}
            onFilesSelected={onFilesSelected}
          />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-6">
        <SelectedFileList
          files={files}
          title="Merge queue"
          description="The final PDF follows this exact top-to-bottom order. Use the arrows to adjust the queue before processing."
          emptyTitle="Build your merge queue"
          emptyDescription="Add at least two PDFs to merge them into one local download."
          showOrder
          disableActions={isMerging}
          onRemove={onRemoveFile}
          onMoveUp={(fileId) => onMoveFile(fileId, "up")}
          onMoveDown={(fileId) => onMoveFile(fileId, "down")}
        />

        <Card className="border">
          <CardHeader className="gap-3 border-b">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle>Merged output</CardTitle>
                <CardDescription>
                  Run the ordered queue locally and download one combined PDF.
                </CardDescription>
              </div>
              <Badge variant="outline">{status.badgeLabel}</Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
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

                <div className="space-y-1 border bg-muted/20 px-3 py-2">
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
                    File name
                  </p>
                  <p
                    className="truncate font-medium text-xs"
                    title={currentMergeResult.fileName}
                  >
                    {currentMergeResult.fileName}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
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
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

function MergeSummaryMetric({ label, value }: MergeSummaryMetricProps) {
  return (
    <div className="space-y-1 border bg-muted/20 px-3 py-2">
      <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
        {label}
      </p>
      <p className="truncate font-medium text-xs" title={value}>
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
      title: "Merging PDFs locally",
      description: `Processed ${completedFileCount} of ${totalFileCount} PDFs. Keep this tab open until the combined file is ready.`,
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
      description: `Combined ${formatFileCount(mergeResult.inputFileCount)} into one PDF with ${formatPageCount(mergeResult.pageCount)}.`,
    }
  }

  if (fileCount === 0) {
    return {
      badgeLabel: "Waiting on files",
      tone: "info",
      title: "Build your merge queue",
      description:
        "Add at least two PDFs. The queue order from top to bottom becomes the final document.",
    }
  }

  if (fileCount === 1) {
    return {
      badgeLabel: "Waiting on files",
      tone: "warning",
      title: "Add one more PDF",
      description:
        "Merge needs at least two PDFs before the local processing step can start.",
    }
  }

  if (hasBlockedFiles) {
    return {
      badgeLabel: "Needs attention",
      tone: "warning",
      title: "Resolve file issues first",
      description:
        "Every PDF in the queue needs to be ready before the merge can run.",
    }
  }

  return {
    badgeLabel: "Ready",
    tone: "success",
    title: "Ready to merge",
    description:
      "The queue is set. Merge will follow the exact top-to-bottom order shown above.",
  }
}

export { MergeTool }
