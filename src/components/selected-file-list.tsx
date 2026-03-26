import { ArrowDown, ArrowUp, FilePdf, X } from "@phosphor-icons/react"
import type * as React from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Separator } from "@/components/ui/separator"
import { formatBytes, formatFileCount } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { SelectedPdfFile } from "@/types/pdf"

type SelectedFileListProps = React.ComponentProps<typeof Card> & {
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
  description = "Files stay local and can be reordered before processing.",
  emptyTitle = "No PDFs selected yet",
  emptyDescription = "Your selected files will appear here once you add them.",
  showOrder = false,
  disableActions = false,
  onRemove,
  onMoveUp,
  onMoveDown,
  ...props
}: SelectedFileListProps) {
  const hasFiles = files.length > 0

  return (
    <Card className={cn("border", className)} {...props}>
      <CardHeader className="gap-3 border-b">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <CardTitle>{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
          <Badge variant="outline">{formatFileCount(files.length)}</Badge>
        </div>
      </CardHeader>
      {hasFiles ? (
        <CardContent className="px-0">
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
                    <div className="min-w-0 space-y-2">
                      <div className="flex items-center gap-2">
                        {showOrder ? (
                          <Badge variant="outline">#{index + 1}</Badge>
                        ) : null}
                        <FilePdf className="size-4 shrink-0 text-muted-foreground" />
                        <p className="truncate font-medium text-xs">
                          {file.name}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline">
                          {formatBytes(file.size)}
                        </Badge>
                        {hasPageCount ? (
                          <Badge variant="outline">
                            {file.pageCount} page
                            {file.pageCount === 1 ? "" : "s"}
                          </Badge>
                        ) : null}
                        {file.status !== "ready" ? (
                          <Badge variant={statusVariant}>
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
                          variant="outline"
                          size="icon-xs"
                          aria-label={`Move ${file.name} up`}
                          disabled={!canMoveUp || isActionDisabled}
                          onClick={() => onMoveUp(file.id)}
                        >
                          <ArrowUp />
                        </Button>
                      ) : null}
                      {onMoveDown ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-xs"
                          aria-label={`Move ${file.name} down`}
                          disabled={!canMoveDown || isActionDisabled}
                          onClick={() => onMoveDown(file.id)}
                        >
                          <ArrowDown />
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
                          <X />
                        </Button>
                      ) : null}
                    </div>
                  </div>
                  {index < files.length - 1 ? <Separator /> : null}
                </li>
              )
            })}
          </ul>
        </CardContent>
      ) : (
        <CardContent className="pt-4">
          <Empty className="border-0 px-0 py-8">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FilePdf />
              </EmptyMedia>
              <EmptyTitle>{emptyTitle}</EmptyTitle>
              <EmptyDescription>{emptyDescription}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </CardContent>
      )}
    </Card>
  )
}

export { SelectedFileList }
