import { ArrowsIn } from "@phosphor-icons/react"
import { useState } from "react"

import { FileDropzone } from "@/components/file-dropzone"
import { SelectedFileList } from "@/components/selected-file-list"
import { StatusMessage } from "@/components/status-message"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { downloadBlob } from "@/lib/download"
import { formatBytes } from "@/lib/format"
import {
  type CompressLevel,
  type CompressPdfProgress,
  type CompressPdfResult,
  compressPdf,
} from "@/lib/pdf/compress-pdf"
import type { SelectedPdfFile, StatusTone } from "@/types/pdf"

const DEFAULT_COMPRESS_ERROR =
  "The selected PDF could not be compressed locally. Try again with a different file."

const COMPRESSION_LEVEL_ORDER: CompressLevel[] = ["low", "medium", "high"]

const COMPRESSION_LEVEL_OPTIONS: Record<
  CompressLevel,
  {
    description: string
    label: string
  }
> = {
  low: {
    label: "Low",
    description: "Less reduction, better quality.",
  },
  medium: {
    label: "Medium",
    description: "Balanced reduction.",
  },
  high: {
    label: "High",
    description: "Smallest output, may affect quality.",
  },
}

type CompressToolProps = {
  files: SelectedPdfFile[]
  onFilesSelected: (files: File[]) => void
  onRemoveFile: (fileId: string) => void
}

type CompressToolStatus = {
  badgeLabel: string
  description: string
  isLoading?: boolean
  progress?: number
  title: string
  tone: StatusTone
}

type CompressToolError = {
  message: string
  runKey: string
}

type CompressToolResultState = {
  data: CompressPdfResult
  runKey: string
}

type CompressSummaryMetricProps = {
  label: string
  value: string
}

