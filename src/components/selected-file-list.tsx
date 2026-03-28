import { ArrowDown, ArrowUp, FilePdf, X } from "@phosphor-icons/react"
import type * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { formatBytes, formatFileCount } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { SelectedPdfFile } from "@/types/pdf"

type SelectedFileListProps = React.ComponentProps<"div"> & {
  files: SelectedPdfFile[]
  title?: string
  description?: string
  emptyTitle?: string
  emptyDescription?: string
  showOrder?: boolean
  disableActions?: boolean
  onRemove?: (fileId: string) => void
  onMoveUp?: (fileId: string) => void
  onMoveDown?: (fileId: string) => void
}

function SelectedFileList({
  className,
  files,
  title = "Selected PDFs",
  description = "",
  emptyTitle = "No files selected",
  emptyDescription = "Add a PDF to get started.",
  showOrder = false,
  disableActions = false,
  onRemove,
  onMoveUp,
  onMoveDown,
  ...props
}: SelectedFileListProps) {
  const hasFiles = files.length > 0

  return (
    <div
      className={cn("rounded-xl border border-border bg-white", className)}
      {...props}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-border border-b px-4 py-3">
        <div className="space-y-0.5">
          <p className="font-semibold text-[15px]">{title}</p>
          {description ? (
            <p className="text-muted-foreground text-xs">{description}</p>
          ) : null}
        </div>
        <Badge
          variant="outline"
          className="font-mono text-[10px] text-muted-foreground"
        >
          {formatFileCount(files.length)}
        </Badge>
      </div>
      {hasFiles ? (
        <ul>
          {files.map((file, index) => {
            const canMoveUp = index > 0
            const canMoveDown = index < files.length - 1
            const hasPageCount = typeof file.pageCount === "number"
            const statusVariant =
              file.status === "error" ? "destructive" : "outline"
            const isActionDisabled = disableActions

            return (
              <li key={file.id}>
                <div className="flex items-start justify-between gap-3 px-4 py-3">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2">
                      {showOrder ? (
                        <span className="font-mono text-[10px] text-muted-foreground">
                          #{index + 1}
                        </span>
                      ) : null}
                      <FilePdf
                        size={14}
                        weight="duotone"
                        className="shrink-0 text-accent"
                      />
                      <p className="truncate font-medium font-mono text-[12px]">
                        {file.name}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {formatBytes(file.size)}
                      </span>
                      {hasPageCount ? (
                        <>
                          <span className="text-border">·</span>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {file.pageCount} page
                            {file.pageCount === 1 ? "" : "s"}
                          </span>
                        </>
                      ) : null}
                      {file.status !== "ready" ? (
                        <Badge
                          variant={statusVariant}
                          className="font-mono text-[10px]"
                        >
                          {file.status === "loading"
                            ? "Loading"
                            : "Needs attention"}
                        </Badge>
                      ) : null}
                    </div>
                    {file.errorMessage ? (
                      <p className="text-destructive text-xs/relaxed">
                        {file.errorMessage}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {onMoveUp ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Move ${file.name} up`}
                        disabled={!canMoveUp || isActionDisabled}
                        onClick={() => onMoveUp(file.id)}
                      >
                        <ArrowUp size={13} />
                      </Button>
                    ) : null}
                    {onMoveDown ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Move ${file.name} down`}
                        disabled={!canMoveDown || isActionDisabled}
                        onClick={() => onMoveDown(file.id)}
                      >
                        <ArrowDown size={13} />
                      </Button>
                    ) : null}
                    {onRemove ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Remove ${file.name}`}
                        disabled={isActionDisabled}
                        onClick={() => onRemove(file.id)}
                      >
                        <X size={13} />
                      </Button>
                    ) : null}
                  </div>
                </div>
                {index < files.length - 1 ? <Separator /> : null}
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
          <div className="flex size-9 items-center justify-center rounded-lg bg-muted">
            <FilePdf
              size={16}
              weight="duotone"
              className="text-muted-foreground"
            />
          </div>
          <div className="space-y-0.5">
            <p className="font-medium text-sm">{emptyTitle}</p>
            <p className="text-muted-foreground text-xs">{emptyDescription}</p>
          </div>
        </div>
      )}
    </div>
  )
}

export { SelectedFileList }
