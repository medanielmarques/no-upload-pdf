import { useState } from "react"

import { FileDropzone } from "@/components/file-dropzone"
import { SelectedFileList } from "@/components/selected-file-list"
import { StatusMessage } from "@/components/status-message"
import { ToolHeader } from "@/components/tool-header"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { MergeTool } from "@/features/merge/merge-tool"
import { SplitTool } from "@/features/split/split-tool"
import { createSelectedPdfFiles } from "@/lib/files"
import { formatFileCount } from "@/lib/format"
import type { PdfTool, SelectedPdfFile, StatusTone } from "@/types/pdf"

type ToolConfig = {
  tabLabel: string
  headerTitle: string
  headerDescription: string
  headerBadge: string
  dropzoneTitle: string
  dropzoneDescription: string
  helperText: string
  listDescription: string
  emptyTitle: string
  emptyDescription: string
  allowMultiple: boolean
  maxFiles?: number
}

type ToolState = Record<PdfTool, SelectedPdfFile[]>

type ToolPanelProps = {
  tool: PdfTool
  files: SelectedPdfFile[]
  config: ToolConfig
  onFilesSelected: (tool: PdfTool, files: File[]) => void
  onRemoveFile: (tool: PdfTool, fileId: string) => void
  onMoveFile: (tool: PdfTool, fileId: string, direction: "up" | "down") => void
}

type ToolStatus = {
  tone: StatusTone
  title: string
  description: string
}

const TOOL_ORDER: PdfTool[] = ["merge", "split", "compress"]

const TOOL_CONFIG: Record<PdfTool, ToolConfig> = {
  merge: {
    tabLabel: "Merge",
    headerTitle: "Combine PDFs in a single local workflow",
    headerDescription:
      "Add multiple PDFs, keep them in the right order, and prepare the merge flow without sending files anywhere.",
    headerBadge: "Order matters",
    dropzoneTitle: "Drop PDFs for merge",
    dropzoneDescription:
      "Select the PDFs you want to combine. You can keep adding more files as you build the final order.",
    helperText:
      "PDF only. Drag files here or browse from your device. Everything stays in the browser.",
    listDescription: "Reorder files to control the final merged document.",
    emptyTitle: "Build your merge queue",
    emptyDescription: "Add at least two PDFs here to prepare the merge flow.",
    allowMultiple: true,
  },
  split: {
    tabLabel: "Split",
    headerTitle: "Prepare a document for page or range splits",
    headerDescription:
      "Choose one source PDF now so the later split controls can plug straight into the shared shell.",
    headerBadge: "Single PDF",
    dropzoneTitle: "Choose a PDF to split",
    dropzoneDescription:
      "Pick one document for page extraction, one-page splits, or custom range output.",
    helperText:
      "Only one PDF is needed for this tool. A new selection replaces the current file.",
    listDescription: "The next split step will use this source document.",
    emptyTitle: "No source PDF selected",
    emptyDescription: "Choose one PDF to get the split workflow ready.",
    allowMultiple: false,
    maxFiles: 1,
  },
  compress: {
    tabLabel: "Compress",
    headerTitle: "Stage one PDF for browser-based optimization",
    headerDescription:
      "Set up the local-first compression flow with a single selected PDF and shared status feedback.",
    headerBadge: "Single PDF",
    dropzoneTitle: "Choose a PDF to compress",
    dropzoneDescription:
      "Select one PDF and keep the file local so compression presets can be connected next.",
    helperText:
      "Only one PDF is needed here. A new selection replaces the current file.",
    listDescription: "Compression will run against this selected source file.",
    emptyTitle: "No PDF staged for compression",
    emptyDescription: "Choose one PDF to prepare the compression flow.",
    allowMultiple: false,
    maxFiles: 1,
  },
}

const INITIAL_TOOL_STATE: ToolState = {
  merge: [],
  split: [],
  compress: [],
}

