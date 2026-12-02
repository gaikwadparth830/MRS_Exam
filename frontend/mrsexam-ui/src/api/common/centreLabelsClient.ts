import { httpClient } from '../httpClient'

export type CentreLabelsReport = {
  header: {
    sessionNo?: number | null
    month?: string | null
    year?: string | null
    title?: string | null
    titleMr?: string | null
    regionName?: string | null
    rowCount?: number | null
  }
  fileName: string
  rows: Array<{
    centreNo?: string | null
    addressTo?: string | null
    centreName?: string | null
    districtName?: string | null
    add1?: string | null
    add2?: string | null
    pincode?: string | null
    monthYear?: string | null
    line: string
  }>
}

const messageFromError = (error: unknown, fallback: string): string => {
  if (error && typeof error === 'object' && 'response' in error) {
    const response = (error as { response?: { data?: unknown } }).response
    const data = response?.data
    if (typeof data === 'string' && data.trim()) return data
    if (data && typeof data === 'object') {
      const payload = data as Record<string, unknown>
      if (typeof payload.message === 'string' && payload.message.trim()) return payload.message
    }
  }
  if (error instanceof Error && error.message.trim()) return error.message
  return fallback
}

const DEFAULT_ADDRESS_TO = 'श्री मुख्याध्यापक / परीक्षा संचालक'

const downloadBlob = (blob: Blob, fileName: string) => {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

const csvEscape = (value: string): string => {
  if (/[",\r\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`
  return value
}

const formatDistrictPin = (district?: string | null, pin?: string | null): string => {
  const d = (district ?? '').trim()
  const p = (pin ?? '').trim()
  if (d && p) return `${d} - ${p}`
  return d || p
}

const buildLabelBlock = (row: CentreLabelsReport['rows'][number]): string => {
  const addressTo = (row.addressTo ?? '').trim() || DEFAULT_ADDRESS_TO
  const lines = [
    addressTo,
    (row.centreName ?? '').trim(),
    (row.add1 ?? '').trim(),
    (row.add2 ?? '').trim(),
    formatDistrictPin(row.districtName, row.pincode),
  ].filter((line) => line.length > 0)
  return lines.join('\n')
}

export const centreLabelsApi = {
  messageFromError,

  getReport: async (sessionNo?: number): Promise<CentreLabelsReport> => {
    const { data } = await httpClient.get<CentreLabelsReport>('/api/reports/centre-labels', {
      params: sessionNo ? { sessionNo } : undefined,
    })
    return data
  },

  downloadFromReport: (report: CentreLabelsReport) => {
    const rows = report.rows.filter((row) => (row.centreName ?? '').trim().length > 0)
    const text = rows.map((row) => row.line).join('\n') + (rows.length ? '\n' : '')
    downloadBlob(
      new Blob([text], { type: 'text/plain;charset=utf-8' }),
      report.fileName || `centre-labels-${report.header.sessionNo ?? 'session'}.txt`,
    )
  },

  /** Excel-friendly CSV (UTF-8 BOM) for postal label / mail-merge use. */
  downloadExcelCsv: (report: CentreLabelsReport) => {
    const header = [
      'CentreNo',
      'AddressTo',
      'CentreName',
      'Add1',
      'Add2',
      'District',
      'Pin',
      'DistrictPin',
      'LabelBlock',
    ]
    const lines = report.rows
      .filter((row) => (row.centreName ?? '').trim().length > 0)
      .map((row) => {
      const addressTo = (row.addressTo ?? '').trim() || DEFAULT_ADDRESS_TO
      return [
        row.centreNo ?? '',
        addressTo,
        row.centreName ?? '',
        row.add1 ?? '',
        row.add2 ?? '',
        row.districtName ?? '',
        row.pincode ?? '',
        formatDistrictPin(row.districtName, row.pincode),
        buildLabelBlock(row),
      ].map((v) => csvEscape(String(v))).join(',')
    })
    const csv = `\uFEFF${[header.join(','), ...lines].join('\r\n')}\r\n`
    const session = report.header.sessionNo ?? 'session'
    downloadBlob(
      new Blob([csv], { type: 'text/csv;charset=utf-8' }),
      `centre-labels-${session}.csv`,
    )
  },
}
