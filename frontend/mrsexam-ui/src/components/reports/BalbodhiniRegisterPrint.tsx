import { Box, Typography } from '@mui/material'

import { marathiNameFieldSx } from '../../utils/marathiTransliterate'
import type { ReportPrintHeader } from './ReportPrintChrome'

export type BalbodhiniRegisterPrintRow = {
  rollNo?: number | null
  name?: string | null
  marks1?: string | null
  totMarks?: number | null
  grade?: string | null
  specialRank?: string | null
  examCentre?: string | null
  centreName?: string | null
  regionName?: string | null
}

export type BalbodhiniRegisterSummary = {
  passCount: number
  failCount: number
  absentCount: number
  stoppedCount: number
  totalCandidates: number
  passPercent: string
}

type Props = {
  printId: string
  header: ReportPrintHeader
  rows: BalbodhiniRegisterPrintRow[]
  summary?: BalbodhiniRegisterSummary | null
  examTitleMr?: string
}

const MONTH_HI: Record<string, string> = {
  january: 'जनवरी',
  february: 'फेब्रुवारी',
  march: 'मार्च',
  april: 'एप्रिल',
  may: 'मे',
  june: 'जून',
  july: 'जुलै',
  august: 'ऑगस्ट',
  september: 'सप्टेंबर',
  october: 'ऑक्टोबर',
  november: 'नोव्हेंबर',
  december: 'डिसेंबर',
  jan: 'जनवरी',
  feb: 'फेब्रुवारी',
  mar: 'मार्च',
  apr: 'एप्रिल',
  jun: 'जून',
  jul: 'जुलै',
  aug: 'ऑगस्ट',
  sep: 'सप्टेंबर',
  oct: 'ऑक्टोबर',
  nov: 'नोव्हेंबर',
  dec: 'डिसेंबर',
  फरवरी: 'फेब्रुवारी',
}

const MONTH_DV: Record<string, string> = {
  '¡ò®ú´É®úÒ': 'फेब्रुवारी',
  '¨ÉÉSÉÇ': 'मार्च',
  '+CiÉÚ¤É®ú': 'ऑक्टोबर',
  'ÊºÉiÉÆ¤É®ú': 'सप्टेंबर',
}

const marathiSx = marathiNameFieldSx['& .MuiInputBase-input']

const toDevanagariDigits = (value: string | number) =>
  String(value).replace(/\d/g, (d) => '०१२३४५६७८९'[Number(d)] ?? d)

const hasDevanagari = (value: string) => /[\u0900-\u097F]/.test(value)

const toMonthMr = (month?: string | null): string | null => {
  const raw = (month ?? '').trim()
  if (!raw) return null
  if (hasDevanagari(raw)) {
    return MONTH_HI[raw] ?? (raw === 'अक्तूबर' ? 'ऑक्टोबर' : raw)
  }
  const fromEnglish = MONTH_HI[raw.toLowerCase()]
  if (fromEnglish) return fromEnglish
  return MONTH_DV[raw] ?? raw
}

const formatSessionLine = (month?: string | null, year?: string | null) => {
  const monthMr = toMonthMr(month)
  const yearText = year?.trim() ? toDevanagariDigits(year.trim()) : null
  if (monthMr && yearText) return `${monthMr} ${yearText}`
  if (monthMr) return monthMr
  if (yearText) return yearText
  return null
}

/** Legacy register श्रेणी: FIRST / VI.YO → वि.यो., else grade no. */
const formatGrade = (row: BalbodhiniRegisterPrintRow): string => {
  const rank = (row.specialRank ?? '').trim()
  if (rank && /^first\b/i.test(rank)) return 'वि.यो.'
  const grade = (row.grade ?? '').trim()
  if (!grade) return ''
  if (/^vi\.?\s*yo\.?$/i.test(grade)) return 'वि.यो.'
  return grade
}

type CentreGroup = {
  key: string
  centreName: string
  regionName: string
  rows: BalbodhiniRegisterPrintRow[]
}

