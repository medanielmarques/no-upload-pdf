import { useState } from "react"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CompressTool } from "@/features/compress/compress-tool"
import { MergeTool } from "@/features/merge/merge-tool"
import { SplitTool } from "@/features/split/split-tool"
import { createSelectedPdfFiles } from "@/lib/files"
import type { PdfTool, SelectedPdfFile } from "@/types/pdf"

type ToolState = Record<PdfTool, SelectedPdfFile[]>

const TOOL_ORDER: PdfTool[] = ["merge", "split", "compress"]

const TOOL_LABELS: Record<PdfTool, string> = {
  merge: "Merge",
  split: "Split",
  compress: "Compress",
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
                {TOOL_LABELS[tool]}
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
                <CompressTool
                  files={selectedFilesByTool.compress}
                  onFilesSelected={(nextFiles) =>
                    handleFilesSelected("compress", nextFiles)
                  }
                  onRemoveFile={(fileId) =>
                    handleRemoveFile("compress", fileId)
                  }
                />
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </main>
  )
}

export { AppShell }
