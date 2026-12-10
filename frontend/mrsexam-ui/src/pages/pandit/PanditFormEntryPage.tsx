import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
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
import { FormEntryStickyToolbar } from '../../components/FormEntryStickyToolbar'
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

type PaperColDef = {
  key: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 'oral'
  label: string
  roll?: number | null
  session?: number | null
  marks?: string | null
}

type PanditPaperGridProps = {
  columns: PaperColDef[]
  activeKeys: Set<PaperColDef['key']>
  readOnly: boolean
  onChange: (paper: PaperColDef['key'], field: 'roll' | 'session' | 'marks', value: string) => void
}

const sectionCardSx = {
  border: '1px solid',
  borderColor: 'divider',
  borderRadius: 2,
  p: { xs: 1.25, md: 1.5 },
  bgcolor: 'background.paper',
} as const

/** Legacy-style grid: always Paper 1–8 + Oral as columns; Session / Roll / Marks as rows. */
const PanditPaperGrid = ({ columns, activeKeys, readOnly, onChange }: PanditPaperGridProps) => {
  const cellSx = { px: 0.5, py: 0.75, minWidth: 80 }
  const inputSx = { '& .MuiInputBase-input': { py: 0.6, px: 0.75, textAlign: 'center' as const } }

  return (
    <Box sx={{ overflowX: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 1.5 }}>
      <Table size="small" sx={{ minWidth: Math.max(720, 90 + columns.length * 88) }}>
        <TableHead>
          <TableRow
            sx={{
              bgcolor: (t) =>
                t.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(107, 63, 160, 0.08)',
            }}
          >
            <TableCell sx={{ fontWeight: 700, width: 88, whiteSpace: 'nowrap' }} />
            {columns.map((col) => {
              const active = activeKeys.has(col.key)
              return (
                <TableCell
                  key={String(col.key)}
                  align="center"
                  sx={{
                    fontWeight: 700,
                    ...cellSx,
                    opacity: active ? 1 : 0.45,
                    color: active ? 'text.primary' : 'text.secondary',
                  }}
                >
                  {col.label}
                </TableCell>
              )
            })}
          </TableRow>
        </TableHead>
        <TableBody>
          {(
            [
              { field: 'session' as const, label: 'Session' },
              { field: 'roll' as const, label: 'Roll No' },
              { field: 'marks' as const, label: 'Marks' },
            ]
          ).map((row) => (
            <TableRow key={row.field} hover>
              <TableCell sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{row.label}</TableCell>
              {columns.map((col) => {
                const active = activeKeys.has(col.key)
                const value =
                  row.field === 'session'
                    ? (col.session ?? '')
                    : row.field === 'roll'
                      ? (col.roll ?? '')
                      : (col.marks ?? '')
                return (
                  <TableCell
                    key={`${col.key}-${row.field}`}
                    align="center"
                    sx={{ ...cellSx, opacity: active ? 1 : 0.45 }}
                  >
                    <TextField
                      size="small"
                      value={value}
                      disabled={readOnly || !active}
                      fullWidth
                      sx={inputSx}
                      onChange={(e) => onChange(col.key, row.field, e.target.value)}
                    />
                  </TableCell>
                )
              })}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Box>
  )
}

export const PanditFormEntryPage = ({ defaultSessionNo, isLocked = false }: Props) => {
  const [rows, setRows] = useState<Candidate[]>([])
  const [index, setIndex] = useState(0)
  const [form, setForm] = useState<Candidate>(() => emptyForm(defaultSessionNo))
  const [originalRoll, setOriginalRoll] = useState<number | null>(null)
  const [mode, setMode] = useState<'view' | 'new' | 'edit'>('view')
  const [centres, setCentres] = useState<Center[]>([])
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

  const centreKnownLocally = (code: string) => centres.some((c) => c.centreNo === code)

  const onFormCentreChange = async (value: string) => {
    const code = value.trim()
    const local = Boolean(code && centreKnownLocally(code))
    setForm((current) => ({
      ...current,
      formCentre: value,
      examCentre: mode === 'new' || mode === 'edit' ? value : current.examCentre,
    }))
    if (!code) return
    try {
      const resolved = await resolveCentreCode(code)
      setForm((current) => ({
        ...current,
        formCentre: resolved.centreNo,
        examCentre: mode === 'new' || mode === 'edit' ? resolved.centreNo : current.examCentre,
      }))
    } catch (err) {
      if (!local) setError(panditApi.messageFromError(err, 'Invalid form centre.'))
    }
  }

  const onExamCentreChange = async (value: string) => {
    const code = value.trim()
    const local = Boolean(code && centreKnownLocally(code))
    setForm((current) => ({ ...current, examCentre: value }))
    if (!code) return
    try {
      const resolved = await resolveCentreCode(code)
      setForm((current) => ({ ...current, examCentre: resolved.centreNo }))
    } catch (err) {
      if (!local) setError(panditApi.messageFromError(err, 'Invalid exam centre.'))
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

  const undFlagValue = (() => {
    const raw = String(form.undFlag ?? 'N').trim().toUpperCase()
    return raw === 'Y' ? 'Y' : 'N'
  })()
  const portionValue = (() => {
    const raw = String(form.flgPortion ?? 'N').trim().toUpperCase()
    return raw === 'O' || raw === 'OLD' ? 'O' : 'N'
  })()
  const khandValue = (() => {
    const raw = String(form.khandAppearing ?? 'I').trim().toUpperCase()
    if (raw === 'II' || raw === '2' || raw === '2ND') return 'II'
    return 'I'
  })()
  const portion = portionValue
  const khand = khandValue
  const modeHint = mode === 'new' ? 'New entry' : mode === 'edit' ? 'Editing' : 'Viewing'
  const modeColor = mode === 'new' ? 'success' : mode === 'edit' ? 'warning' : 'default'

  /** Legacy always shows Paper 1–8 + Oral columns (empty when not used for current khand/portion). */
  const paperColumns = useMemo((): PaperColDef[] => [
    { key: 1, label: 'Paper 1', roll: form.rollNo1, session: form.sessionNo1, marks: form.marks1 },
    { key: 2, label: 'Paper 2', roll: form.rollNo2, session: form.sessionNo2, marks: form.marks2 },
    { key: 3, label: 'Paper 3', roll: form.rollNo3, session: form.sessionNo3, marks: form.marks3 },
    { key: 4, label: 'Paper 4', roll: form.rollNo4, session: form.sessionNo4, marks: form.marks4 },
    { key: 5, label: 'Paper 5', roll: form.rollNo5, session: form.sessionNo5, marks: form.marks5 },
    { key: 6, label: 'Paper 6', roll: form.rollNo6, session: form.sessionNo6, marks: form.marks6 },
    { key: 7, label: 'Paper 7', roll: form.rollNo7, session: form.sessionNo7, marks: form.marks7 },
    { key: 8, label: 'Paper 8', roll: form.rollNo8, session: form.sessionNo8, marks: form.marks8 },
    { key: 'oral', label: 'Oral', roll: form.oralRollNo, session: form.oralSessionNo, marks: form.oralMarks },
  ], [form])

  const activePaperKeys = useMemo((): Set<PaperColDef['key']> => {
    if ((portion === 'N' && khand === 'I') || (portion === 'O' && khand === 'I')) {
      return portion === 'N' ? new Set([1, 2, 3, 4]) : new Set([1, 2, 3])
    }
    if (portion === 'N' && khand === 'II') return new Set([5, 6, 7, 8, 'oral'])
    if (portion === 'O' && khand === 'II') return new Set([4, 5, 6, 'oral'])
    return new Set()
  }, [khand, portion])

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

            <FormEntryStickyToolbar
              isLocked={isLocked}
              mode={mode}
              canUpdate={Boolean(form.rollNo)}
              canDelete={Boolean(form.rollNo)}
              canNavigate={rows.length > 0}
              isLoading={isLoading}
              recordLabel={rows.length > 0 ? `${index + 1}/${rows.length}` : undefined}
              onNew={onNew}
              onEdit={onEdit}
              onSave={() => void onSave()}
              onUndo={onUndo}
              onDelete={() => void onDelete()}
              onFirst={() => showRow(0)}
              onPrev={() => showRow(index - 1)}
              onNext={() => showRow(index + 1)}
              onLast={() => showRow(rows.length - 1)}
              onSearch={() => setNameSearchOpen(true)}
              onReload={() => void loadRows()}
              extraActions={(
                <Button size="small" variant="outlined" disabled={!form.rollNo} onClick={() => void onCheckConcession()}>
                  Check Concession
                </Button>
              )}
            />

            <Box ref={formFieldsRef} sx={{ display: 'grid', gap: 1.5 }}>
              <Box sx={sectionCardSx}>
                <Stack spacing={1.15}>
                  <Box
                    sx={{
                      display: 'grid',
                      gap: 1.1,
                      gridTemplateColumns: { xs: '1fr', sm: 'auto auto 1fr' },
                      alignItems: 'start',
                    }}
                  >
                    <Box data-form-entry-field="rollNo">
                      <FormEntryReadonlyMeta
                        rollEditable
                        rollNo={form.rollNo}
                        rollDisabled={readOnly && mode !== 'new'}
                        onRollChange={(rollNo) => setForm((c) => ({ ...c, rollNo }))}
                        showEnteredBy={false}
                      />
                    </Box>
                    <FormEntryFieldRow label="Session">
                      <TextField
                        size="small"
                        value={form.sessionNo ?? activeSessionNo ?? ''}
                        InputProps={{ readOnly: true }}
                        sx={{ width: 120 }}
                      />
                    </FormEntryFieldRow>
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

                  <Box
                    sx={{
                      display: 'grid',
                      gap: 1.1,
                      gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
                    }}
                  >
                    <FormEntryFieldRow label="Address 1">
                      <TextField
                        size="small"
                        value={form.add1 ?? ''}
                        disabled={readOnly}
                        fullWidth
                        onChange={(e) => setForm((c) => ({ ...c, add1: e.target.value }))}
                      />
                    </FormEntryFieldRow>
                    <FormEntryFieldRow label="Address 2">
                      <TextField
                        size="small"
                        value={form.add2 ?? ''}
                        disabled={readOnly}
                        fullWidth
                        onChange={(e) => setForm((c) => ({ ...c, add2: e.target.value }))}
                      />
                    </FormEntryFieldRow>
                  </Box>
                  <FormEntryFieldRow label="Address 3">
                    <TextField
                      size="small"
                      value={form.add3 ?? ''}
                      disabled={readOnly}
                      fullWidth
                      onChange={(e) => setForm((c) => ({ ...c, add3: e.target.value }))}
                    />
                  </FormEntryFieldRow>

                  <FormEntryFieldRow label="Form Filled From Centre" required>
                    <Stack spacing={0.5}>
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
                        <Typography variant="caption" color="text.secondary">
                          Limited to your assigned centre(s).
                        </Typography>
                      ) : null}
                    </Stack>
                  </FormEntryFieldRow>

                  <FormEntryFieldRow label="Centre Chosen For Exam" required>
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

                  <Stack
                    direction="row"
                    spacing={2}
                    alignItems="center"
                    flexWrap="wrap"
                    useFlexGap
                    sx={{ minHeight: 40 }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                        Undertaking (Y/N)
                      </Typography>
                      <TextField
                        select
                        size="small"
                        value={undFlagValue}
                        disabled={readOnly}
                        SelectProps={{ native: true }}
                        sx={{ width: 72 }}
                        onChange={(e) => setForm((c) => ({ ...c, undFlag: e.target.value }))}
                      >
                        <option value="N">N</option>
                        <option value="Y">Y</option>
                      </TextField>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Typography variant="body2" sx={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                        Appearing For Khand
                      </Typography>
                      <TextField
                        select
                        size="small"
                        value={khandValue}
                        disabled={readOnly}
                        SelectProps={{ native: true }}
                        sx={{ width: 80 }}
                        onChange={(e) => setForm((c) => ({ ...c, khandAppearing: e.target.value }))}
                      >
                        <option value="I">I</option>
                        <option value="II">II</option>
                      </TextField>
                    </Stack>
                  </Stack>
                </Stack>
              </Box>

              <Box sx={sectionCardSx}>
                <Stack direction="row" spacing={1} alignItems="baseline" sx={{ mb: 1.25 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    Prior paper details
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {khand === 'II' ? 'Khand II' : 'Khand I'} · {portion === 'O' ? 'OLD' : 'NEW'} · Session / Roll / Marks
                  </Typography>
                </Stack>
                <PanditPaperGrid
                  columns={paperColumns}
                  activeKeys={activePaperKeys}
                  readOnly={readOnly}
                  onChange={(paper, field, value) => setSlot(paper, field, value)}
                />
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
