export type PdfPageRange = {
  endPage: number
  label: string
  startPage: number
}

export function normalizePageRangeInput(input: string) {
  return input
    .split(",")
    .map((segment) => segment.trim().replace(/\s*-\s*/g, "-"))
    .filter(Boolean)
    .join(",")
}

export function parsePageRanges(
  input: string,
  sourcePageCount: number,
): PdfPageRange[] {
  const normalizedInput = input.trim()

  if (!normalizedInput) {
    throw new Error("Enter page ranges like 1-3, 4-6, or 8.")
  }

  if (!Number.isInteger(sourcePageCount) || sourcePageCount < 1) {
    throw new Error("The selected PDF does not contain any pages to split.")
  }

  const segments = normalizedInput.split(",")
  const selectedPages = new Set<number>()

  return segments.map((segment) => {
    const trimmedSegment = segment.trim()

    if (!trimmedSegment) {
      throw new Error("Remove empty entries from the page range list.")
    }

    const pageMatch = trimmedSegment.match(/^(\d+)(?:-(\d+))?$/)

    if (!pageMatch) {
      throw new Error(
        `"${trimmedSegment}" is not a valid page range. Use formats like 1-3 or 5.`,
      )
    }

    const startPage = Number(pageMatch[1])
    const endPage = pageMatch[2] ? Number(pageMatch[2]) : startPage

    if (startPage < 1 || endPage < 1) {
      throw new Error("Page numbers start at 1.")
    }

    if (startPage > endPage) {
      throw new Error(
        `"${trimmedSegment}" is reversed. Start each range with the lower page number.`,
      )
    }

    if (endPage > sourcePageCount) {
      throw new Error(
        `"${trimmedSegment}" is outside this ${sourcePageCount}-page PDF.`,
      )
    }

    for (let pageNumber = startPage; pageNumber <= endPage; pageNumber += 1) {
      if (selectedPages.has(pageNumber)) {
        throw new Error(
          `Page ${pageNumber} is selected more than once. Use non-overlapping ranges.`,
        )
      }

      selectedPages.add(pageNumber)
    }

    return {
      startPage,
      endPage,
      label: formatPageRangeLabel({ startPage, endPage }),
    }
  })
}

export function formatPageRangeLabel(
  range: Pick<PdfPageRange, "startPage" | "endPage">,
) {
  return range.startPage === range.endPage
    ? `Page ${range.startPage}`
    : `Pages ${range.startPage}-${range.endPage}`
}
