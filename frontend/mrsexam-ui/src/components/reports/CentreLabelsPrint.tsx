import { Box, Typography } from '@mui/material'

import type { CentreLabelsReport } from '../../api/common/centreLabelsClient'
import { marathiNameFieldSx, toDevanagariDigits } from '../../utils/marathiTransliterate'

export type LabelColumnCount = 2 | 3

type Props = {
  printId: string
  report: CentreLabelsReport
  columns?: LabelColumnCount
}

const marathiSx = marathiNameFieldSx['& .MuiInputBase-input']

export const DEFAULT_ADDRESS_TO = 'श्री मुख्याध्यापक / परीक्षा संचालक'

/** Legacy header — two lines (left). */
const BOOK_POST_LINES = [
  'बुक पोस्ट / मुद्रित साहित्य',
  'अन् रजिस्टर्ड पार्सल',
] as const

/** Legacy sender block — four lines (bottom-left). */
const SENDER_LINES = [
  'प्रेषक -',
  'महाराष्ट्र राष्ट्रभाषा सभा,',
  'राष्ट्रभाषा भवन, नारायण पेठ,',
  'पुणे - ४११ ०३०.',
] as const

/** Rows per A4 page; columns chosen by user. */
const ROWS_PER_PAGE = 4

export const labelsPerPage = (columns: LabelColumnCount): number => columns * ROWS_PER_PAGE

/** Legacy district line: जिल्हा - {district} - {pin} */
export const formatDistrictPin = (district?: string | null, pin?: string | null): string => {
  const d = (district ?? '').trim()
  const p = (pin ?? '').trim()
  const pinMr = p ? toDevanagariDigits(p) : ''
  if (d && pinMr) return `जिल्हा - ${d} - ${pinMr}`
  if (d) return `जिल्हा - ${d}`
  if (pinMr) return pinMr
  return ''
}

const isDistrictLine = (line: string): boolean =>
  /^जिल्हा\s*-/u.test(line.trim())

export const buildLabelLines = (row: CentreLabelsReport['rows'][number]): string[] => {
  const addressTo = (row.addressTo ?? '').trim() || DEFAULT_ADDRESS_TO
  const name = (row.centreName ?? '').trim()
  const add1 = (row.add1 ?? '').trim()
  const add2 = (row.add2 ?? '').trim()
  const districtPin = formatDistrictPin(row.districtName, row.pincode)

  // add2 often already stores "जिल्हा - …"; don't print district twice.
  const addressLines = [add1, add2].filter((line) => line.length > 0)
  const hasDistrictInAddress = addressLines.some(isDistrictLine)
  if (!hasDistrictInAddress && districtPin) addressLines.push(districtPin)
  else if (hasDistrictInAddress && districtPin) {
    // Prefer master district+pin line over a bare "जिल्हा - district" in add2.
    const replaced = addressLines.map((line) => (isDistrictLine(line) ? districtPin : line))
    // Dedupe identical consecutive district lines.
    const deduped: string[] = []
    for (const line of replaced) {
      if (deduped.length > 0 && deduped[deduped.length - 1] === line) continue
      deduped.push(line)
    }
    return [addressTo, name, ...deduped].filter((line) => line.length > 0)
  }

  return [addressTo, name, ...addressLines].filter((line) => line.length > 0)
}

const formatMonthYear = (value?: string | null): string => {
  const raw = (value ?? '').trim()
  if (!raw) return ''
  // Legacy prints अक्तूबर (not अक्टूबर).
  return toDevanagariDigits(raw.replace(/अक्टूबर/g, 'अक्तूबर').replace(/अक्तुबर/g, 'अक्तूबर'))
}

const formatCentreNo = (value?: string | null): string => {
  const raw = (value ?? '').trim()
  if (!raw) return ''
  return toDevanagariDigits(raw)
}

const chunkRows = <T,>(items: T[], size: number): T[][] => {
  const pages: T[][] = []
  for (let i = 0; i < items.length; i += size) {
    pages.push(items.slice(i, i + size))
  }
  return pages
}

