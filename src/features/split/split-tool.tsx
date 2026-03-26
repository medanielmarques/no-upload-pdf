import { useEffect, useMemo, useState } from "react"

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
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { downloadBlob } from "@/lib/download"
import { formatBytes } from "@/lib/format"
import { normalizePageRangeInput, parsePageRanges } from "@/lib/pdf/page-ranges"
import {
  getPdfPageCount,
  type SplitPdfOutput,
  type SplitPdfProgress,
  type SplitPdfResult,
  splitPdfByRanges,
  splitPdfEveryPage,
} from "@/lib/pdf/split-pdf"
import type { SelectedPdfFile, StatusTone } from "@/types/pdf"

const DEFAULT_SPLIT_ERROR =
  "The selected PDF could not be split locally. Try again with a different file."
const DEFAULT_SOURCE_ERROR =
  "The selected PDF could not be read locally. Try another file."

type SplitMode = "all-pages" | "ranges"

type SplitToolProps = {
  files: SelectedPdfFile[]
  onFilesSelected: (files: File[]) => void
  onRemoveFile: (fileId: string) => void
}

type SplitToolStatus = {
  badgeLabel: string
  description: string
  isLoading?: boolean
  progress?: number
  title: string
  tone: StatusTone
}

type SplitToolError = {
  message: string
  runKey: string
}

type SplitToolResultState = {
  data: SplitPdfResult
  runKey: string
}

type SplitSummaryMetricProps = {
  label: string
  value: string
}

type SplitOutputRowProps = {
  output: SplitPdfOutput
  onDownload: (output: SplitPdfOutput) => void
}

type RangeValidationState = {
  parsedRanges: ReturnType<typeof parsePageRanges> | null
  validationMessage: string | null
}