function AppShell() {
  const [selectedFilesByTool, setSelectedFilesByTool] =
    useState<ToolState>(INITIAL_TOOL_STATE)

  function updateToolFiles(
    tool: PdfTool,
    updater: (files: SelectedPdfFile[]) => SelectedPdfFile[],
  ) {
    setSelectedFilesByTool((current) => ({
      ...current,
      [tool]: updater(current[tool]),
    }))
  }

  function handleFilesSelected(tool: PdfTool, files: File[]) {
    const nextFiles = createSelectedPdfFiles(files)
    const shouldReplaceFiles = tool !== "merge"

    updateToolFiles(tool, (currentFiles) => {
      if (shouldReplaceFiles) {
        return nextFiles.slice(-1)
      }

      return [...currentFiles, ...nextFiles]
    })
  }

  function handleRemoveFile(tool: PdfTool, fileId: string) {
    updateToolFiles(tool, (currentFiles) =>
      currentFiles.filter((file) => file.id !== fileId),
    )
  }

  function handleMoveFile(
    tool: PdfTool,
    fileId: string,
    direction: "up" | "down",
  ) {
    updateToolFiles(tool, (currentFiles) => {
      const currentIndex = currentFiles.findIndex((file) => file.id === fileId)
      const targetIndex =
        direction === "up" ? currentIndex - 1 : currentIndex + 1
      const hasValidMove =
        currentIndex >= 0 &&
        targetIndex >= 0 &&
        targetIndex < currentFiles.length

      if (!hasValidMove) {
        return currentFiles
      }

      const nextFiles = [...currentFiles]
      const [selectedFile] = nextFiles.splice(currentIndex, 1)

      if (!selectedFile) {
        return currentFiles
      }

      nextFiles.splice(targetIndex, 0, selectedFile)

      return nextFiles
    })
  }

  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 lg:px-8">
        <header className="space-y-5 border-b pb-8">
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">Local first</Badge>
            <Badge variant="outline">No uploads</Badge>
            <Badge variant="outline">React shell</Badge>
          </div>
          <div className="max-w-3xl space-y-3">
            <h1 className="font-heading font-medium text-2xl sm:text-3xl">
              No Upload PDF
            </h1>
            <p className="text-muted-foreground text-sm/relaxed">
              Merge, split, and compress PDFs entirely in your browser. Files
              stay on your device from selection to final download.
            </p>
          </div>
          <StatusMessage
            title="Private by default"
            description="This shell keeps file selection and future processing local so the same UI can later move into Electron without introducing a backend."
          />
        </header>

        <Tabs defaultValue="merge" className="gap-6">
          <TabsList
            variant="line"
            className="w-full justify-start overflow-x-auto border-b pb-1"
          >
            {TOOL_ORDER.map((tool) => (
              <TabsTrigger
                key={tool}
                value={tool}
                className="min-w-fit flex-none px-3"
              >
                {TOOL_CONFIG[tool].tabLabel}
              </TabsTrigger>
            ))}
          </TabsList>

          {TOOL_ORDER.map((tool) => (
            <TabsContent key={tool} value={tool}>
              {tool === "merge" ? (
                <MergeTool
                  files={selectedFilesByTool.merge}
                  onFilesSelected={(nextFiles) =>
                    handleFilesSelected("merge", nextFiles)
                  }
                  onRemoveFile={(fileId) => handleRemoveFile("merge", fileId)}
                  onMoveFile={(fileId, direction) =>
                    handleMoveFile("merge", fileId, direction)
                  }
                />
              ) : tool === "split" ? (
                <SplitTool
                  files={selectedFilesByTool.split}
                  onFilesSelected={(nextFiles) =>
                    handleFilesSelected("split", nextFiles)
                  }
                  onRemoveFile={(fileId) => handleRemoveFile("split", fileId)}
                />
              ) : (
                <ToolPanel
                  tool={tool}
                  files={selectedFilesByTool[tool]}
                  config={TOOL_CONFIG[tool]}
                  onFilesSelected={handleFilesSelected}
                  onRemoveFile={handleRemoveFile}
                  onMoveFile={handleMoveFile}
                />
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </main>
  )
}

function ToolPanel({
  tool,
  files,
  config,
  onFilesSelected,
  onRemoveFile,
  onMoveFile,
}: ToolPanelProps) {
  const status = getToolStatus(tool, files)
  const showReorderControls = tool === "merge"

  return (
    <section className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(280px,0.9fr)]">
      <Card className="border">
        <CardContent className="space-y-5 pt-4">
          <ToolHeader
            title={config.headerTitle}
            description={config.headerDescription}
            badge={config.headerBadge}
            action={
              <Badge variant="outline">{formatFileCount(files.length)}</Badge>
            }
          />
          <FileDropzone
            title={config.dropzoneTitle}
            description={config.dropzoneDescription}
            helperText={config.helperText}
            selectedFiles={files}
            allowMultiple={config.allowMultiple}
            maxFiles={config.maxFiles}
            onFilesSelected={(nextFiles) => onFilesSelected(tool, nextFiles)}
          />
        </CardContent>
      </Card>

      <div className="flex flex-col gap-6">
        <SelectedFileList
          files={files}
          description={config.listDescription}
          emptyTitle={config.emptyTitle}
          emptyDescription={config.emptyDescription}
          onRemove={(fileId) => onRemoveFile(tool, fileId)}
          onMoveUp={
            showReorderControls
              ? (fileId) => onMoveFile(tool, fileId, "up")
              : undefined
          }
          onMoveDown={
            showReorderControls
              ? (fileId) => onMoveFile(tool, fileId, "down")
              : undefined
          }
        />
        <StatusMessage
          tone={status.tone}
          title={status.title}
          description={status.description}
        />
      </div>
    </section>
  )
}

function getToolStatus(tool: PdfTool, files: SelectedPdfFile[]): ToolStatus {
  const fileCount = files.length
  const fileCountLabel = formatFileCount(fileCount)

  if (tool === "merge") {
    if (fileCount === 0) {
      return {
        tone: "info",
        title: "Merge flow scaffolded",
        description:
          "Add at least two PDFs so ordered merge actions have input to work with.",
      }
    }

    if (fileCount === 1) {
      return {
        tone: "warning",
        title: "One more PDF needed",
        description:
          "Merge works best with at least two files. Add another PDF to complete the queue.",
      }
    }

    return {
      tone: "success",
      title: "Merge inputs ready",
      description: `${fileCountLabel} are queued locally in the exact order shown.`,
    }
  }

  if (fileCount === 0) {
    return {
      tone: "info",
      title:
        tool === "split"
          ? "Split flow scaffolded"
          : "Compression flow scaffolded",
      description:
        "Choose one PDF to connect the next processing step to this shared shell.",
    }
  }

  return {
    tone: "success",
    title: tool === "split" ? "Split source ready" : "Compression source ready",
    description: `${fileCountLabel} is selected locally and ready for the next tool-specific controls.`,
  }
}

export { AppShell }
