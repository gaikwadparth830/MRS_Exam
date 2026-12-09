import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Divider,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'

import {
  panditApi,
  type Candidate,
  type CandidateWriteRequest,
  type CentreResolve,
} from '../../api/pandit/client'
import { CentersService, type Center } from '../../api/generatedClient'
import { CentreSearchField } from '../../components/CentreSearchField'
import { CURRENT_USER_ID_KEY } from '../../auth/permissions'
import { useCentreScope } from '../../auth/useCentreScope'
import { FormEntryFieldRow } from '../../components/FormEntryFieldRow'
import { FormEntryReadonlyMeta } from '../../components/FormEntryReadonlyMeta'
import { MarathiNameField, MarathiPhoneticToggle } from '../../components/MarathiNameField'
import { CandidateSearchDialog } from '../../components/CandidateSearchDialog'
import { FormEntryFeedback } from '../../components/FormEntryFeedback'
import { FormEntryShortcutsHint } from '../../components/FormEntryShortcutsHint'
import { focusFormEntryName, useFormEntryShortcuts } from '../../hooks/useFormEntryShortcuts'
import { PageFrame } from '../../layout/PageFrame'
import {
  containsDevanagari,
  toAsciiDigits,
} from '../../utils/marathiTransliterate'

type Props = {
  defaultSessionNo?: number
  isLocked?: boolean
}

const PHONETIC_ASSIST_KEY = 'PanditPhoneticNameAssist'

const emptyForm = (sessionNo?: number): Candidate => ({
  rollNo: 0,
  sessionNo: sessionNo ?? null,
  name: '',
  formCentre: '',
  examCentre: '',
  undFlag: 'N',
  undClass: '',
  khandAppearing: 'I',
  flgPortion: 'N',
  concessionFlag: 'N',
  add1: '',
  add2: '',
  add3: '',
})

const toCenterList = (payload: unknown): Center[] => {
  if (Array.isArray(payload)) return payload as Center[]
  if (payload && typeof payload === 'object') {
    const data = (payload as Record<string, unknown>).data
    if (Array.isArray(data)) return data as Center[]
  }
  return []
}

const pick = <T,>(row: Record<string, unknown>, camel: string, pascal: string): T | undefined =>
  (row[camel] as T | undefined) ?? (row[pascal] as T | undefined)

const normalizeCandidate = (row: Candidate): Candidate => {
  const raw = row as unknown as Record<string, unknown>
  const rollRaw = pick<number>(raw, 'rollNo', 'RollNo')
  const rollNo = typeof rollRaw === 'number' ? rollRaw : Number(rollRaw)
  return {
    ...row,
    rollNo: Number.isFinite(rollNo) ? rollNo : 0,
    name: pick<string | null>(raw, 'name', 'Name') ?? '',
    sessionNo: pick<number | null>(raw, 'sessionNo', 'SessionNo') ?? null,
    formCentre: pick<string | null>(raw, 'formCentre', 'FormCentre') ?? '',
    examCentre: pick<string | null>(raw, 'examCentre', 'ExamCentre') ?? '',
    undFlag: pick<string | null>(raw, 'undFlag', 'UndFlag') ?? 'N',
    undClass: pick<string | null>(raw, 'undClass', 'UndClass') ?? '',
    khandAppearing: pick<string | null>(raw, 'khandAppearing', 'KhandAppearing') ?? 'I',
    flgPortion: pick<string | null>(raw, 'flgPortion', 'FlgPortion') ?? 'N',
    concessionFlag: pick<string | null>(raw, 'concessionFlag', 'ConcessionFlag') ?? 'N',
    add1: pick<string | null>(raw, 'add1', 'Add1') ?? '',
    add2: pick<string | null>(raw, 'add2', 'Add2') ?? '',
    add3: pick<string | null>(raw, 'add3', 'Add3') ?? '',
    rollNo1: pick<number | null>(raw, 'rollNo1', 'RollNo1') ?? null,
    sessionNo1: pick<number | null>(raw, 'sessionNo1', 'SessionNo1') ?? null,
    marks1: pick<string | null>(raw, 'marks1', 'Marks1') ?? null,
    rollNo2: pick<number | null>(raw, 'rollNo2', 'RollNo2') ?? null,
    sessionNo2: pick<number | null>(raw, 'sessionNo2', 'SessionNo2') ?? null,
    marks2: pick<string | null>(raw, 'marks2', 'Marks2') ?? null,
    rollNo3: pick<number | null>(raw, 'rollNo3', 'RollNo3') ?? null,
    sessionNo3: pick<number | null>(raw, 'sessionNo3', 'SessionNo3') ?? null,
    marks3: pick<string | null>(raw, 'marks3', 'Marks3') ?? null,
    rollNo4: pick<number | null>(raw, 'rollNo4', 'RollNo4') ?? null,
    sessionNo4: pick<number | null>(raw, 'sessionNo4', 'SessionNo4') ?? null,
    marks4: pick<string | null>(raw, 'marks4', 'Marks4') ?? null,
    rollNo5: pick<number | null>(raw, 'rollNo5', 'RollNo5') ?? null,
    sessionNo5: pick<number | null>(raw, 'sessionNo5', 'SessionNo5') ?? null,
    marks5: pick<string | null>(raw, 'marks5', 'Marks5') ?? null,
    rollNo6: pick<number | null>(raw, 'rollNo6', 'RollNo6') ?? null,
    sessionNo6: pick<number | null>(raw, 'sessionNo6', 'SessionNo6') ?? null,
    marks6: pick<string | null>(raw, 'marks6', 'Marks6') ?? null,
    rollNo7: pick<number | null>(raw, 'rollNo7', 'RollNo7') ?? null,
    sessionNo7: pick<number | null>(raw, 'sessionNo7', 'SessionNo7') ?? null,
    marks7: pick<string | null>(raw, 'marks7', 'Marks7') ?? null,
    rollNo8: pick<number | null>(raw, 'rollNo8', 'RollNo8') ?? null,
    sessionNo8: pick<number | null>(raw, 'sessionNo8', 'SessionNo8') ?? null,
    marks8: pick<string | null>(raw, 'marks8', 'Marks8') ?? null,
    oralRollNo: pick<number | null>(raw, 'oralRollNo', 'OralRollNo') ?? null,
    oralSessionNo: pick<number | null>(raw, 'oralSessionNo', 'OralSessionNo') ?? null,
    oralMarks: pick<string | null>(raw, 'oralMarks', 'OralMarks') ?? null,
  }
}