function SplitTool({ files, onFilesSelected, onRemoveFile }: SplitToolProps) {
  const [splitMode, setSplitMode] = useState<SplitMode>("all-pages")
  const [rangeInput, setRangeInput] = useState("")
  const [isReadingSource, setIsReadingSource] = useState(false)
  const [sourcePageCount, setSourcePageCount] = useState<number | null>(null)
  const [sourceReadError, setSourceReadError] = useState<string | null>(null)
  const [isSplitting, setIsSplitting] = useState(false)
  const [splitProgress, setSplitProgress] = useState<SplitPdfProgress | null>(
    null,
  )
  const [splitError, setSplitError] = useState<SplitToolError | null>(null)
  const [splitResult, setSplitResult] = useState<SplitToolResultState | null>(
    null,
  )
  const sourceFile = files[0] ?? null
  const sourceFileId = sourceFile?.id ?? ""
  const normalizedRangeInput = normalizePageRangeInput(rangeInput)
  const currentRunKey = getSplitRunKey(
    sourceFileId,
    splitMode,
    normalizedRangeInput,
  )
  const currentSplitError =
    splitError?.runKey === currentRunKey ? splitError.message : null
  const currentSplitResult =
    splitResult?.runKey === currentRunKey ? splitResult.data : null
  const rangeValidationState = useMemo<RangeValidationState>(() => {
    if (splitMode !== "ranges") {
      return {
        parsedRanges: null,
        validationMessage: null,
      }
    }

    if (!normalizedRangeInput || !sourcePageCount) {
      return {
        parsedRanges: null,
        validationMessage: null,
      }
    }

    try {
      return {
        parsedRanges: parsePageRanges(normalizedRangeInput, sourcePageCount),
        validationMessage: null,
      }
    } catch (error) {
      return {
        parsedRanges: null,
        validationMessage: getErrorMessage(error, DEFAULT_SPLIT_ERROR),
      }
    }
  }, [normalizedRangeInput, sourcePageCount, splitMode])
  const hasSourceFile = Boolean(sourceFile)
  const hasSourceIssue = Boolean(sourceReadError)
  const canSplitEveryPage =
    hasSourceFile && !isReadingSource && !hasSourceIssue && !isSplitting
  const canSplitRanges =
    canSplitEveryPage && Boolean(rangeValidationState.parsedRanges)
  const canSplit =
    splitMode === "all-pages" ? canSplitEveryPage : canSplitRanges
  const sourceListFiles = getSourceListFiles({
    sourceFile,
    sourcePageCount,
    isReadingSource,
    sourceReadError,
  })
  const status = getSplitToolStatus({
    currentSplitError,
    currentSplitResult,
    isReadingSource,
    isSplitting,
    rangeInput: normalizedRangeInput,
    rangeValidationMessage: rangeValidationState.validationMessage,
    sourceFile,
    sourcePageCount,
    sourceReadError,
    splitMode,
    splitProgress,
  })
  const rangeStatus = getRangeStatus({
    normalizedRangeInput,
    parsedRanges: rangeValidationState.parsedRanges,
    sourcePageCount,
    validationMessage: rangeValidationState.validationMessage,
  })
  const dropzoneDisabled = isReadingSource || isSplitting
  const headerActionLabel = sourcePageCount
    ? formatPageCount(sourcePageCount)
    : "1 PDF max"
  const primaryActionLabel =
    splitMode === "all-pages" ? "Split every page" : "Split ranges"

  useEffect(() => {
    if (!sourceFile) {
      setRangeInput("")
      setIsReadingSource(false)
      setSourcePageCount(null)
      setSourceReadError(null)

      return
    }

    let isCancelled = false

    setRangeInput("")
    setIsReadingSource(true)
    setSourcePageCount(null)
    setSourceReadError(null)

    void getPdfPageCount(sourceFile.file)
      .then((pageCount) => {
        if (isCancelled) {
          return
        }

        setSourcePageCount(pageCount)
      })
      .catch((error) => {
        if (isCancelled) {
          return
        }

        setSourceReadError(getErrorMessage(error, DEFAULT_SOURCE_ERROR))
      })
      .finally(() => {
        if (!isCancelled) {
          setIsReadingSource(false)
        }
      })

    return () => {
      isCancelled = true
    }
  }, [sourceFile])

  async function handleSplit() {
    if (!sourceFile || !canSplit) {
      return
    }

    const runKeyAtStart = currentRunKey

    setIsSplitting(true)
    setSplitError(null)
    setSplitResult(null)
    setSplitProgress({
      completedOutputCount: 0,
      totalOutputCount:
        splitMode === "all-pages"
          ? (sourcePageCount ?? 0)
          : (rangeValidationState.parsedRanges?.length ?? 0),
    })

    try {
      const nextResult =
        splitMode === "all-pages"
          ? await splitPdfEveryPage(sourceFile.file, {
              onProgress: setSplitProgress,
            })
          : await splitPdfByRanges(
              sourceFile.file,
              rangeValidationState.parsedRanges ?? [],
              {
                onProgress: setSplitProgress,
              },
            )

      setSplitResult({
        data: nextResult,
        runKey: runKeyAtStart,
      })
    } catch (error) {
      setSplitError({
        message: getErrorMessage(error, DEFAULT_SPLIT_ERROR),
        runKey: runKeyAtStart,
      })
    } finally {
      setIsSplitting(false)
      setSplitProgress(null)
    }
  }

  function handleDownloadOutput(output: SplitPdfOutput) {
    downloadBlob(output.blob, output.fileName)
  }

  function handleSplitModeChange(value: string) {
    if (value === "all-pages" || value === "ranges") {
      setSplitMode(value)
    }
  }

  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.9fr)]">
      <Card className="border">
        <CardContent className="space-y-5 pt-4">
          <ToolHeader
            title="Split a PDF into page-by-page or custom range downloads"
            description="Choose one PDF, keep it local, then create one download per page or per custom range directly in the browser."
            badge="Single PDF"
            action={<Badge variant="outline">{headerActionLabel}</Badge>}
          />
          <FileDropzone
            title="Choose a PDF to split"
            description="Pick one source document for page extraction, single-page splits, or custom range output."
            helperText="Only one PDF is needed here. Everything stays in your browser from selection to download."
            selectedFiles={sourceListFiles}
            allowMultiple={false}
            maxFiles={1}
            disabled={dropzoneDisabled}
            onFilesSelected={onFilesSelected}
          />
          {hasSourceFile ? (
            <div className="space-y-4 border-t pt-5">
              <div className="space-y-1">
                <h3 className="font-medium text-xs uppercase tracking-wide">
                  Split mode
                </h3>
                <p className="text-muted-foreground text-xs/relaxed">
                  Choose whether to create one PDF per page or one PDF per
                  custom range.
                </p>
              </div>

              <Tabs
                value={splitMode}
                onValueChange={handleSplitModeChange}
                className="gap-4"
              >
                <TabsList
                  variant="line"
                  className="w-full justify-start border-b"
                >
                  <TabsTrigger
                    value="all-pages"
                    className="min-w-fit flex-none"
                  >
                    Every page
                  </TabsTrigger>
                  <TabsTrigger value="ranges" className="min-w-fit flex-none">
                    Custom ranges
                  </TabsTrigger>
                </TabsList>
                <TabsContent value="all-pages">
                  <StatusMessage
                    title="Create one PDF per page"
                    description={
                      sourcePageCount
                        ? `This will create ${sourcePageCount} download${sourcePageCount === 1 ? "" : "s"}, one for each page in the source document.`
                        : "Page count is loading so the split output count can be prepared."
                    }
                    tone={sourcePageCount ? "success" : "info"}
                  />
                </TabsContent>
                <TabsContent value="ranges" className="space-y-4">
                  <div className="space-y-2">
                    <label
                      htmlFor="page-ranges"
                      className="font-medium text-xs uppercase tracking-wide"
                    >
                      Page ranges
                    </label>
                    <Input
                      id="page-ranges"
                      value={rangeInput}
                      disabled={dropzoneDisabled || !sourcePageCount}
                      aria-invalid={Boolean(rangeStatus.validationMessage)}
                      placeholder="Examples: 1-3, 4-6, 8"
                      onChange={(event) => setRangeInput(event.target.value)}
                    />
                  </div>
                  <StatusMessage
                    tone={rangeStatus.tone}
                    title={rangeStatus.title}
                    description={rangeStatus.description}
                  />
                </TabsContent>
              </Tabs>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <div className="flex flex-col gap-6">
        <SelectedFileList
          files={sourceListFiles}
          title="Split source"
          description="This source PDF stays local and is used to generate every split output."
          emptyTitle="No source PDF selected"
          emptyDescription="Choose one PDF to prepare the split workflow."
          disableActions={dropzoneDisabled}
          onRemove={onRemoveFile}
        />

        <Card className="border">
          <CardHeader className="gap-3 border-b">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <CardTitle>Split output</CardTitle>
                <CardDescription>
                  Run the selected source locally and download each output PDF
                  separately.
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

            {currentSplitResult ? (
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-3">
                  <SplitSummaryMetric
                    label="Source pages"
                    value={formatPageCount(currentSplitResult.sourcePageCount)}
                  />
                  <SplitSummaryMetric
                    label="Output PDFs"
                    value={`${currentSplitResult.outputCount}`}
                  />
                  <SplitSummaryMetric
                    label="Total size"
                    value={formatBytes(currentSplitResult.totalOutputSize)}
                  />
                </div>

                <div className="space-y-1 border bg-muted/20 px-3 py-2">
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wide">
                    Source file
                  </p>
                  <p
                    className="truncate font-medium text-xs"
                    title={currentSplitResult.sourceFileName}
                  >
                    {currentSplitResult.sourceFileName}
                  </p>
                </div>

                <div className="max-h-[420px] overflow-y-auto border">
                  <ul>
                    {currentSplitResult.outputs.map((output) => (
                      <SplitOutputRow
                        key={output.fileName}
                        output={output}
                        onDownload={handleDownloadOutput}
                      />
                    ))}
                  </ul>
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSplit}
                  disabled={!canSplit}
                >
                  Split again
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                size="sm"
                onClick={handleSplit}
                disabled={!canSplit}
              >
                {primaryActionLabel}
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </section>
  )
}

function SplitSummaryMetric({ label, value }: SplitSummaryMetricProps) {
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

function SplitOutputRow({ output, onDownload }: SplitOutputRowProps) {
  return (
    <li className="flex items-center justify-between gap-3 border-b px-4 py-3 last:border-b-0">
      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-xs">{output.label}</p>
          <Badge variant="outline">{formatPageCount(output.pageCount)}</Badge>
          <Badge variant="outline">{formatBytes(output.size)}</Badge>
        </div>
        <p
          className="truncate text-muted-foreground text-xs"
          title={output.fileName}
        >
          {output.fileName}
        </p>
      </div>
      <Button type="button" size="sm" onClick={() => onDownload(output)}>
        Download PDF
      </Button>
    </li>
  )
}

function getRangeStatus({
  normalizedRangeInput,
  parsedRanges,
  sourcePageCount,
  validationMessage,
}: {
  normalizedRangeInput: string
  parsedRanges: ReturnType<typeof parsePageRanges> | null
  sourcePageCount: number | null
  validationMessage: string | null
}) {
  if (!sourcePageCount) {
    return {
      tone: "info" as const,
      title: "Waiting for page count",
      description:
        "Page count is loading so range validation can match the selected document.",
      validationMessage: null,
    }
  }

  if (!normalizedRangeInput) {
    return {
      tone: "info" as const,
      title: "Enter page ranges",
      description: `Use formats like 1-3, 4-6, or 8. This source PDF has ${sourcePageCount} page${sourcePageCount === 1 ? "" : "s"}.`,
      validationMessage: null,
    }
  }

  if (validationMessage) {
    return {
      tone: "error" as const,
      title: "Range issue",
      description: validationMessage,
      validationMessage,
    }
  }

  const outputCount = parsedRanges?.length ?? 0
  const coveredPageCount =
    parsedRanges?.reduce(
      (currentCount, range) =>
        currentCount + (range.endPage - range.startPage + 1),
      0,
    ) ?? 0

  return {
    tone: "success" as const,
    title: "Ranges ready",
    description: `This will create ${outputCount} PDF${outputCount === 1 ? "" : "s"} covering ${coveredPageCount} selected page${coveredPageCount === 1 ? "" : "s"}.`,
    validationMessage: null,
  }
}

function getSourceListFiles({
  sourceFile,
  sourcePageCount,
  isReadingSource,
  sourceReadError,
}: {
  sourceFile: SelectedPdfFile | null
  sourcePageCount: number | null
  isReadingSource: boolean
  sourceReadError: string | null
}) {
  if (!sourceFile) {
    return []
  }

  const status: SelectedPdfFile["status"] = isReadingSource
    ? "loading"
    : sourceReadError
      ? "error"
      : "ready"

  return [
    {
      ...sourceFile,
      pageCount: sourcePageCount ?? sourceFile.pageCount,
      status,
      errorMessage: sourceReadError ?? sourceFile.errorMessage,
    },
  ]
}

function getSplitRunKey(
  sourceFileId: string,
  splitMode: SplitMode,
  normalizedRangeInput: string,
) {
  return `${sourceFileId}:${splitMode}:${normalizedRangeInput}`
}

function getSplitToolStatus({
  currentSplitError,
  currentSplitResult,
  isReadingSource,
  isSplitting,
  rangeInput,
  rangeValidationMessage,
  sourceFile,
  sourcePageCount,
  sourceReadError,
  splitMode,
  splitProgress,
}: {
  currentSplitError: string | null
  currentSplitResult: SplitPdfResult | null
  isReadingSource: boolean
  isSplitting: boolean
  rangeInput: string
  rangeValidationMessage: string | null
  sourceFile: SelectedPdfFile | null
  sourcePageCount: number | null
  sourceReadError: string | null
  splitMode: SplitMode
  splitProgress: SplitPdfProgress | null
}): SplitToolStatus {
  if (!sourceFile) {
    return {
      badgeLabel: "Waiting on file",
      tone: "info",
      title: "Choose a source PDF",
      description:
        "Select one PDF to unlock page-by-page and custom range splitting.",
    }
  }

  if (isReadingSource) {
    return {
      badgeLabel: "Preparing",
      tone: "info",
      title: "Reading source PDF",
      description:
        "Loading page details locally so the split controls can validate the document.",
      isLoading: true,
    }
  }

  if (sourceReadError) {
    return {
      badgeLabel: "Needs attention",
      tone: "error",
      title: "Source PDF could not be read",
      description: sourceReadError,
    }
  }

  if (isSplitting) {
    const completedOutputCount = splitProgress?.completedOutputCount ?? 0
    const totalOutputCount = splitProgress?.totalOutputCount ?? 0
    const progress =
      totalOutputCount > 0
        ? Math.round((completedOutputCount / totalOutputCount) * 100)
        : 0

    return {
      badgeLabel: "Working",
      tone: "info",
      title: "Splitting PDF locally",
      description: `Created ${completedOutputCount} of ${totalOutputCount} output PDF${totalOutputCount === 1 ? "" : "s"} so far.`,
      isLoading: true,
      progress,
    }
  }

  if (currentSplitError) {
    return {
      badgeLabel: "Needs attention",
      tone: "error",
      title: "Split failed",
      description: currentSplitError,
    }
  }

  if (currentSplitResult) {
    return {
      badgeLabel: "Ready to download",
      tone: "success",
      title: "Split output ready",
      description: `Created ${currentSplitResult.outputCount} PDF${currentSplitResult.outputCount === 1 ? "" : "s"} from a ${formatPageCount(currentSplitResult.sourcePageCount).toLowerCase()} source file.`,
    }
  }

  if (splitMode === "ranges") {
    if (!rangeInput) {
      return {
        badgeLabel: "Waiting on ranges",
        tone: "info",
        title: "Enter the pages to split",
        description:
          "Add page ranges like 1-3, 4-6, or 8 to create one PDF per range.",
      }
    }

    if (rangeValidationMessage) {
      return {
        badgeLabel: "Needs attention",
        tone: "warning",
        title: "Fix the selected ranges",
        description: rangeValidationMessage,
      }
    }

    return {
      badgeLabel: "Ready",
      tone: "success",
      title: "Ready to split ranges",
      description: `The selected ranges are valid for this ${formatPageCount(sourcePageCount ?? 0).toLowerCase()} document.`,
    }
  }

  return {
    badgeLabel: "Ready",
    tone: "success",
    title: "Ready to split every page",
    description: `This will create ${sourcePageCount ?? 0} output PDF${sourcePageCount === 1 ? "" : "s"}, one for each page in the source file.`,
  }
}

function getErrorMessage(error: unknown, fallbackMessage: string) {
  return error instanceof Error && error.message
    ? error.message
    : fallbackMessage
}

function formatPageCount(pageCount: number) {
  return `${pageCount} page${pageCount === 1 ? "" : "s"}`
}

export { SplitTool }
