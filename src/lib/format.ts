const BYTE_UNITS = ["B", "KB", "MB", "GB"] as const

export function formatBytes(bytes: number) {
  if (bytes <= 0) {
    return "0 B"
  }

  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    BYTE_UNITS.length - 1,
  )
  const value = bytes / 1024 ** exponent
  const hasFraction = value < 10 && exponent > 0

  return `${value.toFixed(hasFraction ? 1 : 0)} ${BYTE_UNITS[exponent]}`
}

export function formatFileCount(count: number) {
  const suffix = count === 1 ? "PDF" : "PDFs"

  return `${count} ${suffix}`
}
