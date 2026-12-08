import type { Center } from '../api/generatedClient'
import { resolveCentreName } from './resolveCentreName'

type ResultSheetLike<TRow extends { examCentre?: string | null }> = {
  header: {
    centreNo?: string | null
    centreName?: string | null
    rowCount?: number | null
    [key: string]: unknown
  }
  mode: string
  rows: TRow[]
}

/**
 * Splits a region-wide result sheet into one section per exam centre (print page breaks).
 * Always fills centreNo / centreName from row exam centres (even when only one centre).
 */
export const splitResultSheetByCentre = <TRow extends { examCentre?: string | null }>(
  report: ResultSheetLike<TRow>,
  centres: Center[],
): ResultSheetLike<TRow>[] => {
  const order: string[] = []
  const grouped = new Map<string, TRow[]>()

  for (const row of report.rows) {
    const key = (row.examCentre ?? '').trim() || '(blank)'
    if (!grouped.has(key)) {
      grouped.set(key, [])
      order.push(key)
    }
    grouped.get(key)!.push(row)
  }

  if (order.length === 0) {
    const centreNo = (report.header.centreNo ?? '').trim() || null
    return [{
      ...report,
      header: {
        ...report.header,
        centreNo,
        centreName: resolveCentreName(centres, centreNo, report.header.centreName),
      },
    }]
  }

  return order.map((code) => {
    const rows = grouped.get(code) ?? []
    const centreNo = code === '(blank)'
      ? ((report.header.centreNo ?? '').trim() || null)
      : code
    return {
      ...report,
      header: {
        ...report.header,
        centreNo,
        centreName: resolveCentreName(centres, centreNo, report.header.centreName, centreNo),
        rowCount: rows.length,
      },
      rows,
    }
  })
}
