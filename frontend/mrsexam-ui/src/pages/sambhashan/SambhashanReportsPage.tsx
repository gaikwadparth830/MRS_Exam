import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  FormControl,
  FormControlLabel,
  FormLabel,
  InputLabel,
  Radio,
  RadioGroup,
  MenuItem,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'

import {
  sambhashanApi,
  type AttendanceReport,
  type CentreWiseStudentsReport,
  type CertificateReport,
  type NameListReport,
  type RegisterReport,
  type ResultSheetReport,
} from '../../api/sambhashan/client'
import { CentersService, DistrictsService, RegionsService, type Center, type District, type Region } from '../../api/generatedClient'
import { CentreSearchField } from '../../components/CentreSearchField'
import { CentreWiseStudentsPrint } from '../../components/reports/CentreWiseStudentsPrint'
import { NameListPrint } from '../../components/reports/NameListPrint'
import {
  formatResultSheetSessionText,
  ResultSheetFilters,
  type ResultSheetCentreScope,
  type ResultSheetRegionScope,
} from '../../components/reports/ResultSheetFilters'
import { ResultSheetPrint } from '../../components/reports/ResultSheetPrint'
import { PageFrame } from '../../layout/PageFrame'
import { splitNameListByCentre } from '../../utils/splitNameListByCentre'
import { splitResultSheetByCentre } from '../../utils/splitResultSheetByCentre'
import { marathiNameFieldSx } from '../../utils/marathiTransliterate'
import type { NavItemId } from '../../layout/navConfig'

type ReportKind =
  | 'report-attendance'
  | 'report-name-list'
  | 'report-result-sheet'
  | 'report-certificate'
  | 'report-register'
  | 'report-centre-wise-students'

type Props = {
  reportId: ReportKind
  defaultSessionNo?: number
}

const titles: Record<ReportKind, { title: string; description: string }> = {
  'report-attendance': {
    title: 'Attendance Sheet',
    description: 'Exam-centre roll pairs for the default session.',
  },
  'report-name-list': {
    title: 'Name List',
    description: 'Roll number, name, and centre details for the default session.',
  },
  'report-result-sheet': {
    title: 'Result Sheet',
    description: 'Pass/fail sheet with or without candidate names.',
  },
  'report-certificate': {
    title: 'Certificate',
    description: 'Pass candidates for certificate print by region and roll range.',
  },
  'report-register': {
    title: 'Register',
    description: 'Rebuilds dummy centre codes and prints region/centre counts.',
  },
  'report-centre-wise-students': {
    title: 'Centre-wise Students Appearing',
    description: 'Contiguous roll from–to ranges per exam centre (optional region filter).',
  },
}

const toList = <T,>(payload: unknown): T[] => (Array.isArray(payload) ? payload as T[] : [])

