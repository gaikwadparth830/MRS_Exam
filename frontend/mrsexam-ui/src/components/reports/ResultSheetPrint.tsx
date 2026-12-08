import { Box, Typography } from '@mui/material'

import type { Center } from '../../api/generatedClient'
import type { ReportPrintHeader } from './ReportPrintChrome'
import { marathiNameFieldSx } from '../../utils/marathiTransliterate'
import { resolveCentreName } from '../../utils/resolveCentreName'

export type ResultSheetPrintRow = {
  rollNo?: number | null
  name?: string | null
  /** Optional subject (मराठी ऐच्छिक) — Praveen regLang; usually blank for Prabodh */
  optionalSubject?: string | null
  totMarks?: number | null
  oralMarks?: string | null
  grade?: string | null
  specialRank?: string | null
}

export type ResultSheetCentreSection = {
  header: ReportPrintHeader
  mode: string
  rows: ResultSheetPrintRow[]
}

type Props = {
  printId: string
  sections: ResultSheetCentreSection[]
  /** Devanagari exam title, e.g. राष्ट्रभाषा - बालबोधिनी परीक्षा */
  examTitleMr: string
  signatoryTitle?: string
  /**
   * `simple` — Balbodhini/Prathamik-style: क्रमसंख्या, name?, कुल प्राप्तांक (१००), श्रेणी
   * `full` — Prabodh/Praveen/Pandit: क्रमसंख्या, name?, optional, total, oral, grade
   */
  variant?: 'simple' | 'full'
  /** Shown in simple total header, e.g. १०० */
  maxMarksLabel?: string
  /** Used to resolve परीक्षा केंद्र name when header.centreName is missing. */
  centres?: Center[]
}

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

const MONTH_DV: Record<string, string> = {
  '¡ò®ú´É®úÒ': 'फरवरी',
  '¨ÉÉSÉÇ': 'मार्च',
  '+CiÉÚ¤É®ú': 'अक्टूबर',
  'ÊºÉiÉÆ¤É®ú': 'सितंबर',
}

const GRADE_NOTE = 'केवल लिखित प्राप्तांकों के आधार पर ही श्रेणी निर्धारित की जाती है।'

const marathiSx = marathiNameFieldSx['& .MuiInputBase-input']

const toDevanagariDigits = (value: string) =>
  value.replace(/\d/g, (d) => '०१२३४५६७८९'[Number(d)] ?? d)

const hasDevanagari = (value: string) => /[\u0900-\u097F]/.test(value)

const toMarathiMonth = (month?: string | null): string | null => {
  const raw = (month ?? '').trim()
  if (!raw) return null
  if (hasDevanagari(raw)) {
    return raw === 'अक्तूबर' ? 'अक्टूबर' : raw
  }
  const fromEnglish = MONTH_HI[raw.toLowerCase()]
  if (fromEnglish) return fromEnglish
  const fromDv = MONTH_DV[raw]
  if (fromDv) return fromDv
  return raw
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
      const yyyy = parsed.getFullYear()
      return `${dd}-${mm}-${yyyy}`
    }
  }
  const now = new Date()
  const dd = String(now.getDate()).padStart(2, '0')
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const yyyy = now.getFullYear()
  return `${dd}-${mm}-${yyyy}`
}

/** Legacy श्रेणी: FIRST → वि.यो, else GRADE_NAME from API (resolved from grade no). */
const formatCategory = (row: ResultSheetPrintRow): string => {
  const rank = (row.specialRank ?? '').trim()
  if (rank) {
    if (/^first\b/i.test(rank)) return 'वि.यो'
    return rank
  }
  return (row.grade ?? '').trim()
}

type CentreBlockProps = {
  examTitleMr: string
  sessionLine: string | null
  centreName: string | null
  rows: ResultSheetPrintRow[]
  showNames: boolean
  dateText: string
  signatoryTitle: string
  isLast: boolean
  variant: 'simple' | 'full'
  maxMarksLabel: string
}

