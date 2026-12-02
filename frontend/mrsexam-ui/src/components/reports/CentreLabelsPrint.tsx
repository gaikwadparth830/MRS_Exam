import { Box, Typography } from '@mui/material'

import type { CentreLabelsReport } from '../../api/common/centreLabelsClient'
import { marathiNameFieldSx } from '../../utils/marathiTransliterate'

export type LabelColumnCount = 2 | 3

type Props = {
  printId: string
  report: CentreLabelsReport
  columns?: LabelColumnCount
}

const marathiSx = marathiNameFieldSx['& .MuiInputBase-input']

export const DEFAULT_ADDRESS_TO = 'श्री मुख्याध्यापक / परीक्षा संचालक'

/** Rows per A4 page (height fixed); columns chosen by user. */
const ROWS_PER_PAGE = 5

export const labelsPerPage = (columns: LabelColumnCount): number => columns * ROWS_PER_PAGE

export const formatDistrictPin = (district?: string | null, pin?: string | null): string => {
  const d = (district ?? '').trim()
  const p = (pin ?? '').trim()
  if (d && p) return `${d} - ${p}`
  return d || p
}

export const buildLabelLines = (row: CentreLabelsReport['rows'][number]): string[] => {
  const addressTo = (row.addressTo ?? '').trim() || DEFAULT_ADDRESS_TO
  const name = (row.centreName ?? '').trim()
  const add1 = (row.add1 ?? '').trim()
  const add2 = (row.add2 ?? '').trim()
  const districtPin = formatDistrictPin(row.districtName, row.pincode)
  return [addressTo, name, add1, add2, districtPin].filter((line) => line.length > 0)
}

const chunkRows = <T,>(items: T[], size: number): T[][] => {
  const pages: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    pages.push(items.slice(i, i + size))
  }
  return pages
}

/**
 * Postal centre labels — FoxPro-style address block for print.
 * Column count is user-selectable (2 or 3).
 */
export const CentreLabelsPrint = ({ printId, report, columns = 2 }: Props) => {
  const printableRows = report.rows.filter((row) => (row.centreName ?? '').trim().length > 0)
  const perPage = labelsPerPage(columns)
  const pages = chunkRows(printableRows, perPage)
  const isThreeCol = columns === 3
  const gridColumns = isThreeCol ? '1fr 1fr 1fr' : '1fr 1fr'
  const cellPad = isThreeCol ? '4mm 4mm' : '5mm 7mm'
  const fontTo = isThreeCol ? '9.5pt' : '10.5pt'
  const fontBody = isThreeCol ? '10pt' : '11pt'

  return (
    <>
      <Box
        id={printId}
        className={`report-print-root centre-labels centre-labels-cols-${columns}`}
        sx={{
          ...marathiSx,
          color: '#000',
          bgcolor: '#fff',
          fontFamily: '"Noto Sans Devanagari", "Mangal", "Kokila", "Arial Unicode MS", sans-serif',
          width: '100%',
          maxWidth: '210mm',
          mx: 'auto',
          boxSizing: 'border-box',
        }}
      >
        {pages.map((pageRows, pageIndex) => (
          <Box
            key={`label-page-${pageIndex}`}
            className={`centre-labels-page${pageIndex < pages.length - 1 ? ' centre-labels-page-break' : ''}`}
          >
            <Box
              className="centre-labels-grid"
              sx={{ gridTemplateColumns: gridColumns }}
            >
              {pageRows.map((row) => {
                const lines = buildLabelLines(row)
                return (
                  <Box
                    key={row.centreNo ?? row.line}
                    className="centre-label-cell"
                    sx={{ padding: cellPad }}
                  >
                    {lines.map((line, index) => (
                      <Typography
                        key={`${row.centreNo}-${index}`}
                        sx={{
                          fontSize: index === 0 ? fontTo : fontBody,
                          fontWeight: index <= 1 ? 700 : 500,
                          lineHeight: 1.3,
                          wordBreak: 'break-word',
                        }}
                      >
                        {line}
                      </Typography>
                    ))}
                  </Box>
                )
              })}
            </Box>
          </Box>
        ))}
      </Box>

      <style>{`
        .centre-labels-grid {
          display: grid;
          gap: 0;
          width: 100%;
        }
        .centre-label-cell {
          height: 52mm;
          max-height: 52mm;
          border: 0.4pt dashed #bbb;
          box-sizing: border-box;
          overflow: hidden;
        }
        .centre-labels-page {
          width: 100%;
        }
        .centre-labels-page-break {
          page-break-after: always;
          break-after: page;
        }
        @media print {
          @page {
            size: A4 portrait;
            margin: 8mm 6mm;
          }
          html, body, #root {
            height: auto !important;
            overflow: visible !important;
            background: #fff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .no-print {
            display: none !important;
          }
          #${printId} {
            position: static !important;
            width: 100% !important;
            max-width: none !important;
            margin: 0 !important;
            padding: 0 !important;
            color: #000 !important;
            background: #fff !important;
          }
          .centre-label-cell {
            border-color: transparent;
            height: 52mm;
          }
          .centre-labels-page-break {
            page-break-after: always !important;
            break-after: page !important;
          }
        }
      `}</style>
    </>
  )
}
