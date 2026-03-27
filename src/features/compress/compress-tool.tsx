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
    helperText: string
    label: string
  }
> = {
  low: {
    label: "Low",
    description: "Lighter compression with better visual quality.",
    helperText:
      "Best when you want smaller reductions with less visible change.",
  },
  medium: {
    label: "Medium",
    description: "Balanced size reduction for most PDFs.",
    helperText: "A good default for everyday browser-based compression.",
  },
  high: {
    label: "High",
    description: "Most aggressive compression and the smallest output.",
    helperText:
      "Best for tighter file sizes, with a higher chance of visible loss.",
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
      <Card className="border">
        <CardContent className="space-y-5 pt-4">
          <ToolHeader
            title="Compress one PDF with a local browser workflow"
            description="Choose one PDF, keep it on your device, and rebuild a smaller download with simple compression presets."
            badge="Single PDF"
            action={
              <Badge variant="outline">
                {sourceFile ? formatBytes(sourceFile.size) : "1 PDF max"}
              </Badge>
            }
          />
          <FileDropzone
            title="Choose a PDF to compress"
            description="Pick one source document and run compression locally in the browser."
            helperText="Only one PDF is needed here. Your file stays on this device from selection to download."
            selectedFiles={sourceListFiles}
            allowMultiple={false}
            maxFiles={1}
            disabled={isCompressing}
            onFilesSelected={onFilesSelected}
          />

          <div className="space-y-4 border-t pt-5">
            <div className="space-y-1">
              <h3 className="font-medium text-xs uppercase tracking-wide">
                Compression level
              </h3>
              <p className="text-muted-foreground text-xs/relaxed">
                Pick how aggressive the local compression should be before you
                process the file.
              </p>
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {COMPRESSION_LEVEL_ORDER.map((level) => {
                const option = COMPRESSION_LEVEL_OPTIONS[level]

                return (
                  <Button
                    key={level}
                    type="button"
                    variant={compressionLevel === level ? "default" : "outline"}
                    disabled={isCompressing}
                    className="h-auto flex-col items-start gap-1 px-3 py-3 text-left"
                    onClick={() => setCompressionLevel(level)}
                  >
                    <span>{option.label}</span>
                    <span className="whitespace-normal font-normal text-[11px] opacity-80">
                      {option.description}
                    </span>
                  </Button>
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
                  ? selectedLevelOption.helperText
                  : "Select one PDF to enable local compression and size comparison."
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
        </CardContent>
      </Card>

      <div className="flex flex-col gap-6">
        <SelectedFileList
          files={sourceListFiles}
          title="Compression source"
          description="This source PDF stays local and is used to generate one compressed download."
          emptyTitle="No source PDF selected"
          emptyDescription="Choose one PDF to prepare the compression workflow."
          disableActions={isCompressing}
          onRemove={onRemoveFile}
        />

        <Card className="border">
          <CardHeader className="gap-3 border-b">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle>Compressed output</CardTitle>
                <CardDescription>
                  Run the selected source locally and download the processed PDF
                  when it is ready.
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

            {currentCompressResult ? (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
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
                  <CompressSummaryMetric
                    label="Level"
                    value={
                      getCompressionLevelOption(
                        currentCompressResult.compressionLevel,
                      ).label
                    }
                  />
                </div>

                <div className="space-y-1 border bg-muted/20 px-3 py-2">
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
                    File name
                  </p>
                  <p
                    className="truncate font-medium text-xs"
                    title={currentCompressResult.fileName}
                  >
                    {currentCompressResult.fileName}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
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
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

function CompressSummaryMetric({ label, value }: CompressSummaryMetricProps) {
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
      description:
        "Select one PDF to unlock local compression levels and the before/after size comparison.",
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
      title: "Compressing PDF locally",
      description:
        totalPageCount > 0
          ? `Processed ${completedPageCount} of ${totalPageCount} pages so far. Keep this tab open until the new PDF is ready.`
          : "Preparing the PDF for local compression. Keep this tab open until the new file is ready.",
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
        description: `Finished ${getCompressionLevelOption(currentCompressResult.compressionLevel).label.toLowerCase()} compression and reduced the file by ${formatSizeChange(currentCompressResult)}.`,
      }
    }

    return {
      badgeLabel: "Check result",
      tone: "warning",
      title: "Compression finished with limited savings",
      description:
        currentCompressResult.outputSize === currentCompressResult.inputSize
          ? "The new PDF ended up the same size as the original. You can still download it or try another level."
          : "The new PDF is larger than the original. You can still download it or try another compression level.",
    }
  }

  return {
    badgeLabel: "Ready",
    tone: "success",
    title: "Ready to compress",
    description: `${getCompressionLevelOption(compressLevel).label} compression is selected. Start the local processing step when you are ready.`,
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