const groupByCentre = (rows: BalbodhiniRegisterPrintRow[]): CentreGroup[] => {
  const groups: CentreGroup[] = []
  const indexByKey = new Map<string, number>()

  for (const row of rows) {
    const centreKey = (row.examCentre ?? '').trim() || (row.centreName ?? '').trim() || '_'
    const regionKey = (row.regionName ?? '').trim()
    const key = `${centreKey}||${regionKey}`
    const existing = indexByKey.get(key)
    if (existing == null) {
      indexByKey.set(key, groups.length)
      groups.push({
        key,
        centreName: (row.centreName ?? '').trim() || centreKey,
        regionName: regionKey,
        rows: [row],
      })
    } else {
      groups[existing].rows.push(row)
    }
  }

  return groups
}

const formatPercentMr = (value: string) => {
  const trimmed = value.trim()
  if (!trimmed) return ''
  const withDigits = toDevanagariDigits(trimmed)
  return withDigits.includes('%') ? withDigits : `${withDigits} %`
}

type SummaryLineProps = {
  label: string
  value: string
  trailing?: string
}

const SummaryLine = ({ label, value, trailing }: SummaryLineProps) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: '7.5rem 8.5rem auto',
      alignItems: 'end',
      columnGap: 1.5,
      mb: 1.1,
      fontSize: '12.5pt',
      fontWeight: 700,
      lineHeight: 1.35,
    }}
  >
    <Box component="span">{label}</Box>
    <Box
      component="span"
      sx={{
        borderBottom: '1px solid #000',
        textAlign: 'center',
        minHeight: '1.15em',
        px: 0.5,
      }}
    >
      {value || '\u00a0'}
    </Box>
    <Box component="span" sx={{ minWidth: '5rem' }}>
      {trailing || '\u00a0'}
    </Box>
  </Box>
)

/**
 * Legacy Rpt_RGBalbodhini — centre-banded register with marks1 + grade.
 */
