import { Box, Typography } from '@mui/material'

import type { Center } from '../../api/generatedClient'
import type { ReportPrintHeader } from './ReportPrintChrome'
import { marathiNameFieldSx } from '../../utils/marathiTransliterate'
import { resolveCentreName } from '../../utils/resolveCentreName'

export type PanditResultSheetPrintRow = {
  rollNo?: number | null
  marks1?: string | null
  marks2?: string | null
  marks3?: string | null
  marks4?: string | null
  marks5?: string | null
  marks6?: string | null
  marks7?: string | null
  marks8?: string | null
  totMarks?: number | null
  oralMarks?: string | null
  /** ऐच्छिक — usually blank on Pandit result sheet */
  optionalSubject?: string | null
  grade?: string | null
  result?: string | null
  specialRank?: string | null
}

export type PanditResultSheetSection = {
  header: ReportPrintHeader
  rows: PanditResultSheetPrintRow[]
}

type Props = {
  printId: string
  sections: PanditResultSheetSection[]
  /** `summary` = Rpt_ResultPandit; `details` = Rpt_ResultPanditDetails */
  variant: 'summary' | 'details'
  centres?: Center[]
  signatoryName?: string
  signatoryTitle?: string
}

const GRADE_NOTE = 'केवल लिखित प्राप्तांकों के आधार पर ही श्रेणी निर्धारित की जाती है।'
const EXAM_TITLE = 'राष्ट्रभाषा पंडित परीक्षा'
const marathiSx = marathiNameFieldSx['& .MuiInputBase-input']

const MONTH_HI: Record<string, string> = {
  january: 'जनवरी',
  february: 'फरवरी',
  march: 'मार्च',
  april: 'अप्रैल',
  may: 'मई',
  june: 'जून',
  july: 'जुलाई',
  august: 'अगस्त',
  september: 'सितंबर',
  october: 'अक्टूबर',
  november: 'नवंबर',
  december: 'दिसंबर',
  jan: 'जनवरी',
  feb: 'फरवरी',
  mar: 'मार्च',
  apr: 'अप्रैल',
  jun: 'जून',
  jul: 'जुलाई',
  aug: 'अगस्त',
  sep: 'सितंबर',
  oct: 'अक्टूबर',
  nov: 'नवंबर',
  dec: 'दिसंबर',
}

const toDevanagariDigits = (value: string) =>
  value.replace(/\d/g, (d) => '०१२३४५६७८९'[Number(d)] ?? d)

const hasDevanagari = (value: string) => /[\u0900-\u097F]/.test(value)

const toMarathiMonth = (month?: string | null): string | null => {
  const raw = (month ?? '').trim()
  if (!raw) return null
  if (hasDevanagari(raw)) return raw === 'अक्तूबर' ? 'अक्टूबर' : raw
  return MONTH_HI[raw.toLowerCase()] ?? raw
}

const formatSessionLine = (month?: string | null, year?: string | null) => {
  const monthHi = toMarathiMonth(month)
  const yearText = year?.trim() ? toDevanagariDigits(year.trim()) : null
  if (monthHi && yearText) return `${monthHi} - ${yearText}`
  if (monthHi) return monthHi
  if (yearText) return yearText
  return null
}

const formatPrintDate = (value?: string | null) => {
  if (value) {
    const parsed = new Date(value)
    if (!Number.isNaN(parsed.getTime())) {
      const dd = String(parsed.getDate()).padStart(2, '0')
      const mm = String(parsed.getMonth() + 1).padStart(2, '0')
      return `${dd}-${mm}-${parsed.getFullYear()}`
    }
  }
  const now = new Date()
  const dd = String(now.getDate()).padStart(2, '0')
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  return `${dd}-${mm}-${now.getFullYear()}`
}

const formatCategory = (row: PanditResultSheetPrintRow): string => {
  const rank = (row.specialRank ?? '').trim()
  if (rank) {
    if (/^first\b/i.test(rank)) return 'वि.यो'
    return rank
  }
  return (row.grade ?? '').trim()
}

const resolveCentreLabel = (
  centres: Center[],
  centreNo?: string | null,
  centreName?: string | null,
  preferCity = false,
) => {
  const code = (centreNo ?? '').trim()
  const match = centres.find((c) => (c.centreNo ?? '').trim() === code)
  if (preferCity) {
    const city = (match?.city ?? '').trim()
    if (city) return city
  }
  return resolveCentreName(centres, centreNo, centreName) ?? centreName?.trim() ?? null
}

const StackedTh = ({ lines }: { lines: string[] }) => (
  <th>
    {lines.map((line) => (
      <Box key={line} component="span" sx={{ display: 'block' }}>
        {line}
      </Box>
    ))}
  </th>
)

type CentreBlockProps = {
  variant: 'summary' | 'details'
  sessionLine: string | null
  centreLabel: string | null
  rows: PanditResultSheetPrintRow[]
  dateText: string
  signatoryName?: string
  signatoryTitle: string
  isLast: boolean
}