const resolveCentreCode = async (code: string): Promise<CentreResolve> => {
  try {
    return await panditApi.resolveCentre(code)
  } catch (first) {
    const ascii = toAsciiDigits(code)
    if (ascii !== code) return await panditApi.resolveCentre(ascii)
    throw first
  }
}

const numOrUndef = (v: number | null | undefined): number | undefined =>
  v == null || Number(v) <= 0 ? undefined : Number(v)

type PaperRowDef = {
  key: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 'oral'
  label: string
  roll?: number | null
  session?: number | null
  marks?: string | null
}

type PaperMarksTableProps = {
  rows: PaperRowDef[]
  readOnly: boolean
  onChange: (paper: PaperRowDef['key'], field: 'roll' | 'session' | 'marks', value: string) => void
}

const sectionCardSx = {
  border: '1px solid',
  borderColor: 'divider',
  borderRadius: 2,
  p: { xs: 1.25, md: 1.5 },
  bgcolor: 'background.paper',
} as const

const SectionTitle = ({ children, hint }: { children: string; hint?: string }) => (
  <Stack direction="row" spacing={1} alignItems="baseline" sx={{ mb: 1.25 }}>
    <Typography variant="subtitle2" sx={{ fontWeight: 700, letterSpacing: 0.2 }}>
      {children}
    </Typography>
    {hint ? (
      <Typography variant="caption" color="text.secondary">
        {hint}
      </Typography>
    ) : null}
  </Stack>
)

