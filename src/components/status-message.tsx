import {
  CheckCircle,
  Info,
  Spinner,
  WarningCircle,
} from "@phosphor-icons/react"
import type * as React from "react"

import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"
import type { StatusTone } from "@/types/pdf"

type StatusMessageProps = React.ComponentProps<"div"> & {
  title: string
  description?: string
  tone?: StatusTone
  progress?: number
  isLoading?: boolean
}

const toneConfig: Record<
  StatusTone,
  { containerClass: string; iconClass: string; iconBgClass: string }
> = {
  info: {
    containerClass: "border-border bg-muted/30",
    iconClass: "text-muted-foreground",
    iconBgClass: "bg-muted",
  },
  success: {
    containerClass: "border-emerald/20 bg-emerald/5",
    iconClass: "text-emerald",
    iconBgClass: "bg-emerald/10",
  },
  warning: {
    containerClass: "border-amber-200 bg-amber-50",
    iconClass: "text-amber-600",
    iconBgClass: "bg-amber-100",
  },
  error: {
    containerClass: "border-destructive/20 bg-destructive/5",
    iconClass: "text-destructive",
    iconBgClass: "bg-destructive/10",
  },
}

function StatusMessage({
  className,
  title,
  description,
  tone = "info",
  progress,
  isLoading = false,
  ...props
}: StatusMessageProps) {
  const config = toneConfig[tone]
  const IconComponent = isLoading
    ? Spinner
    : tone === "success"
      ? CheckCircle
      : tone === "warning" || tone === "error"
        ? WarningCircle
        : Info

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3",
        config.containerClass,
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          "mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg",
          config.iconBgClass,
        )}
      >
        <IconComponent
          size={15}
          weight={isLoading ? undefined : "fill"}
          className={cn(config.iconClass, isLoading && "animate-spin")}
        />
      </div>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="space-y-0.5">
          <p className="font-medium text-sm leading-snug">{title}</p>
          {description ? (
            <p className="text-muted-foreground text-xs leading-relaxed">
              {description}
            </p>
          ) : null}
        </div>
        {typeof progress === "number" ? (
          <Progress value={progress} className="h-1.5" />
        ) : null}
      </div>
    </div>
  )
}

export { StatusMessage }