function CompressTool({
  files,
  onFilesSelected,
  onRemoveFile,
}: CompressToolProps) {
  const [compressionLevel, setCompressionLevel] =
    useState<CompressLevel>("medium")
  const [isCompressing, setIsCompressing] = useState(false)
  const [compressProgress, setCompressProgress] =
    useState<CompressPdfProgress | null>(null)
  const [compressError, setCompressError] = useState<CompressToolError | null>(
    null,
  )
  const [compressResult, setCompressResult] =
    useState<CompressToolResultState | null>(null)
  const sourceFile = files[0] ?? null
  const currentRunKey = getCompressRunKey(
    sourceFile?.id ?? "",
    compressionLevel,
  )
  const currentCompressError =
    compressError?.runKey === currentRunKey ? compressError.message : null
  const currentCompressResult =
    compressResult?.runKey === currentRunKey ? compressResult.data : null
  const selectedLevelOption = getCompressionLevelOption(compressionLevel)
  const canCompress = Boolean(sourceFile) && !isCompressing
  const sourceListFiles = getCompressionSourceListFiles(
    sourceFile,
    currentCompressResult,
  )
  const status = getCompressToolStatus({
    compressLevel: compressionLevel,
    compressProgress,
    currentCompressError,
    currentCompressResult,
    isCompressing,
    sourceFile,
  })

  async function handleCompress() {
    if (!sourceFile || !canCompress) {
      return
    }

    const runKeyAtStart = currentRunKey

    setIsCompressing(true)
    setCompressError(null)
    setCompressResult(null)
    setCompressProgress({
      completedPageCount: 0,
      totalPageCount: 0,
    })

    try {
      const nextResult = await compressPdf(sourceFile.file, compressionLevel, {
        onProgress: setCompressProgress,
      })

      setCompressResult({
        data: nextResult,
        runKey: runKeyAtStart,
      })
    } catch (error) {
      setCompressError({
        message: getErrorMessage(error, DEFAULT_COMPRESS_ERROR),
        runKey: runKeyAtStart,
      })
    } finally {
      setIsCompressing(false)
      setCompressProgress(null)
    }
  }

  function handleDownloadCompressedPdf() {
    if (!currentCompressResult) {
      return
    }

    downloadBlob(currentCompressResult.blob, currentCompressResult.fileName)
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.9fr)]">
      <div className="space-y-6">
        <div className="rounded-xl border border-border bg-white p-6">
          <FileDropzone
            title="Choose a PDF to compress"
            description="Drag and drop or browse to select a file."
            selectedFiles={sourceListFiles}
            allowMultiple={false}
            maxFiles={1}
            disabled={isCompressing}
            onFilesSelected={onFilesSelected}
          />
        </div>

        <div className="space-y-4 rounded-xl border border-border bg-white p-6">
          <div>
            <p className="mb-1 font-mono text-[10px] text-accent uppercase tracking-widest">
              Settings
            </p>
            <p className="font-semibold text-[15px]">Compression level</p>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            {COMPRESSION_LEVEL_ORDER.map((level) => {
              const option = COMPRESSION_LEVEL_OPTIONS[level]
              const isActive = compressionLevel === level

              return (
                <button
                  key={level}
                  type="button"
                  disabled={isCompressing}
                  className={[
                    "cursor-pointer rounded-lg border px-3 py-3 text-left transition-colors disabled:opacity-50",
                    isActive
                      ? "border-accent/40 bg-accent/5 text-foreground"
                      : "border-border bg-white hover:border-border/70 hover:bg-muted/40",
                  ].join(" ")}
                  onClick={() => setCompressionLevel(level)}
                >
                  <span className="block font-semibold text-sm">
                    {option.label}
                  </span>
                  <span className="mt-0.5 block whitespace-normal text-[11px] text-muted-foreground">
                    {option.description}
                  </span>
                </button>
              )
            })}
          </div>

          <StatusMessage
            tone={sourceFile ? "info" : "warning"}
            title={
              sourceFile
                ? `${selectedLevelOption.label} compression selected`
                : "Choose a PDF first"
            }
            description={
              sourceFile
                ? selectedLevelOption.description
                : "Select a PDF to enable compression."
            }
          />

          {sourceFile ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <CompressSummaryMetric
                label="Original size"
                value={formatBytes(sourceFile.size)}
              />
              <CompressSummaryMetric
                label="Selected level"
                value={selectedLevelOption.label}
              />
            </div>
          ) : null}
        </div>
      </div>

      <div className="flex flex-col gap-6">
        <SelectedFileList
          files={sourceListFiles}
          title="Source"
          description="File to be compressed."
          emptyTitle="No file selected"
          emptyDescription="Choose a PDF to get started."
          disableActions={isCompressing}
          onRemove={onRemoveFile}
        />

        <div className="rounded-xl border border-border bg-white">
          <div className="flex flex-wrap items-center justify-between gap-3 border-border border-b px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex size-7 items-center justify-center rounded-lg bg-accent/8">
                <ArrowsIn size={14} weight="duotone" className="text-accent" />
              </div>
              <p className="font-semibold text-[15px]">Compressed output</p>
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

            {currentCompressResult ? (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <CompressSummaryMetric
                    label="Original size"
                    value={formatBytes(currentCompressResult.inputSize)}
                  />
                  <CompressSummaryMetric
                    label="Compressed size"
                    value={formatBytes(currentCompressResult.outputSize)}
                  />
                  <CompressSummaryMetric
                    label="Size change"
                    value={formatSizeChange(currentCompressResult)}
                  />
                  <CompressSummaryMetric
                    label="Pages"
                    value={formatPageCount(
                      currentCompressResult.sourcePageCount,
                    )}
                  />
                </div>
                <CompressSummaryMetric
                  label="Level"
                  value={
                    getCompressionLevelOption(
                      currentCompressResult.compressionLevel,
                    ).label
                  }
                />

                <div className="rounded-lg border border-border bg-muted/30 px-3 py-2.5">
                  <p className="mb-1 font-mono text-[10px] text-muted-foreground uppercase tracking-widest">
                    File name
                  </p>
                  <p
                    className="truncate font-medium font-mono text-[12px]"
                    title={currentCompressResult.fileName}
                  >
                    {currentCompressResult.fileName}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="bg-accent text-accent-foreground shadow-[0_1px_3px_rgba(232,97,60,0.3)] hover:bg-accent/90"
                    onClick={handleDownloadCompressedPdf}
                  >
                    Download compressed PDF
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCompress}
                    disabled={!canCompress}
                  >
                    Compress again
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={handleCompress}
                disabled={!canCompress}
              >
                Compress PDF
              </Button>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function CompressSummaryMetric({ label, value }: CompressSummaryMetricProps) {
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

function getCompressRunKey(
  sourceFileId: string,
  compressionLevel: CompressLevel,
) {
  return `${sourceFileId}:${compressionLevel}`
}

function getCompressToolStatus({
  compressLevel,
  compressProgress,
  currentCompressError,
  currentCompressResult,
  isCompressing,
  sourceFile,
}: {
  compressLevel: CompressLevel
  compressProgress: CompressPdfProgress | null
  currentCompressError: string | null
  currentCompressResult: CompressPdfResult | null
  isCompressing: boolean
  sourceFile: SelectedPdfFile | null
}): CompressToolStatus {
  if (!sourceFile) {
    return {
      badgeLabel: "Waiting on file",
      tone: "info",
      title: "Choose a source PDF",
      description: "Select a PDF to start compression.",
    }
  }

  if (isCompressing) {
    const completedPageCount = compressProgress?.completedPageCount ?? 0
    const totalPageCount = compressProgress?.totalPageCount ?? 0
    const progress =
      totalPageCount > 0
        ? Math.round((completedPageCount / totalPageCount) * 100)
        : 0

    return {
      badgeLabel: "Working",
      tone: "info",
      title: "Compressing…",
      description:
        totalPageCount > 0
          ? `${completedPageCount} of ${totalPageCount} pages processed.`
          : "Preparing compression…",
      isLoading: true,
      progress,
    }
  }

  if (currentCompressError) {
    return {
      badgeLabel: "Needs attention",
      tone: "error",
      title: "Compression failed",
      description: currentCompressError,
    }
  }

  if (currentCompressResult) {
    if (currentCompressResult.didReduceSize) {
      return {
        badgeLabel: "Ready to download",
        tone: "success",
        title: "Compressed PDF ready",
        description: `Reduced by ${formatSizeChange(currentCompressResult)}.`,
      }
    }

    return {
      badgeLabel: "Check result",
      tone: "warning",
      title: "Limited savings",
      description:
        currentCompressResult.outputSize === currentCompressResult.inputSize
          ? "Output is the same size as the original. Try a different level."
          : "Output is larger than the original. Try a different level.",
    }
  }

  return {
    badgeLabel: "Ready",
    tone: "success",
    title: "Ready to compress",
    description: `${getCompressionLevelOption(compressLevel).label} level selected.`,
  }
}

function getCompressionLevelOption(level: CompressLevel) {
  return COMPRESSION_LEVEL_OPTIONS[level]
}

function getCompressionSourceListFiles(
  sourceFile: SelectedPdfFile | null,
  result: CompressPdfResult | null,
) {
  if (!sourceFile) {
    return []
  }

  return [
    {
      ...sourceFile,
      pageCount: result?.sourcePageCount ?? sourceFile.pageCount,
    },
  ]
}

function formatPageCount(pageCount: number) {
  return `${pageCount} page${pageCount === 1 ? "" : "s"}`
}

function formatPercentage(value: number) {
  const percentage = Math.abs(value) * 100

  if (percentage === 0) {
    return "0%"
  }

  return `${percentage < 10 ? percentage.toFixed(1) : Math.round(percentage)}%`
}

function formatSizeChange(result: CompressPdfResult) {
  if (result.sizeDelta === 0) {
    return "No change"
  }

  const amount = formatBytes(Math.abs(result.sizeDelta))
  const ratio = formatPercentage(result.sizeDeltaRatio)

  if (result.didReduceSize) {
    return `${amount} smaller (${ratio})`
  }

  return `${amount} larger (${ratio})`
}

function getErrorMessage(error: unknown, fallbackMessage: string) {
  return error instanceof Error && error.message
    ? error.message
    : fallbackMessage
}

export { CompressTool }