const CentreBlock = ({
  examTitleMr,
  sessionLine,
  centreName,
  rows,
  showNames,
  dateText,
  signatoryTitle,
  isLast,
  variant,
  maxMarksLabel,
}: CentreBlockProps) => {
  const rolls = rows
    .map((row) => row.rollNo)
    .filter((roll): roll is number => roll != null)
  const fromRoll = rolls.length > 0 ? Math.min(...rolls) : null
  const toRoll = rolls.length > 0 ? Math.max(...rolls) : null
  const simple = variant === 'simple'

  return (
    <Box
      className={`result-sheet-centre${isLast ? ' result-sheet-centre-last' : ''}`}
      sx={{
        width: '100%',
        maxWidth: '210mm',
        mx: 'auto',
        px: '14mm',
        pt: '12mm',
        pb: '12mm',
        boxSizing: 'border-box',
        color: '#000',
        bgcolor: '#fff',
        pageBreakAfter: isLast ? 'auto' : 'always',
        breakAfter: isLast ? 'auto' : 'page',
      }}
    >
      <Typography
        sx={{
          textAlign: 'center',
          fontSize: '16pt',
          fontWeight: 700,
          lineHeight: 1.25,
          mb: 0.35,
        }}
      >
        महाराष्ट्र राष्ट्रभाषा सभा, पुणे
      </Typography>
      <Typography
        sx={{
          textAlign: 'center',
          fontSize: '15pt',
          fontWeight: 800,
          lineHeight: 1.25,
          mb: 0.25,
        }}
      >
        {examTitleMr}
      </Typography>
      <Typography
        sx={{
          textAlign: 'center',
          fontSize: '12pt',
          fontWeight: 700,
          lineHeight: 1.3,
          mb: 0.75,
        }}
      >
        {sessionLine ?? '\u00a0'}
      </Typography>
      <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1.75 }}>
        <Typography
          sx={{
            textAlign: 'center',
            fontSize: '13pt',
            fontWeight: 700,
            lineHeight: 1.3,
            px: 2.5,
            py: 0.35,
            border: '1.5px solid #000',
            borderRadius: '10px',
          }}
        >
          परीक्षा - फल
        </Typography>
      </Box>

      <Box
        component="table"
        sx={{
          width: '100%',
          borderCollapse: 'collapse',
          tableLayout: 'fixed',
          '& th, & td': {
            border: '1px solid #000',
            verticalAlign: 'middle',
            fontSize: '10.5pt',
            fontWeight: 600,
            padding: '3px 5px',
            lineHeight: 1.25,
          },
          '& th': {
            textAlign: 'center',
            fontWeight: 700,
            height: '30pt',
          },
          '& td.roll-cell': {
            textAlign: 'center',
            width: simple ? (showNames ? '14%' : '20%') : '12%',
          },
          '& td.name-cell': {
            textAlign: 'left',
            width: simple ? '48%' : '36%',
            fontWeight: 600,
          },
          '& td.opt-cell': {
            textAlign: 'center',
            width: '14%',
          },
          '& td.num-cell': {
            textAlign: 'center',
            width: simple ? (showNames ? '20%' : '40%') : '12%',
          },
          '& td.grade-cell': {
            textAlign: 'center',
            width: simple ? (showNames ? '18%' : '40%') : '14%',
          },
        }}
      >
        <thead>
          <tr>
            <th>क्रमसंख्या</th>
            {showNames ? <th>परीक्षार्थी का नाम</th> : null}
            {!simple ? (
              <th>
                <Box component="span" sx={{ display: 'block' }}>मराठी</Box>
                <Box component="span" sx={{ display: 'block' }}>ऐच्छिक</Box>
              </th>
            ) : null}
            {simple ? (
              <th>
                <Box component="span" sx={{ display: 'block' }}>कुल प्राप्तांक</Box>
                <Box component="span" sx={{ display: 'block' }}>({maxMarksLabel})</Box>
              </th>
            ) : (
              <th>
                <Box component="span" sx={{ display: 'block' }}>कुल</Box>
                <Box component="span" sx={{ display: 'block' }}>प्राप्तांक</Box>
              </th>
            )}
            {!simple ? <th>मौखिक</th> : null}
            <th>श्रेणी</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row.rollNo ?? 'x'}-${index}`}>
              <td className="roll-cell">{row.rollNo ?? ''}</td>
              {showNames ? (
                <td className="name-cell">{row.name ?? ''}</td>
              ) : null}
              {!simple ? (
                <td className="opt-cell">{row.optionalSubject ?? ''}</td>
              ) : null}
              <td className="num-cell">{row.totMarks ?? ''}</td>
              {!simple ? (
                <td className="num-cell">{row.oralMarks ?? ''}</td>
              ) : null}
              <td className="grade-cell">{formatCategory(row)}</td>
            </tr>
          ))}
        </tbody>
      </Box>

      <Box sx={{ mt: 1.75, fontSize: '11pt', fontWeight: 600, lineHeight: 1.55 }}>
        <Typography sx={{ fontSize: '11pt', fontWeight: 600 }}>
          परीक्षा केंद्र : {centreName?.trim() || '—'}
        </Typography>
        <Typography sx={{ fontSize: '11pt', fontWeight: 600 }}>
          क्रमसंख्या :{' '}
          {fromRoll != null && toRoll != null ? `${fromRoll} से ${toRoll}` : '—'}
        </Typography>
        {!simple ? (
          <Typography sx={{ fontSize: '10.5pt', fontWeight: 600, mt: 0.35 }}>
            {GRADE_NOTE}
          </Typography>
        ) : null}
      </Box>

      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          gap: 3,
          mt: 3,
        }}
      >
        <Typography sx={{ fontSize: '11pt', fontWeight: 600 }}>
          परीक्षा फल तारीख : {dateText}
        </Typography>
        <Box sx={{ textAlign: 'center', minWidth: '42%' }}>
          <Box sx={{ borderBottom: '1px solid #000', height: '28pt', mb: 0.5, mx: '10%' }} />
          <Typography sx={{ fontSize: '11pt', fontWeight: 600 }}>
            {signatoryTitle}
          </Typography>
        </Box>
      </Box>
    </Box>
  )
}

/**
 * Legacy result sheet (परीक्षा - फल).
 * One centre per print section; footer sits right after that centre’s rows; page-break between centres.
 */
export const ResultSheetPrint = ({
  printId,
  sections,
  examTitleMr,
  signatoryTitle = 'सचिव, परीक्षा विभाग',
  variant = 'full',
  maxMarksLabel = '१००',
  centres = [],
}: Props) => {
  const blocks = sections.length > 0
    ? sections.map((section, sectionIndex) => {
        const code = section.header.centreNo ?? 'centre'
        return {
          key: `res-${sectionIndex}-${code}`,
          rows: section.rows,
          sessionLine: formatSessionLine(section.header.month, section.header.year),
          // Legacy footer shows centre name only (not centre code).
          centreName: resolveCentreName(
            centres,
            section.header.centreNo,
            section.header.centreName,
          ),
          showNames: section.mode !== 'noname',
          dateText: formatPrintDate(section.header.resultDate),
        }
      })
    : [{
        key: 'res-empty',
        rows: [] as ResultSheetPrintRow[],
        sessionLine: null as string | null,
        centreName: null as string | null,
        showNames: true,
        dateText: formatPrintDate(null),
      }]

  return (
    <>
      <Box
        id={printId}
        className="report-print-root result-sheet"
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
            examTitleMr={examTitleMr}
            sessionLine={block.sessionLine}
            centreName={block.centreName}
            rows={block.rows}
            showNames={block.showNames}
            dateText={block.dateText}
            signatoryTitle={signatoryTitle}
            isLast={index === blocks.length - 1}
            variant={variant}
            maxMarksLabel={maxMarksLabel}
          />
        ))}
      </Box>

      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm 0; }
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