export const BalbodhiniRegisterPrint = ({
  printId,
  header,
  rows,
  summary = null,
  examTitleMr = 'राष्ट्रभाषा - बालबोधिनी परीक्षा',
}: Props) => {
  const sessionLine = formatSessionLine(header.month, header.year)
  const groups = groupByCentre(rows)

  return (
    <>
      <Box
        id={printId}
        className="report-print-root balbodhini-register"
        sx={{
          ...marathiSx,
          color: '#000',
          bgcolor: '#fff',
          fontFamily: '"Noto Sans Devanagari", "Mangal", "Kokila", "Arial Unicode MS", sans-serif',
          width: '100%',
          maxWidth: '210mm',
          mx: 'auto',
          px: '10mm',
          pt: '8mm',
          pb: '10mm',
          boxSizing: 'border-box',
        }}
      >
        <Typography
          sx={{
            textAlign: 'center',
            fontSize: '15pt',
            fontWeight: 700,
            lineHeight: 1.25,
            mb: 0.25,
          }}
        >
          महाराष्ट्र राष्ट्रभाषा सभा, पुणे
        </Typography>
        <Typography
          sx={{
            textAlign: 'center',
            fontSize: '14pt',
            fontWeight: 700,
            lineHeight: 1.25,
            mb: 0.2,
          }}
        >
          {examTitleMr}
        </Typography>
        <Typography
          sx={{
            textAlign: 'center',
            fontSize: '13pt',
            fontWeight: 700,
            lineHeight: 1.3,
            mb: 0.2,
          }}
        >
          Register
        </Typography>
        <Typography
          sx={{
            textAlign: 'center',
            fontSize: '12pt',
            fontWeight: 700,
            lineHeight: 1.3,
            mb: 1.25,
          }}
        >
          {sessionLine ?? '\u00a0'}
        </Typography>

        <Box
          component="table"
          sx={{
            width: '100%',
            borderCollapse: 'collapse',
            tableLayout: 'fixed',
            '& th, & td': {
              border: '1px solid #000',
              verticalAlign: 'middle',
              fontSize: '10pt',
              fontWeight: 600,
              padding: '2px 4px',
              lineHeight: 1.25,
            },
            '& th': {
              textAlign: 'center',
              fontWeight: 700,
            },
            '& td.roll-cell': { textAlign: 'center', width: '12%' },
            '& td.name-cell': { textAlign: 'left', width: '42%' },
            '& td.num-cell': { textAlign: 'center', width: '12%' },
            '& td.grade-cell': { textAlign: 'center', width: '14%' },
            '& td.centre-band': {
              textAlign: 'left',
              fontWeight: 700,
              padding: '4px 6px',
            },
          }}
        >
          <thead>
            <tr>
              <th rowSpan={2}>अनुक्रमांक</th>
              <th rowSpan={2}>परीक्षार्थी चे नाव</th>
              <th colSpan={1}>अंक वितरण</th>
              <th rowSpan={2}>
                <Box component="span" sx={{ display: 'block' }}>प्रश्नपत्रां</Box>
                <Box component="span" sx={{ display: 'block' }}>चे गुण</Box>
              </th>
              <th rowSpan={2}>श्रेणी</th>
            </tr>
            <tr>
              <th>1</th>
            </tr>
          </thead>
          <tbody>
            {groups.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center' }}>—</td>
              </tr>
            ) : (
              groups.flatMap((group) => [
                <tr key={`band-${group.key}`}>
                  <td className="centre-band" colSpan={5}>
                    <Box
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 2,
                        width: '100%',
                      }}
                    >
                      <Box component="span">
                        परीक्षा केंद्र : {group.centreName || '—'}
                      </Box>
                      <Box component="span" sx={{ whiteSpace: 'nowrap' }}>
                        विभाग : {group.regionName || '—'}
                      </Box>
                    </Box>
                  </td>
                </tr>,
                ...group.rows.map((row, index) => (
                  <tr key={`${group.key}-${row.rollNo ?? 'x'}-${index}`}>
                    <td className="roll-cell">{row.rollNo ?? ''}</td>
                    <td className="name-cell">{row.name ?? ''}</td>
                    <td className="num-cell">{row.marks1 ?? ''}</td>
                    <td className="num-cell">{row.totMarks ?? row.marks1 ?? ''}</td>
                    <td className="grade-cell">{formatGrade(row)}</td>
                  </tr>
                )),
              ])
            )}
          </tbody>
        </Box>

        {summary ? (
          <Box
            className="register-summary"
            sx={{
              mt: 3,
              pt: 1,
              // Stay on the last page when space remains; browser page-breaks only if needed.
              pageBreakBefore: 'auto',
              breakBefore: 'auto',
              pageBreakInside: 'avoid',
              breakInside: 'avoid',
            }}
          >
            <SummaryLine
              label="उत्तीर्ण"
              value={toDevanagariDigits(summary.passCount)}
              trailing={formatPercentMr(summary.passPercent)}
            />
            <SummaryLine
              label="अनुत्तीर्ण"
              value={toDevanagariDigits(summary.failCount)}
            />
            <SummaryLine
              label="अनुपस्थित"
              value={toDevanagariDigits(summary.absentCount)}
            />
            <SummaryLine
              label="स्थगित"
              value={summary.stoppedCount === 0 ? '' : toDevanagariDigits(summary.stoppedCount)}
            />
            <SummaryLine
              label="कुल"
              value={toDevanagariDigits(summary.totalCandidates)}
            />
          </Box>
        ) : null}
      </Box>

      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm 8mm; }
          body * { visibility: hidden !important; }
          #${printId}, #${printId} * { visibility: visible !important; }
          #${printId} {
            position: absolute;
            left: 0;
            top: 0;
            width: 210mm;
            margin: 0;
            padding: 8mm 10mm 10mm;
            color: #000 !important;
            background: #fff !important;
            font-family: "Noto Sans Devanagari", "Mangal", "Kokila", "Arial Unicode MS", sans-serif !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          #${printId} .register-summary {
            page-break-before: auto;
            break-before: auto;
            page-break-inside: avoid;
            break-inside: avoid;
            margin-top: 10mm;
          }
          .no-print { display: none !important; }
        }
      `}</style>
    </>
  )
}