const PaperMarksTable = ({ rows, readOnly, onChange }: PaperMarksTableProps) => (
  <Box sx={{ overflowX: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}>
    <Table size="small" sx={{ minWidth: 420 }}>
      <TableHead>
        <TableRow sx={{ bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(11,79,108,0.06)') }}>
          <TableCell sx={{ fontWeight: 700, width: 110 }}>Paper</TableCell>
          <TableCell sx={{ fontWeight: 700 }}>Prior Roll</TableCell>
          <TableCell sx={{ fontWeight: 700 }}>Session</TableCell>
          <TableCell sx={{ fontWeight: 700 }}>Marks</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={String(row.key)} hover>
            <TableCell sx={{ fontWeight: 600 }}>{row.label}</TableCell>
            <TableCell>
              <TextField
                size="small"
                value={row.roll ?? ''}
                disabled={readOnly}
                fullWidth
                onChange={(e) => onChange(row.key, 'roll', e.target.value)}
              />
            </TableCell>
            <TableCell>
              <TextField
                size="small"
                value={row.session ?? ''}
                disabled={readOnly}
                fullWidth
                onChange={(e) => onChange(row.key, 'session', e.target.value)}
              />
            </TableCell>
            <TableCell>
              <TextField
                size="small"
                value={row.marks ?? ''}
                disabled={readOnly}
                fullWidth
                onChange={(e) => onChange(row.key, 'marks', e.target.value)}
              />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </Box>
)

export const PanditFormEntryPage = ({ defaultSessionNo, isLocked = false }: Props) => {
  const [rows, setRows] = useState<Candidate[]>([])
  const [index, setIndex] = useState(0)
  const [form, setForm] = useState<Candidate>(() => emptyForm(defaultSessionNo))
  const [originalRoll, setOriginalRoll] = useState<number | null>(null)
  const [mode, setMode] = useState<'view' | 'new' | 'edit'>('view')
  const [centres, setCentres] = useState<Center[]>([])
  const [, setFormCentreInfo] = useState<CentreResolve | null>(null)
  const [, setExamCentreInfo] = useState<CentreResolve | null>(null)
  const [centreCount, setCentreCount] = useState(0)
  const [, setSearchName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [nameSearchOpen, setNameSearchOpen] = useState(false)
  const [phoneticAssist, setPhoneticAssist] = useState(
    () => localStorage.getItem(PHONETIC_ASSIST_KEY) !== 'N',
  )
  const { centreLimited, defaultCentre, filterOptions } = useCentreScope()
  const currentUserId = localStorage.getItem(CURRENT_USER_ID_KEY)?.trim() ?? ''
  const activeSessionNo = defaultSessionNo
  const readOnly = isLocked || mode === 'view'
  const formFieldsRef = useRef<HTMLDivElement | null>(null)

  const loadRows = async (options?: { preserveNew?: boolean }) => {
    setIsLoading(true)
    setError(null)
    try {
      const list = (await panditApi.listCandidates()).map(normalizeCandidate)
      setRows(list)
      if (options?.preserveNew) return
      if (list.length > 0) {
        setIndex(0)
        setForm(list[0])
        setOriginalRoll(list[0].rollNo)
        setMode('view')
      } else {
        setForm(emptyForm(activeSessionNo))
        setOriginalRoll(null)
      }
    } catch (err) {
      setError(panditApi.messageFromError(err, 'Unable to load Pandit candidates.'))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void CentersService.getApiCenters()
      .then((payload) => setCentres(toCenterList(payload)))
      .catch(() => setCentres([]))
    void loadRows()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const centre = form.formCentre?.trim()
    if (!centre) {
      setCentreCount(0)
      return
    }
    void panditApi.countForCentre(centre).then((c) => setCentreCount(c)).catch(() => setCentreCount(0))
  }, [form.formCentre])

  const centreOptions = useMemo(
    () => filterOptions(centres.slice().sort((a, b) => (a.centreNo ?? '').localeCompare(b.centreNo ?? ''))),
    [centres, filterOptions],
  )
  const centreFieldLocked = centreLimited && centreOptions.length <= 1

  const onPhoneticAssistChange = (enabled: boolean) => {
    setPhoneticAssist(enabled)
    localStorage.setItem(PHONETIC_ASSIST_KEY, enabled ? 'Y' : 'N')
  }

  const centreDisplayFromList = (code: string): CentreResolve | null => {
    const match = centres.find((c) => c.centreNo === code)
    if (!match) return null
    return {
      centreNo: match.centreNo ?? code,
      centreName: match.centreName,
      city: match.city,
      display: match.centreName ?? code,
      districtName: match.districtName,
      isClosed: match.closeFlag?.trim().toUpperCase() === 'Y',
    }
  }

  const onFormCentreChange = async (value: string) => {
    const code = value.trim()
    const local = code ? centreDisplayFromList(code) : null
    setFormCentreInfo(local)
    setForm((current) => ({
      ...current,
      formCentre: value,
      examCentre: mode === 'new' || mode === 'edit' ? value : current.examCentre,
    }))
    if (mode === 'new' || mode === 'edit') setExamCentreInfo(local)
    if (!code) return
    try {
      const resolved = await resolveCentreCode(code)
      setFormCentreInfo(resolved)
      setForm((current) => ({
        ...current,
        formCentre: resolved.centreNo,
        examCentre: mode === 'new' || mode === 'edit' ? resolved.centreNo : current.examCentre,
      }))
      if (mode === 'new' || mode === 'edit') setExamCentreInfo(resolved)
    } catch (err) {
      if (!local) {
        setFormCentreInfo(null)
        setError(panditApi.messageFromError(err, 'Invalid form centre.'))
      }
    }
  }

  const onExamCentreChange = async (value: string) => {
    const code = value.trim()
    const local = code ? centreDisplayFromList(code) : null
    setExamCentreInfo(local)
    setForm((current) => ({ ...current, examCentre: value }))
    if (!code) return
    try {
      const resolved = await resolveCentreCode(code)
      setExamCentreInfo(resolved)
      setForm((current) => ({ ...current, examCentre: resolved.centreNo }))
    } catch (err) {
      if (!local) {
        setExamCentreInfo(null)
        setError(panditApi.messageFromError(err, 'Invalid exam centre.'))
      }
    }
  }

  const showRow = (nextIndex: number) => {
    if (rows.length === 0) return
    const safe = Math.max(0, Math.min(rows.length - 1, nextIndex))
    setIndex(safe)
    setForm(rows[safe])
    setOriginalRoll(rows[safe].rollNo)
    setMode('view')
    setError(null)
    setSuccess(null)
  }

  const onNew = () => {
    if (isLocked) return
    setMode('new')
    setOriginalRoll(null)
    const preferred = centreLimited ? defaultCentre : ''
    setForm({
      ...emptyForm(activeSessionNo),
      formCentre: preferred,
      examCentre: preferred,
    })
    setError(null)
    setSuccess(null)
    focusFormEntryName(formFieldsRef.current)
  }

  const onEdit = () => {
    if (isLocked || !form.rollNo) return
    setMode('edit')
    setOriginalRoll(form.rollNo)
    setError(null)
    setSuccess(null)
  }

  const onUndo = () => {
    if (rows[index]) {
      setForm(rows[index])
      setOriginalRoll(rows[index].rollNo)
    } else {
      setForm(emptyForm(activeSessionNo))
      setOriginalRoll(null)
    }
    setMode('view')
    setError(null)
    setSuccess(null)
  }

  const setSlot = (
    paper: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 'oral',
    field: 'roll' | 'session' | 'marks',
    value: string,
  ) => {
    setForm((current) => {
      const next = { ...current }
      if (paper === 'oral') {
        if (field === 'roll') next.oralRollNo = value === '' ? null : Number(value)
        if (field === 'session') next.oralSessionNo = value === '' ? null : Number(value)
        if (field === 'marks') next.oralMarks = value
        return next
      }
      const rollKey = `rollNo${paper}` as keyof Candidate
      const sessKey = `sessionNo${paper}` as keyof Candidate
      const marksKey = `marks${paper}` as keyof Candidate
      if (field === 'roll') (next as Record<string, unknown>)[rollKey] = value === '' ? null : Number(value)
      if (field === 'session') (next as Record<string, unknown>)[sessKey] = value === '' ? null : Number(value)
      if (field === 'marks') (next as Record<string, unknown>)[marksKey] = value
      return next
    })
  }

  const buildPayload = (): CandidateWriteRequest => ({
    rollNo: Number(form.rollNo),
    name: form.name?.trim() ?? '',
    formCentre: form.formCentre?.trim() ?? '',
    examCentre: form.examCentre?.trim() ?? '',
    undFlag: (form.undFlag ?? 'N').trim().toUpperCase(),
    undClass: form.undClass?.trim() || undefined,
    khandAppearing: (form.khandAppearing ?? 'I').trim().toUpperCase(),
    flgPortion: (form.flgPortion ?? 'N').trim().toUpperCase(),
    add1: form.add1?.trim() || undefined,
    add2: form.add2?.trim() || undefined,
    add3: form.add3?.trim() || undefined,
    rollNo1: numOrUndef(form.rollNo1),
    sessionNo1: numOrUndef(form.sessionNo1),
    marks1: form.marks1 || undefined,
    rollNo2: numOrUndef(form.rollNo2),
    sessionNo2: numOrUndef(form.sessionNo2),
    marks2: form.marks2 || undefined,
    rollNo3: numOrUndef(form.rollNo3),
    sessionNo3: numOrUndef(form.sessionNo3),
    marks3: form.marks3 || undefined,
    rollNo4: numOrUndef(form.rollNo4),
    sessionNo4: numOrUndef(form.sessionNo4),
    marks4: form.marks4 || undefined,
    rollNo5: numOrUndef(form.rollNo5),
    sessionNo5: numOrUndef(form.sessionNo5),
    marks5: form.marks5 || undefined,
    rollNo6: numOrUndef(form.rollNo6),
    sessionNo6: numOrUndef(form.sessionNo6),
    marks6: form.marks6 || undefined,
    rollNo7: numOrUndef(form.rollNo7),
    sessionNo7: numOrUndef(form.sessionNo7),
    marks7: form.marks7 || undefined,
    rollNo8: numOrUndef(form.rollNo8),
    sessionNo8: numOrUndef(form.sessionNo8),
    marks8: form.marks8 || undefined,
    oralRollNo: numOrUndef(form.oralRollNo),
    oralSessionNo: numOrUndef(form.oralSessionNo),
    oralMarks: form.oralMarks || undefined,
    userId: currentUserId || undefined,
  })

  const onSave = async () => {
    setError(null)
    setSuccess(null)
    const payload = buildPayload()
    if (!payload.name || !payload.formCentre || !payload.examCentre || !payload.rollNo) {
      setError('Roll No, Name, Form Centre, Exam Centre, UndFlag, and Khand are required.')
      return
    }
    if (!containsDevanagari(payload.name)) {
      setError('Name should be in Marathi (Devanagari).')
      return
    }
    const stayInNew = mode === 'new'
    try {
      let savedMsg = ''
      if (mode === 'new') {
        const created = normalizeCandidate(await panditApi.createCandidate(payload))
        savedMsg = `Saved successfully · Roll ${created.rollNo} · Concession ${created.concessionFlag ?? 'N'}. Form ready for next entry.`
      } else if (mode === 'edit' && originalRoll != null) {
        const updated = normalizeCandidate(await panditApi.updateCandidate(originalRoll, payload))
        savedMsg = `Saved successfully · Roll ${updated.rollNo} updated · Concession ${updated.concessionFlag ?? 'N'}.`
      }
      if (stayInNew) {
        await loadRows({ preserveNew: true })
        onNew()
        setSuccess(savedMsg)
        requestAnimationFrame(() => focusFormEntryName(formFieldsRef.current))
      } else {
        await loadRows()
        setSuccess(savedMsg)
      }
    } catch (err) {
      setError(panditApi.messageFromError(err, 'Unable to save candidate.'))
    }
  }

  const onCheckConcession = async () => {
    if (!form.rollNo) return
    try {
      const result = await panditApi.checkConcession(form.rollNo)
      setForm((current) => ({ ...current, concessionFlag: result.concessionFlag }))
      setSuccess(result.message)
    } catch (err) {
      setError(panditApi.messageFromError(err, 'Concession check failed.'))
    }
  }

  const onDelete = async () => {
    if (isLocked || !form.rollNo) return
    if (!window.confirm(`Delete roll ${form.rollNo}?`)) return
    try {
      await panditApi.deleteCandidate(form.rollNo)
      setSuccess('Candidate deleted.')
      await loadRows()
    } catch (err) {
      setError(panditApi.messageFromError(err, 'Unable to delete candidate.'))
    }
  }

  const { onKeyDownCapture } = useFormEntryShortcuts({
    canNew: !isLocked,
    canSave: !isLocked && mode !== 'view',
    canEdit: !isLocked && Boolean(form.rollNo),
    canUndo: mode !== 'view',
    canDelete: !isLocked && Boolean(form.rollNo),
    canNavigate: rows.length > 0,
    onNew,
    onSave: () => { void onSave() },
    onEdit,
    onUndo,
    onDelete: () => { void onDelete() },
    onFirst: () => showRow(0),
    onPrev: () => showRow(index - 1),
    onNext: () => showRow(index + 1),
    onLast: () => showRow(rows.length - 1),
    onSearch: () => setNameSearchOpen(true),
    containerRef: formFieldsRef,
  })

  const portion = (form.flgPortion ?? 'N').toUpperCase()
  const khand = (form.khandAppearing ?? 'I').toUpperCase()
  const modeHint = mode === 'new' ? 'New entry' : mode === 'edit' ? 'Editing' : 'Viewing'
  const modeColor = mode === 'new' ? 'success' : mode === 'edit' ? 'warning' : 'default'

  const paperRows = useMemo((): PaperRowDef[] => {
    if ((portion === 'N' && khand === 'I') || (portion === 'O' && khand === 'I')) {
      const rows: PaperRowDef[] = [
        { key: 1, label: 'Paper 1', roll: form.rollNo1, session: form.sessionNo1, marks: form.marks1 },
        { key: 2, label: 'Paper 2', roll: form.rollNo2, session: form.sessionNo2, marks: form.marks2 },
        { key: 3, label: 'Paper 3', roll: form.rollNo3, session: form.sessionNo3, marks: form.marks3 },
      ]
      if (portion === 'N') {
        rows.push({ key: 4, label: 'Paper 4', roll: form.rollNo4, session: form.sessionNo4, marks: form.marks4 })
      }
      return rows
    }
    if (portion === 'N' && khand === 'II') {
      return [
        { key: 5, label: 'Paper 5', roll: form.rollNo5, session: form.sessionNo5, marks: form.marks5 },
        { key: 6, label: 'Paper 6', roll: form.rollNo6, session: form.sessionNo6, marks: form.marks6 },
        { key: 7, label: 'Paper 7', roll: form.rollNo7, session: form.sessionNo7, marks: form.marks7 },
        { key: 8, label: 'Paper 8', roll: form.rollNo8, session: form.sessionNo8, marks: form.marks8 },
        { key: 'oral', label: 'Oral', roll: form.oralRollNo, session: form.oralSessionNo, marks: form.oralMarks },
      ]
    }
    if (portion === 'O' && khand === 'II') {
      return [
        { key: 4, label: 'Paper 4', roll: form.rollNo4, session: form.sessionNo4, marks: form.marks4 },
        { key: 5, label: 'Paper 5', roll: form.rollNo5, session: form.sessionNo5, marks: form.marks5 },
        { key: 6, label: 'Paper 6', roll: form.rollNo6, session: form.sessionNo6, marks: form.marks6 },
        { key: 'oral', label: 'Oral', roll: form.oralRollNo, session: form.oralSessionNo, marks: form.oralMarks },
      ]
    }
    return []
  }, [form, khand, portion])

  return (
    <PageFrame
      dense
      title="Examination Form Entry · पंडित"
      actions={(
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
          <Chip
            size="small"
            color="default"
            variant="outlined"
            label={`Centre forms: ${form.formCentre?.trim() ? centreCount : '—'}`}
          />
          <Chip size="small" label={modeHint} color={modeColor} variant={mode === 'view' ? 'outlined' : 'filled'} />
          {centreLimited ? <Chip size="small" label="Centre-limited" color="info" /> : null}
          {isLocked ? <Chip size="small" label="Result lock ON" color="warning" /> : null}
          <MarathiPhoneticToggle
            enabled={phoneticAssist}
            onChange={onPhoneticAssistChange}
          />
        </Stack>
      )}
    >
      <Card
        tabIndex={-1}
        onKeyDownCapture={onKeyDownCapture}
        sx={{
          width: '100%',
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: (t) => (t.palette.mode === 'dark' ? 'background.default' : 'rgba(248,250,252,1)'),
        }}
      >
        <CardContent sx={{ p: { xs: 1.25, md: 1.75 }, '&:last-child': { pb: { xs: 1.25, md: 1.75 } } }}>
          <Stack spacing={1.5}>
            <FormEntryFeedback
              error={error}
              success={success}
              onCloseError={() => setError(null)}
              onCloseSuccess={() => setSuccess(null)}
            />

            {/* Sticky operator toolbar */}
            <Box
              className="no-print"
              sx={{
                position: 'sticky',
                top: 0,
                zIndex: 2,
                display: 'flex',
                flexWrap: 'wrap',
                gap: 0.75,
                alignItems: 'center',
                p: 1,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
                boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
              }}
            >
              <Button size="small" variant="contained" disabled={isLocked} onClick={onNew}>New</Button>
              <Button size="small" variant="outlined" disabled={isLocked || !form.rollNo} onClick={onEdit}>Update</Button>
              <Button size="small" variant="contained" color="success" disabled={isLocked || mode === 'view'} onClick={() => void onSave()}>Save</Button>
              <Button size="small" variant="outlined" disabled={mode === 'view'} onClick={onUndo}>Undo</Button>
              <Button size="small" variant="outlined" color="error" disabled={isLocked || !form.rollNo} onClick={() => void onDelete()}>Delete</Button>
              <Divider orientation="vertical" flexItem sx={{ mx: 0.25 }} />
              <Button size="small" variant="outlined" disabled={!form.rollNo} onClick={() => void onCheckConcession()}>Check Concession</Button>
              <Button size="small" variant="outlined" onClick={() => setNameSearchOpen(true)}>Search</Button>
              <Box sx={{ flex: 1, minWidth: 8 }} />
              <Button size="small" disabled={rows.length === 0} onClick={() => showRow(0)}>First</Button>
              <Button size="small" disabled={rows.length === 0} onClick={() => showRow(index - 1)}>Prev</Button>
              <Button size="small" disabled={rows.length === 0} onClick={() => showRow(index + 1)}>Next</Button>
              <Button size="small" disabled={rows.length === 0} onClick={() => showRow(rows.length - 1)}>Last</Button>
              <Button size="small" variant="text" onClick={() => void loadRows()}>{isLoading ? 'Loading…' : 'Reload'}</Button>
              {rows.length > 0 ? (
                <Typography variant="caption" color="text.secondary">
                  {index + 1}/{rows.length}
                  {form.rollNo ? ` · Roll ${form.rollNo}` : ''}
                </Typography>
              ) : null}
            </Box>

            <Box
              ref={formFieldsRef}
              sx={{
                display: 'grid',
                gap: 1.5,
                gridTemplateColumns: { xs: '1fr', lg: '1.05fr 0.95fr' },
                alignItems: 'start',
              }}
            >
              {/* Left column: identity + exam setup */}
              <Stack spacing={1.5}>
                <Box sx={sectionCardSx}>
                  <SectionTitle hint="Candidate">Identity</SectionTitle>
                  <Stack spacing={1.1}>
                    <Box data-form-entry-field="rollNo">
                      <FormEntryReadonlyMeta
                        rollEditable
                        rollNo={form.rollNo}
                        rollDisabled={readOnly && mode !== 'new'}
                        onRollChange={(rollNo) => setForm((c) => ({ ...c, rollNo }))}
                        showEnteredBy={false}
                      />
                    </Box>
                    <FormEntryFieldRow label="Name" required>
                      <MarathiNameField
                        value={form.name ?? ''}
                        disabled={readOnly}
                        phoneticAssist={phoneticAssist}
                        showAssistControls={false}
                        onChange={(value) => setForm((c) => ({ ...c, name: value }))}
                        helperText={
                          phoneticAssist
                            ? 'Type English, then Space to convert to Marathi.'
                            : 'Enter Marathi with keyboard.'
                        }
                      />
                    </FormEntryFieldRow>
                  </Stack>
                </Box>

                <Box sx={sectionCardSx}>
                  <SectionTitle hint="Khand · Portion · Centres">Exam setup</SectionTitle>
                  <Stack spacing={1.1}>
                    <Box
                      sx={{
                        display: 'grid',
                        gap: 1.1,
                        gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
                      }}
                    >
                      <FormEntryFieldRow label="Khand Appearing">
                        <TextField
                          select
                          size="small"
                          value={form.khandAppearing ?? 'I'}
                          disabled={readOnly}
                          SelectProps={{ native: true }}
                          fullWidth
                          onChange={(e) => setForm((c) => ({ ...c, khandAppearing: e.target.value }))}
                        >
                          <option value="I">Khand I</option>
                          <option value="II">Khand II</option>
                        </TextField>
                      </FormEntryFieldRow>
                      <FormEntryFieldRow label="Portion">
                        <TextField
                          select
                          size="small"
                          value={form.flgPortion ?? 'N'}
                          disabled={readOnly}
                          SelectProps={{ native: true }}
                          fullWidth
                          onChange={(e) => setForm((c) => ({ ...c, flgPortion: e.target.value }))}
                        >
                          <option value="N">NEW (N)</option>
                          <option value="O">OLD (O)</option>
                        </TextField>
                      </FormEntryFieldRow>
                      <FormEntryFieldRow label="Und Flag">
                        <TextField
                          select
                          size="small"
                          value={form.undFlag ?? 'N'}
                          disabled={readOnly}
                          SelectProps={{ native: true }}
                          fullWidth
                          onChange={(e) => setForm((c) => ({ ...c, undFlag: e.target.value }))}
                        >
                          <option value="N">N</option>
                          <option value="Y">Y</option>
                        </TextField>
                      </FormEntryFieldRow>
                      <FormEntryFieldRow label="Und Class">
                        <TextField
                          size="small"
                          value={form.undClass ?? ''}
                          disabled={readOnly || (form.undFlag ?? 'N').toUpperCase() !== 'Y'}
                          fullWidth
                          onChange={(e) => setForm((c) => ({ ...c, undClass: e.target.value }))}
                        />
                      </FormEntryFieldRow>
                    </Box>

                    <FormEntryFieldRow label="Form Centre" required>
                      <Box data-form-entry-field="formCentre">
                        <CentreSearchField
                          centres={centreOptions}
                          value={form.formCentre ?? ''}
                          disabled={readOnly || centreFieldLocked}
                          allowEmpty={!centreLimited}
                          helperText=""
                          onChange={(v) => void onFormCentreChange(v)}
                        />
                      </Box>
                      {centreLimited ? (
                        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                          Limited to your assigned centre(s).
                        </Typography>
                      ) : null}
                    </FormEntryFieldRow>

                    <FormEntryFieldRow label="Exam Centre" required>
                      <Box data-form-entry-field="examCentre">
                        <CentreSearchField
                          centres={centreOptions}
                          value={form.examCentre ?? ''}
                          disabled={readOnly || centreFieldLocked}
                          allowEmpty={!centreLimited}
                          helperText=""
                          onChange={(v) => void onExamCentreChange(v)}
                        />
                      </Box>
                    </FormEntryFieldRow>

                    <FormEntryFieldRow label="Concession">
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Chip
                          size="small"
                          label={(form.concessionFlag ?? 'N').toUpperCase() === 'Y' ? 'Y — Concession' : 'N — None'}
                          color={(form.concessionFlag ?? 'N').toUpperCase() === 'Y' ? 'warning' : 'default'}
                          variant="outlined"
                        />
                        <Typography variant="caption" color="text.secondary">
                          Updated on Save / Check Concession
                        </Typography>
                      </Stack>
                    </FormEntryFieldRow>
                  </Stack>
                </Box>

                <Accordion
                  defaultExpanded={false}
                  disableGutters
                  sx={{ ...sectionCardSx, p: 0, '&:before': { display: 'none' } }}
                >
                  <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 1.5 }}>
                    <Typography fontWeight={700} variant="subtitle2">Address</Typography>
                  </AccordionSummary>
                  <AccordionDetails sx={{ px: 1.5, pt: 0, pb: 1.5 }}>
                    <Stack spacing={1}>
                      <FormEntryFieldRow label="Add1">
                        <TextField size="small" value={form.add1 ?? ''} disabled={readOnly} fullWidth onChange={(e) => setForm((c) => ({ ...c, add1: e.target.value }))} />
                      </FormEntryFieldRow>
                      <FormEntryFieldRow label="Add2">
                        <TextField size="small" value={form.add2 ?? ''} disabled={readOnly} fullWidth onChange={(e) => setForm((c) => ({ ...c, add2: e.target.value }))} />
                      </FormEntryFieldRow>
                      <FormEntryFieldRow label="Add3">
                        <TextField size="small" value={form.add3 ?? ''} disabled={readOnly} fullWidth onChange={(e) => setForm((c) => ({ ...c, add3: e.target.value }))} />
                      </FormEntryFieldRow>
                    </Stack>
                  </AccordionDetails>
                </Accordion>
              </Stack>

              {/* Right column: marks grid */}
              <Box sx={{ ...sectionCardSx, position: { lg: 'sticky' }, top: { lg: 56 } }}>
                <SectionTitle
                  hint={`${khand === 'II' ? 'Khand II' : 'Khand I'} · ${portion === 'O' ? 'OLD' : 'NEW'}`}
                >
                  Paper marks
                </SectionTitle>
                {paperRows.length > 0 ? (
                  <PaperMarksTable
                    rows={paperRows}
                    readOnly={readOnly}
                    onChange={(paper, field, value) => setSlot(paper, field, value)}
                  />
                ) : (
                  <Alert severity="info" sx={{ py: 0.5 }}>
                    Select Khand and Portion to show paper slots.
                  </Alert>
                )}
              </Box>
            </Box>

            <FormEntryShortcutsHint />

            <CandidateSearchDialog
              open={nameSearchOpen}
              onClose={() => setNameSearchOpen(false)}
              phoneticAssist={phoneticAssist}
              onPhoneticAssistChange={onPhoneticAssistChange}
              searchByCentre={async (q) => (await panditApi.searchByCentre(q)).map(normalizeCandidate)}
              searchByName={async (q) => (await panditApi.searchByName(q)).map(normalizeCandidate)}
              searchByRoll={async (q) => (await panditApi.searchByRoll(q)).map(normalizeCandidate)}
              getRowKey={(row) => String(row.rollNo)}
              columns={[
                { id: 'name', label: 'Name', render: (r) => r.name || '-' },
                { id: 'rollNo', label: 'Roll', width: 80, render: (r) => r.rollNo ?? '-' },
                { id: 'khand', label: 'Khand', width: 80, render: (r) => r.khandAppearing || '-' },
                { id: 'centre', label: 'Form Centre', render: (r) => r.formCentre || '-' },
              ]}
              onSelect={(row) => {
                setRows([row])
                setIndex(0)
                setForm(row)
                setOriginalRoll(row.rollNo)
                setMode('view')
                setSearchName(row.name ?? '')
                setSuccess(`Selected: ${row.name ?? ''}`)
                setError(null)
              }}
            />
          </Stack>
        </CardContent>
      </Card>
    </PageFrame>
  )
}