export const SambhashanReportsPage = ({ reportId, defaultSessionNo }: Props) => {
  const meta = titles[reportId]
  const [centres, setCentres] = useState<Center[]>([])
  const [districts, setDistricts] = useState<District[]>([])
  const [regions, setRegions] = useState<Region[]>([])
  const [centreNo, setCentreNo] = useState('')
  const [regionNo, setRegionNo] = useState<number | ''>('')
  const [regionScope, setRegionScope] = useState<ResultSheetRegionScope>('selected')
  const [centreScope, setCentreScope] = useState<ResultSheetCentreScope>('all')
  const [resultDate, setResultDate] = useState('')
  const [sessionMonth, setSessionMonth] = useState<string | null>(null)
  const [sessionYear, setSessionYear] = useState<string | null>(null)
  const [mode, setMode] = useState<'named' | 'noname'>('named')
  const [fromRoll, setFromRoll] = useState('')
  const [toRoll, setToRoll] = useState('')
  const [nameListScope, setNameListScope] = useState<'all' | 'centre'>('all')
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const [attendance, setAttendance] = useState<AttendanceReport | null>(null)
  const [nameList, setNameList] = useState<NameListReport | null>(null)
  const [resultSheet, setResultSheet] = useState<ResultSheetReport | null>(null)
  const [certificates, setCertificates] = useState<CertificateReport | null>(null)
  const [register, setRegister] = useState<RegisterReport | null>(null)
  const [centreWiseStudents, setCentreWiseStudents] = useState<CentreWiseStudentsReport | null>(null)

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const [centrePayload, districtPayload, regionPayload, session] = await Promise.all([
          CentersService.getApiCenters(),
          DistrictsService.getApiDistricts(),
          RegionsService.getApiRegions(),
          sambhashanApi.getCurrentSession(),
        ])
        if (!mounted) return
        setCentres(toList<Center>(centrePayload))
        setDistricts(toList<District>(districtPayload))
        setRegions(toList<Region>(regionPayload))
        setSessionMonth(session?.month ?? null)
        const sessionText = session?.sessionNo != null ? String(session.sessionNo) : ''
        setSessionYear(sessionText.length >= 4 ? sessionText.slice(0, 4) : sessionText || null)
        if (session?.resultDate) {
          const parsed = new Date(session.resultDate)
          if (!Number.isNaN(parsed.getTime())) {
            setResultDate(parsed.toISOString().slice(0, 10))
          }
        }
      } catch {
        if (mounted) {
          setCentres([])
          setDistricts([])
          setRegions([])
        }
      }
    }
    void load()
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    setAttendance(null)
    setNameList(null)
    setResultSheet(null)
    setCertificates(null)
    setRegister(null)
    setCentreWiseStudents(null)
    setError(null)
  }, [reportId])

  const header = useMemo(() => {
    return attendance?.header
      ?? nameList?.header
      ?? resultSheet?.header
      ?? certificates?.header
      ?? register?.header
      ?? centreWiseStudents?.header
      ?? null
  }, [attendance, nameList, resultSheet, certificates, register, centreWiseStudents])

  const onGenerate = async () => {
    setError(null)
    setIsLoading(true)
    try {
      if (reportId === 'report-attendance') {
        if (!centreNo.trim()) throw new Error('Select exam centre.')
        setAttendance(await sambhashanApi.getAttendanceReport(centreNo.trim()))
        setNameList(null); setResultSheet(null); setCertificates(null); setRegister(null); setCentreWiseStudents(null)
      } else if (reportId === 'report-name-list') {
        if (nameListScope === 'centre') {
          if (!centreNo.trim()) throw new Error('Select exam centre.')
          setNameList(await sambhashanApi.getNameListReport(centreNo.trim()))
        } else {
          setNameList(await sambhashanApi.getNameListReport(undefined))
        }
        setAttendance(null); setResultSheet(null); setCertificates(null); setRegister(null); setCentreWiseStudents(null)
      } else if (reportId === 'report-result-sheet') {
        if (regionScope === 'selected' && regionNo === '') throw new Error('Select region.')
        if (centreScope === 'selected' && !centreNo.trim()) throw new Error('Select exam centre.')
        setResultSheet(await sambhashanApi.getResultSheetReport({
          mode,
          centreNo: centreScope === 'selected' ? centreNo.trim() || undefined : undefined,
          regionNo: regionScope === 'selected' && regionNo !== '' ? Number(regionNo) : undefined,
        }))
        setAttendance(null); setNameList(null); setCertificates(null); setRegister(null); setCentreWiseStudents(null)
      } else if (reportId === 'report-certificate') {
        if (regionNo === '') throw new Error('Select region.')
        setCertificates(await sambhashanApi.getCertificateReport({
          regionNo: Number(regionNo),
          fromRoll: fromRoll.trim() ? Number(fromRoll) : undefined,
          toRoll: toRoll.trim() ? Number(toRoll) : undefined,
        }))
        setAttendance(null); setNameList(null); setResultSheet(null); setRegister(null); setCentreWiseStudents(null)
      } else if (reportId === 'report-centre-wise-students') {
        setCentreWiseStudents(await sambhashanApi.getCentreWiseStudentsReport(
          regionNo === '' ? undefined : Number(regionNo),
        ))
        setAttendance(null); setNameList(null); setResultSheet(null); setCertificates(null); setRegister(null)
      } else {
        setRegister(await sambhashanApi.getRegisterReport(
          regionNo === '' ? undefined : Number(regionNo),
        ))
        setAttendance(null); setNameList(null); setResultSheet(null); setCertificates(null); setCentreWiseStudents(null)
      }
    } catch (err) {
      setError(sambhashanApi.messageFromError(err, err instanceof Error ? err.message : 'Report failed.'))
    } finally {
      setIsLoading(false)
    }
  }

  const onPrint = () => window.print()

  return (
    <PageFrame
      title={meta.title}
      description={meta.description}
      actions={(
        <Stack direction="row" spacing={1}>
          <Button variant="contained" onClick={() => void onGenerate()} disabled={isLoading}>
            {isLoading
              ? 'Generating…'
              : reportId === 'report-result-sheet'
                ? 'Print Preview'
                : 'Generate'}
          </Button>
          <Button variant="outlined" onClick={onPrint} disabled={!header}>
            Print
          </Button>
        </Stack>
      )}
    >
      <Stack spacing={2}>
        <Card className="no-print">
          <CardContent>
            {reportId === 'report-result-sheet' ? (
              <ResultSheetFilters
                examLabel="संभाषण"
                sessionText={formatResultSheetSessionText(
                  sessionMonth ?? header?.month,
                  sessionYear ?? header?.year,
                  defaultSessionNo ?? header?.sessionNo,
                )}
                regions={regions}
                centres={centres}
                districts={districts}
                regionScope={regionScope}
                regionNo={regionNo}
                onRegionScopeChange={setRegionScope}
                onRegionNoChange={setRegionNo}
                centreScope={centreScope}
                centreNo={centreNo}
                onCentreScopeChange={setCentreScope}
                onCentreNoChange={setCentreNo}
                resultDate={resultDate}
                onResultDateChange={setResultDate}
                mode={mode}
                onModeChange={setMode}
                error={error}
              />
            ) : (
              <Stack spacing={2}>
                <Typography variant="body2" color="text.secondary">
                  Session {defaultSessionNo ?? header?.sessionNo ?? '-'}
                  {header?.month ? ` · ${header.month}` : ''}
                  {header?.year ? ` · ${header.year}` : ''}
                </Typography>

                <Box
                  sx={{
                    display: 'grid',
                    gap: 2,
                    gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
                  }}
                >
                  {reportId === 'report-name-list' ? (
                    <FormControl component="fieldset" sx={{ gridColumn: { xs: '1 / -1', md: 'span 3' } }}>
                      <FormLabel component="legend">Name list scope</FormLabel>
                      <RadioGroup
                        row
                        value={nameListScope}
                        onChange={(e) => {
                          const next = e.target.value as 'all' | 'centre'
                          setNameListScope(next)
                          setNameList(null)
                          if (next === 'all') setCentreNo('')
                        }}
                      >
                        <FormControlLabel value="all" control={<Radio size="small" />} label="All" />
                        <FormControlLabel value="centre" control={<Radio size="small" />} label="Centre-wise" />
                      </RadioGroup>
                    </FormControl>
                  ) : null}

                  {(reportId === 'report-attendance'
                    || (reportId === 'report-name-list' && nameListScope === 'centre')) ? (
                    <Box sx={{ gridColumn: { xs: '1 / -1', md: 'span 2' }, minWidth: 0 }}>
                      <CentreSearchField
                        label="Exam Centre *"
                        centres={centres}
                        value={centreNo}
                        helperText="Search by code, name, or city"
                        onChange={setCentreNo}
                      />
                    </Box>
                  ) : null}

                  {(reportId === 'report-certificate'
                    || reportId === 'report-register'
                    || reportId === 'report-centre-wise-students') ? (
                    <FormControl size="small" fullWidth>
                      <InputLabel id="report-region-label">
                        {reportId === 'report-certificate' ? 'Region *' : 'Region'}
                      </InputLabel>
                      <Select
                        labelId="report-region-label"
                        label={reportId === 'report-certificate' ? 'Region *' : 'Region'}
                        value={regionNo}
                        onChange={(e) => {
                          const next = e.target.value as number | ''
                          setRegionNo(next === '' ? '' : Number(next))
                        }}
                      >
                        {reportId !== 'report-certificate' ? <MenuItem value="">All regions</MenuItem> : null}
                        {regions.map((region) => (
                          <MenuItem key={region.regionNo} value={region.regionNo}>
                            {region.regionNo}{region.regionName ? ` · ${region.regionName}` : ''}
                          </MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  ) : null}

                  {reportId === 'report-certificate' ? (
                    <>
                      <TextField
                        size="small"
                        label="From Roll"
                        type="number"
                        value={fromRoll}
                        onChange={(e) => setFromRoll(e.target.value)}
                      />
                      <TextField
                        size="small"
                        label="To Roll"
                        type="number"
                        value={toRoll}
                        onChange={(e) => setToRoll(e.target.value)}
                      />
                    </>
                  ) : null}
                </Box>

                {error ? <Alert severity="error">{error}</Alert> : null}
              </Stack>
            )}
          </CardContent>
        </Card>

        {centreWiseStudents ? (
          <Card>
            <CardContent sx={{ p: { xs: 1, md: 2 } }}>
              <CentreWiseStudentsPrint
                printId="sambhashan-report-print"
                header={centreWiseStudents.header}
                examLabel="Sambhashan"
                rows={centreWiseStudents.rows.map((row) => ({
                  centreNo: row.centreNo,
                  centreName: row.centreName
                    ?? centres.find((c) => (c.centreNo ?? '').trim() === (row.centreNo ?? '').trim())?.centreName
                    ?? null,
                  rollFrom: row.rollFrom,
                  rollTo: row.rollTo,
                  rollFrom2: row.rollFrom2,
                  rollTo2: row.rollTo2,
                }))}
              />
            </CardContent>
          </Card>
        ) : nameList ? (
          <Card>
            <CardContent sx={{ p: { xs: 1, md: 2 } }}>
              <NameListPrint
                printId="sambhashan-report-print"
                header={nameList.header}
                examTitleMr="राष्ट्रभाषा संभाषण योग्यता परीक्षा"
                sections={splitNameListByCentre(nameList.rows).map((section) => ({
                  centreName: section.centreName
                    ?? centres.find((c) => (c.centreNo ?? '').trim() === (section.centreNo ?? '').trim())?.centreName
                    ?? null,
                  districtName: section.districtName
                    ?? centres.find((c) => (c.centreNo ?? '').trim() === (section.centreNo ?? '').trim())?.districtName
                    ?? null,
                  rows: section.rows.map((row) => ({ rollNo: row.rollNo, name: row.name })),
                }))}
              />
            </CardContent>
          </Card>
        ) : resultSheet ? (
          <Card>
            <CardContent sx={{ p: { xs: 1, md: 2 } }}>
              <ResultSheetPrint
                printId="sambhashan-report-print"
                examTitleMr="राष्ट्रभाषा - संभाषण योग्यता परीक्षा"
                variant="simple"
                maxMarksLabel="१००"
                centres={centres}
                sections={splitResultSheetByCentre(resultSheet, centres).map((section) => {
                  const code = (section.header.centreNo ?? '').trim()
                  const centreName = section.header.centreName
                    ?? centres.find((c) => (c.centreNo ?? '').trim() === code)?.centreName
                    ?? null
                  return {
                    header: {
                      ...section.header,
                      centreName,
                      resultDate: resultDate.trim() || section.header.resultDate,
                    },
                    mode: section.mode,
                    rows: section.rows.map((row) => ({
                      rollNo: row.rollNo,
                      name: row.name,
                      totMarks: row.totMarks,
                      grade: row.grade,
                      specialRank: row.specialRank,
                    })),
                  }
                })}
              />
            </CardContent>
          </Card>
        ) : header ? (
          <Card>
            <CardContent>
              <Box id="sambhashan-report-print" sx={{ overflowX: 'auto' }}>
                <Stack spacing={1.5} sx={{ mb: 2 }}>
                  <Typography variant="h5" fontWeight={700}>{header.title}</Typography>
                  <Typography variant="body2">
                    Session {header.sessionNo}
                    {header.month ? ` · Month: ${header.month}` : ''}
                    {header.year ? ` · Year: ${header.year}` : ''}
                  </Typography>
                  {header.centreNo ? (
                    <Typography variant="body2">
                      Centre: {header.centreNo}{header.centreName ? ` · ${header.centreName}` : ''}
                    </Typography>
                  ) : null}
                  {header.regionName ? (
                    <Typography variant="body2" sx={marathiNameFieldSx['& .MuiInputBase-input']}>
                      Region: {header.regionName}
                    </Typography>
                  ) : null}
                  {header.resultDate ? (
                    <Typography variant="body2">
                      Result date: {new Date(header.resultDate).toLocaleDateString()}
                    </Typography>
                  ) : null}
                  <Typography variant="body2">Rows: {header.rowCount ?? '-'}</Typography>
                </Stack>

                {attendance ? (
                  <>
                    <Typography variant="body2" sx={{ mb: 1 }}>
                      Max roll: {attendance.maxRollNo ?? '-'}
                    </Typography>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Roll 1</TableCell>
                          <TableCell>Roll 2</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {attendance.pairs.map((pair, index) => (
                          <TableRow key={`${pair.rollNo1}-${index}`}>
                            <TableCell>{pair.rollNo1 ?? '-'}</TableCell>
                            <TableCell>{pair.rollNo2 ?? '-'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </>
                ) : null}

                {certificates ? (
                  <Table size="small">
                    <TableHead>
                      <TableRow>
                        <TableCell>Roll No</TableCell>
                        <TableCell>Name</TableCell>
                        <TableCell>Gender</TableCell>
                        <TableCell>Grade</TableCell>
                        <TableCell>Result</TableCell>
                        <TableCell>Rank</TableCell>
                        <TableCell>Exam Centre</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {certificates.rows.map((row, index) => (
                        <TableRow key={`${row.rollNo}-${index}`}>
                          <TableCell>{row.rollNo ?? '-'}</TableCell>
                          <TableCell sx={marathiNameFieldSx['& .MuiInputBase-input']}>{row.name ?? '-'}</TableCell>
                          <TableCell>{row.gender ?? '-'}</TableCell>
                          <TableCell>{row.grade ?? '-'}</TableCell>
                          <TableCell>{row.result ?? '-'}</TableCell>
                          <TableCell>{row.specialRank ?? '-'}</TableCell>
                          <TableCell>{row.examCentre ?? '-'}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : null}

                {register ? (
                  <>
                    <Stack direction="row" spacing={2} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
                      <Typography variant="body2">Total: {register.totalCandidates}</Typography>
                      <Typography variant="body2">Pass: {register.passCount}</Typography>
                      <Typography variant="body2">Fail: {register.failCount}</Typography>
                      <Typography variant="body2">Absent: {register.absentCount}</Typography>
                      <Typography variant="body2">
                        Stopped: {register.stoppedCount === 0 ? '-' : register.stoppedCount}
                      </Typography>
                      <Typography variant="body2">Pass %: {register.passPercent}</Typography>
                    </Stack>
                    <Table size="small">
                      <TableHead>
                        <TableRow>
                          <TableCell>Dummy Centre</TableCell>
                          <TableCell>Exam Centre</TableCell>
                          <TableCell>Centre Name</TableCell>
                          <TableCell>Region</TableCell>
                          <TableCell>Count</TableCell>
                          <TableCell>Pass</TableCell>
                          <TableCell>Fail</TableCell>
                          <TableCell>Absent</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {register.rows.map((row, index) => (
                          <TableRow key={`${row.dummyCentreCode}-${row.examCentre}-${index}`}>
                            <TableCell>{row.dummyCentreCode ?? '-'}</TableCell>
                            <TableCell>{row.examCentre ?? '-'}</TableCell>
                            <TableCell sx={marathiNameFieldSx['& .MuiInputBase-input']}>{row.centreName ?? '-'}</TableCell>
                            <TableCell sx={marathiNameFieldSx['& .MuiInputBase-input']}>
                              {row.regionNo ?? '-'}{row.regionName ? ` · ${row.regionName}` : ''}
                            </TableCell>
                            <TableCell>{row.candidateCount}</TableCell>
                            <TableCell>{row.passCount}</TableCell>
                            <TableCell>{row.failCount}</TableCell>
                            <TableCell>{row.absentCount}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </>
                ) : null}
              </Box>
            </CardContent>
          </Card>
        ) : (
          <Alert severity="info" className="no-print">
            Choose filters and click Generate.
          </Alert>
        )}
      </Stack>

      <style>{`
        @media print {
          body * { visibility: hidden !important; }
          #sambhashan-report-print, #sambhashan-report-print * { visibility: visible !important; }
          #sambhashan-report-print {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            padding: 16px;
          }
          .no-print { display: none !important; }
        }
      `}</style>
    </PageFrame>
  )
}

export const isReportNavId = (id: NavItemId): id is ReportKind =>
  id === 'report-attendance'
  || id === 'report-name-list'
  || id === 'report-result-sheet'
  || id === 'report-certificate'
  || id === 'report-register'
  || id === 'report-centre-wise-students'