type LabelCellProps = {
  row: CentreLabelsReport['rows'][number]
  cellPad: string
  fontHeader: string
  fontBody: string
  fontSender: string
}

const LabelCell = ({ row, cellPad, fontHeader, fontBody, fontSender }: LabelCellProps) => {
  const bodyLines = buildLabelLines(row)
  const monthYear = formatMonthYear(row.monthYear)
  const centreNo = formatCentreNo(row.centreNo)

  return (
    <Box
      className="centre-label-cell"
      sx={{
        padding: cellPad,
        display: 'flex',
        flexDirection: 'column',
        boxSizing: 'border-box',
      }}
    >
      {/* Top: book-post (left, 2 lines) + month/centre (right) */}
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 1.5,
          mb: 1.25,
        }}
      >
        <Box sx={{ flex: '1 1 auto', minWidth: 0 }}>
          {BOOK_POST_LINES.map((line) => (
            <Typography
              key={line}
              sx={{
                fontSize: fontHeader,
                fontWeight: 700,
                lineHeight: 1.2,
              }}
            >
              {line}
            </Typography>
          ))}
        </Box>
        <Box sx={{ textAlign: 'right', flex: '0 0 auto' }}>
          {monthYear ? (
            <Typography sx={{ fontSize: fontHeader, fontWeight: 700, lineHeight: 1.2 }}>
              {monthYear}
            </Typography>
          ) : null}
          {centreNo ? (
            <Typography sx={{ fontSize: fontHeader, fontWeight: 700, lineHeight: 1.2 }}>
              {centreNo}
            </Typography>
          ) : null}
        </Box>
      </Box>

      {/* Middle: recipient address — indented / visually centered like legacy */}
      <Box
        sx={{
          flex: '1 1 auto',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          pl: { xs: '12%', sm: '18%' },
          pr: { xs: '6%', sm: '10%' },
          minHeight: 0,
        }}
      >
        {bodyLines.map((line, index) => (
          <Typography
            key={`${row.centreNo}-body-${index}`}
            sx={{
              fontSize: fontBody,
              fontWeight: 700,
              lineHeight: 1.35,
              wordBreak: 'break-word',
            }}
          >
            {line}
          </Typography>
        ))}
      </Box>

      {/* Bottom-left: sender */}
      <Box sx={{ mt: 'auto', pt: 1 }}>
        {SENDER_LINES.map((line) => (
          <Typography
            key={line}
            sx={{
              fontSize: fontSender,
              fontWeight: 700,
              lineHeight: 1.25,
            }}
          >
            {line}
          </Typography>
        ))}
      </Box>
    </Box>
  )
}

/**
 * Postal centre labels — match legacy print snap:
 * 2-line book-post header, indented recipient, 4-line प्रेषक footer.
 */
export const CentreLabelsPrint = ({ printId, report, columns = 2 }: Props) => {
  const printableRows = report.rows.filter((row) => (row.centreName ?? '').trim().length > 0)
  const perPage = labelsPerPage(columns)
  const pages = chunkRows(printableRows, perPage)
  const isThreeCol = columns === 3
  const gridColumns = isThreeCol ? '1fr 1fr 1fr' : '1fr 1fr'
  const cellPad = isThreeCol ? '4mm 4mm' : '5mm 6mm'
  const fontHeader = isThreeCol ? '8.5pt' : '10pt'
  const fontBody = isThreeCol ? '9.5pt' : '11pt'
  const fontSender = isThreeCol ? '8.5pt' : '10pt'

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
              {pageRows.map((row) => (
                <LabelCell
                  key={row.centreNo ?? row.line}
                  row={row}
                  cellPad={cellPad}
                  fontHeader={fontHeader}
                  fontBody={fontBody}
                  fontSender={fontSender}
                />
              ))}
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
          height: 65mm;
          max-height: 65mm;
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
            height: 65mm;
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
