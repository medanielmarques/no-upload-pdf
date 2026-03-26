import { CheckCircle, Info, WarningCircle } from "@phosphor-icons/react"
import type * as React from "react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { cn } from "@/lib/utils"
import type { StatusTone } from "@/types/pdf"

type StatusMessageProps = React.ComponentProps<"div"> & {
  title: string
  description?: string
  tone?: StatusTone
  progress?: number
  isLoading?: boolean
}

const toneStyles: Record<StatusTone, string> = {
  info: "border-border/80 bg-muted/30",
  success: "border-primary/20 bg-primary/5",
  warning: "border-secondary bg-secondary/40",
  error: "",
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
  const Icon = isLoading
    ? Spinner
    : tone === "success"
      ? CheckCircle
      : tone === "warning" || tone === "error"
        ? WarningCircle
        : Info
  const alertVariant = tone === "error" ? "destructive" : "default"

  return (
    <Alert
      variant={alertVariant}
      className={cn(tone !== "error" && toneStyles[tone], className)}
      {...props}
    >
      <Icon weight={isLoading ? undefined : "duotone"} />
      <div className="space-y-2">
        <div className="space-y-0.5">
          <AlertTitle>{title}</AlertTitle>
          {description ? (
            <AlertDescription>{description}</AlertDescription>
          ) : null}
        </div>
        {typeof progress === "number" ? <Progress value={progress} /> : null}
      </div>
    </Alert>
  )
}

export { StatusMessage }
