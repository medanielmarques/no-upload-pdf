import type * as React from "react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

type ToolHeaderProps = React.ComponentProps<"div"> & {
  title: string
  description: string
  badge?: string
  action?: React.ReactNode
}

function ToolHeader({
  className,
  title,
  description,
  badge,
  action,
  ...props
}: ToolHeaderProps) {
  const hasAction = Boolean(action)

  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
        className,
      )}
      {...props}
    >
      <div className="space-y-2">
        {badge ? <Badge variant="outline">{badge}</Badge> : null}
        <div className="space-y-1">
          <h2 className="font-heading font-medium text-base">{title}</h2>
          <p className="text-muted-foreground text-xs/relaxed">{description}</p>
        </div>
      </div>
      {hasAction ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}

export { ToolHeader }