const CentreBlock = ({
  variant,
  sessionLine,
  centreLabel,
  rows,
  dateText,
  signatoryName,
  signatoryTitle,
  isLast,
}: CentreBlockProps) => {
  const rolls = rows
    .map((row) => row.rollNo)
    .filter((roll): roll is number => roll != null)
  const fromRoll = rolls.length > 0 ? Math.min(...rolls) : null
  const toRoll = rolls.length > 0 ? Math.max(...rolls) : null
  const isDetails = variant === 'details'
  const colSpan = isDetails ? 13 : 6

  return (
    <Box
      className={`result-sheet-centre${isLast ? ' result-sheet-centre-last' : ''}`}
      sx={{
        width: '100%',
        maxWidth: '210mm',
        mx: 'auto',
        px: isDetails ? '8mm' : '14mm',
        pt: '10mm',
        pb: '10mm',
        boxSizing: 'border-box',
        color: '#000',
        bgcolor: '#fff',
        pageBreakAfter: isLast ? 'auto' : 'always',
        breakAfter: isLast ? 'auto' : 'page',
      }}
    >
      <Typography sx={{ textAlign: 'center', fontSize: '15pt', fontWeight: 700, lineHeight: 1.25, mb: 0.25 }}>
        महाराष्ट्र राष्ट्रभाषा सभा, पुणे
      </Typography>
      <Typography sx={{ textAlign: 'center', fontSize: '14pt', fontWeight: 800, lineHeight: 1.25, mb: 0.25 }}>
        {EXAM_TITLE}
      </Typography>
      {isDetails ? (
        <>
          <Typography
            sx={{
              textAlign: 'center',
              fontSize: '13pt',
              fontWeight: 700,
              textDecoration: 'underline',
              lineHeight: 1.3,
              mb: 0.25,
            }}
          >
            परीक्षा फल
          </Typography>
          <Typography sx={{ textAlign: 'center', fontSize: '12pt', fontWeight: 700, lineHeight: 1.3, mb: 1.25 }}>
            {sessionLine ?? '\u00a0'}
          </Typography>
        </>
      ) : (
        <>
          <Typography sx={{ textAlign: 'center', fontSize: '12pt', fontWeight: 700, lineHeight: 1.3, mb: 0.35 }}>
            {sessionLine ?? '\u00a0'}
          </Typography>
          <Typography
            sx={{
              textAlign: 'center',
              fontSize: '13pt',
              fontWeight: 700,
              textDecoration: 'underline',
              lineHeight: 1.3,
              mb: 1.5,
            }}
          >
            परीक्षा फल
          </Typography>
        </>
      )}

      <Box
        component="table"
        sx={{
          width: '100%',
          borderCollapse: 'collapse',
          tableLayout: 'fixed',
          '& th, & td': {
            border: '1px solid #000',
            verticalAlign: 'middle',
            fontSize: isDetails ? '9pt' : '10.5pt',
            fontWeight: 600,
            padding: isDetails ? '2px 2px' : '3px 4px',
            lineHeight: 1.2,
            textAlign: 'center',
          },
          '& th': { fontWeight: 700, height: isDetails ? '34pt' : '36pt' },
          '& td.result-cell': { fontSize: isDetails ? '8.5pt' : '10pt', textAlign: 'left', paddingLeft: '4px' },
          '& td.centre-row': { textAlign: 'left', fontWeight: 700, padding: '3px 6px' },
        }}
      >
        <thead>
          <tr>
            <StackedTh lines={['उम्मीदवार', 'क्रम-संख्या']} />
            {isDetails
              ? [1, 2, 3, 4, 5, 6, 7, 8].map((n) => <th key={n}>{n}</th>)
              : null}
            <StackedTh lines={['कुल', 'प्राप्तांक']} />
            <th>मौखिक</th>
            {!isDetails ? <th>ऐच्छिक</th> : null}
            <th>श्रेणी</th>
            <StackedTh lines={['परीक्षा', 'फल']} />
          </tr>
        </thead>
        <tbody>
          {isDetails ? (
            <tr>
              <td className="centre-row" colSpan={colSpan}>
                केंद्र : {centreLabel?.trim() || '—'}
              </td>
            </tr>
          ) : null}
          {rows.map((row, index) => (
            <tr key={`${row.rollNo ?? 'x'}-${index}`}>
              <td>{row.rollNo ?? ''}</td>
              {isDetails ? (
                <>
                  <td>{row.marks1 ?? ''}</td>
                  <td>{row.marks2 ?? ''}</td>
                  <td>{row.marks3 ?? ''}</td>
                  <td>{row.marks4 ?? ''}</td>
                  <td>{row.marks5 ?? ''}</td>
                  <td>{row.marks6 ?? ''}</td>
                  <td>{row.marks7 ?? ''}</td>
                  <td>{row.marks8 ?? ''}</td>
                </>
              ) : null}
              <td>{row.totMarks ?? ''}</td>
              <td>{row.oralMarks ?? ''}</td>
              {!isDetails ? <td>{row.optionalSubject ?? ''}</td> : null}
              <td>{formatCategory(row)}</td>
              <td className="result-cell">{(row.result ?? '').trim()}</td>
            </tr>
          ))}
        </tbody>
      </Box>

      <Box sx={{ mt: 1.5, fontSize: '11pt', fontWeight: 600, lineHeight: 1.5 }}>
        {!isDetails ? (
          <Typography sx={{ fontSize: '11pt', fontWeight: 600 }}>
            केंद्र : {centreLabel?.trim() || '—'}
          </Typography>
        ) : null}
        <Typography sx={{ fontSize: '11pt', fontWeight: 600 }}>
          क्रमसंख्या{' '}
          {fromRoll != null && toRoll != null ? `${fromRoll} से ${toRoll}` : '—'}
        </Typography>
        <Typography sx={{ fontSize: '10.5pt', fontWeight: 600, mt: 0.25 }}>
          {GRADE_NOTE}
        </Typography>
      </Box>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 3,
          mt: 2.5,
        }}
      >
        <Typography sx={{ fontSize: '11pt', fontWeight: 600 }}>
          {isDetails ? 'तारीख' : 'परीक्षा फल तारीख'} {dateText}
        </Typography>
        <Box sx={{ textAlign: 'center', minWidth: '40%' }}>
          {signatoryName ? (
            <Typography sx={{ fontSize: '11pt', fontWeight: 600, mb: 0.25 }}>
              {signatoryName}
            </Typography>
          ) : (
            <Box sx={{ borderBottom: '1px solid #000', height: '24pt', mb: 0.5, mx: '12%' }} />
          )}
          <Typography sx={{ fontSize: '11pt', fontWeight: 600 }}>
            {signatoryTitle}
          </Typography>
        </Box>
      </Box>
    </Box>
  )
}

