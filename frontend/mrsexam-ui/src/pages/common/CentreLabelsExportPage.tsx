import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Button,
  Card,
  CardContent,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Stack,
  Typography,
} from '@mui/material'

import { centreLabelsApi, type CentreLabelsReport } from '../../api/common/centreLabelsClient'
import {
  CentreLabelsPrint,
  labelsPerPage,
  type LabelColumnCount,
} from '../../components/reports/CentreLabelsPrint'
import { PageFrame } from '../../layout/PageFrame'

type Props = {
  defaultSessionNo?: number
}

const PRINT_ID = 'centre-labels-print'

/** Common export — legacy Frm_ExportData / centre address labels (FR-089). */
export const CentreLabelsExportPage = ({ defaultSessionNo }: Props) => {
  const [report, setReport] = useState<CentreLabelsReport | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [columns, setColumns] = useState<LabelColumnCount>(2)

  useEffect(() => {
    const previous = document.title
    document.title = 'MRS Exam'
    return () => {
      document.title = previous
    }
  }, [])

  const onGenerate = async () => {
    setError(null)
    setIsLoading(true)
    setReport(null)
    try {
      setReport(await centreLabelsApi.getReport(defaultSessionNo))
    } catch (err) {
      setError(centreLabelsApi.messageFromError(err, err instanceof Error ? err.message : 'Export failed.'))
    } finally {
      setIsLoading(false)
    }
  }

  const labelCount = useMemo(
    () => (report ? report.rows.filter((r) => (r.centreName ?? '').trim()).length : 0),
    [report],
  )
  const perPage = labelsPerPage(columns)
  const pageCount = labelCount > 0 ? Math.ceil(labelCount / perPage) : 0
  const hasRows = labelCount > 0

  return (
    <PageFrame
      title="Centre Labels"
      description="Postal address labels for centres that submitted forms — print, Excel, or legacy .txt."
      actions={(
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          <Button variant="contained" onClick={() => void onGenerate()} disabled={isLoading}>
            {isLoading ? 'Loading…' : 'Generate'}
          </Button>
          <Button
            variant="outlined"
            disabled={!hasRows}
            onClick={() => {
              document.title = 'MRS Exam'
              window.print()
            }}
          >
            Print labels
          </Button>
          <Button
            variant="outlined"
            disabled={!hasRows}
            onClick={() => report && centreLabelsApi.downloadExcelCsv(report)}
          >
            Download Excel
          </Button>
          <Button
            variant="text"
            disabled={!hasRows}
            onClick={() => report && centreLabelsApi.downloadFromReport(report)}
          >
            Download .txt
          </Button>
        </Stack>
      )}
    >
      <Stack spacing={2}>
        <Card className="no-print">
          <CardContent>
            <Stack spacing={1.5}>
              <Typography variant="body2" color="text.secondary">
                Session {defaultSessionNo ?? report?.header.sessionNo ?? '—'}
                {report?.header.month ? ` · ${report.header.month}` : ''}
                {report?.header.year ? `-${report.header.year}` : ''}
              </Typography>

              <FormControl>
                <FormLabel id="label-columns-label">Print columns</FormLabel>
                <RadioGroup
                  row
                  aria-labelledby="label-columns-label"
                  name="label-columns"
                  value={String(columns)}
                  onChange={(_, value) => setColumns(Number(value) === 3 ? 3 : 2)}
                >
                  <FormControlLabel value="2" control={<Radio size="small" />} label="2 columns" />
                  <FormControlLabel value="3" control={<Radio size="small" />} label="3 columns" />
                </RadioGroup>
              </FormControl>

              <Typography variant="body2" color="text.secondary" component="div">
                Label format (print / Excel LabelBlock):
                <BoxAsPre />
              </Typography>
              {error ? <Alert severity="error">{error}</Alert> : null}
            </Stack>
          </CardContent>
        </Card>

        {report ? (
          labelCount === 0 ? (
            <Alert severity="info" className="no-print">No form centres found for this session.</Alert>
          ) : (
            <>
              <Alert severity="info" className="no-print">
                {labelCount} labels · {columns} columns × {4} rows per page ({perPage}/page)
                {' · '}
                {pageCount} page(s) when printed
                {' · '}centres without a master name are skipped
              </Alert>
              <CentreLabelsPrint printId={PRINT_ID} report={report} columns={columns} />
            </>
          )
        ) : (
          <Alert severity="info" className="no-print">
            Choose 2 or 3 columns, click Generate, then Print labels or Download Excel for post.
          </Alert>
        )}
      </Stack>
    </PageFrame>
  )
}

const BoxAsPre = () => (
  <Typography
    component="pre"
    sx={{
      m: 0,
      mt: 0.75,
      p: 1.25,
      borderRadius: 1,
      bgcolor: 'action.hover',
      fontFamily: '"Noto Sans Devanagari", "IBM Plex Sans", sans-serif',
      fontSize: '0.85rem',
      lineHeight: 1.45,
      whiteSpace: 'pre-wrap',
    }}
  >
    {`बुक पोस्ट / मुद्रित साहित्य          <Month-Year>
अन् रजिस्टर्ड पार्सल                   <CentreNo>

        श्री मुख्याध्यापक / परीक्षा संचालक
        <Centre Name>
        <Add1>
        जिल्हा - <District> - <Pin>

प्रेषक -
महाराष्ट्र राष्ट्रभाषा सभा,
राष्ट्रभाषा भवन, नारायण पेठ,
पुणे - ४११ ०३०.`}
  </Typography>
)