/**
 * Pandit legacy result prints:
 * - summary → Rpt_ResultPandit (total / oral / optional / grade / result)
 * - details → Rpt_ResultPanditDetails (papers 1–8 + total / oral / grade / result)
 */
export const PanditResultSheetPrint = ({
  printId,
  sections,
  variant,
  centres = [],
  signatoryName = variant === 'summary' ? 'सौ. सुचित्रा कुलकर्णी' : undefined,
  signatoryTitle = 'सचिव, परीक्षा विभाग',
}: Props) => {
  const blocks = sections.length > 0
    ? sections.map((section, sectionIndex) => {
        const code = section.header.centreNo ?? 'centre'
        return {
          key: `pandit-res-${variant}-${sectionIndex}-${code}`,
          rows: section.rows,
          sessionLine: formatSessionLine(section.header.month, section.header.year),
          centreLabel: resolveCentreLabel(
            centres,
            section.header.centreNo,
            section.header.centreName,
            variant === 'details',
          ),
          dateText: formatPrintDate(section.header.resultDate),
        }
      })
    : [{
        key: `pandit-res-${variant}-empty`,
        rows: [] as PanditResultSheetPrintRow[],
        sessionLine: null as string | null,
        centreLabel: null as string | null,
        dateText: formatPrintDate(null),
      }]

  return (
    <>
      <Box
        id={printId}
        className="report-print-root result-sheet pandit-result-sheet"
        sx={{
          ...marathiSx,
          color: '#000',
          bgcolor: '#fff',
          fontFamily: '"Noto Sans Devanagari", "Mangal", "Kokila", "Arial Unicode MS", sans-serif',
        }}
      >
        {blocks.map((block, index) => (
          <CentreBlock
            key={block.key}
            variant={variant}
            sessionLine={block.sessionLine}
            centreLabel={block.centreLabel}
            rows={block.rows}
            dateText={block.dateText}
            signatoryName={signatoryName}
            signatoryTitle={signatoryTitle}
            isLast={index === blocks.length - 1}
          />
        ))}
      </Box>

      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 8mm 0; }
          body * { visibility: hidden !important; }
          #${printId}, #${printId} * { visibility: visible !important; }
          #${printId} {
            position: absolute;
            left: 0;
            top: 0;
            width: 210mm;
            margin: 0;
            padding: 0;
            color: #000 !important;
            background: #fff !important;
            font-family: "Noto Sans Devanagari", "Mangal", "Kokila", "Arial Unicode MS", sans-serif !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          #${printId} .result-sheet-centre {
            page-break-after: always;
            break-after: page;
          }
          #${printId} .result-sheet-centre-last {
            page-break-after: auto;
            break-after: auto;
          }
          .no-print { display: none !important; }
        }
      `}</style>
    </>
  )
}
