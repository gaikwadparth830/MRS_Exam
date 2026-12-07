import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Stack,
  TextField,
  Typography,
} from '@mui/material'

import {
  praveenApi,
  type Candidate,
  type CandidateWriteRequest,
  type CentreResolve,
} from '../../api/praveen/client'
import { CentersService, type Center } from '../../api/generatedClient'
import { CentreSearchField } from '../../components/CentreSearchField'
import { CURRENT_USER_ID_KEY } from '../../auth/permissions'
import { useCentreScope } from '../../auth/useCentreScope'
import { FormEntryAutoValue } from '../../components/FormEntryAutoValue'
import { FormEntryFieldRow } from '../../components/FormEntryFieldRow'
import { FormEntryReadonlyMeta } from '../../components/FormEntryReadonlyMeta'
import { MarathiNameField, MarathiPhoneticToggle } from '../../components/MarathiNameField'
import { CandidateSearchDialog } from '../../components/CandidateSearchDialog'
import { FormEntryShortcutsHint } from '../../components/FormEntryShortcutsHint'
import { focusFormEntryName, useFormEntryShortcuts } from '../../hooks/useFormEntryShortcuts'
import { useRegions } from '../../hooks/useRegions'
import { PageFrame } from '../../layout/PageFrame'
import { formEntryRegionDisplay } from '../../utils/formatRegionDisplay'
import { mergeCentreRegion, normalizeCentreResolve } from '../../utils/normalizeCentreResolve'
import {
  containsDevanagari,
  marathiNameFieldSx,
  normalizeCentreCode,
  toAsciiDigits,
} from '../../utils/marathiTransliterate'

type Props = {
  defaultSessionNo?: number
  isLocked?: boolean
}

const emptyForm = (sessionNo?: number): Candidate => ({
  rollNo: 0,
  regionNo: 0,
  name: '',
  sessionNo: sessionNo ?? null,
  formCentre: '',
  examCentre: '',
  userId: '',
})

const PHONETIC_ASSIST_KEY = 'PraveenPhoneticNameAssist'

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
  const regionRaw = pick<number>(raw, 'regionNo', 'RegionNo')
  const rollNo = typeof rollRaw === 'number' ? rollRaw : Number(rollRaw)
  const regionNo = typeof regionRaw === 'number' ? regionRaw : Number(regionRaw)
  return {
    ...row,
    rollNo: Number.isFinite(rollNo) ? rollNo : 0,
    regionNo: Number.isFinite(regionNo) ? regionNo : 0,
    name: pick<string | null>(raw, 'name', 'Name') ?? '',
    sessionNo: pick<number | null>(raw, 'sessionNo', 'SessionNo') ?? null,
    formCentre: pick<string | null>(raw, 'formCentre', 'FormCentre') ?? '',
    examCentre: pick<string | null>(raw, 'examCentre', 'ExamCentre') ?? '',
    userId: pick<string | null>(raw, 'userId', 'UserId') ?? '',
  }
}

const resolveCentreCode = async (code: string): Promise<CentreResolve> => {
  try {
    return await praveenApi.resolveCentre(code)
  } catch (first) {
    const ascii = toAsciiDigits(code)
    if (ascii !== code) {
      return await praveenApi.resolveCentre(ascii)
    }
    throw first
  }
}

export const PraveenFormEntryPage = ({ defaultSessionNo, isLocked = false }: Props) => {
  const { regions, regionFromDistrictName } = useRegions()
  const [rows, setRows] = useState<Candidate[]>([])
  const [index, setIndex] = useState(0)
  const [form, setForm] = useState<Candidate>(() => emptyForm(defaultSessionNo))
  const [originalKey, setOriginalKey] = useState<{ rollNo: number; regionNo: number } | null>(null)
  const [mode, setMode] = useState<'view' | 'new' | 'edit'>('view')
  const [centres, setCentres] = useState<Center[]>([])
  const [formCentreInfo, setFormCentreInfo] = useState<CentreResolve | null>(null)
  const [examCentreInfo, setExamCentreInfo] = useState<CentreResolve | null>(null)
  const [centreCount, setCentreCount] = useState(0)
  const [searchName, setSearchName] = useState('')
  const [nameSearchOpen, setNameSearchOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [sessionNo, setSessionNo] = useState<number | undefined>(
    typeof defaultSessionNo === 'number' ? defaultSessionNo : undefined,
  )
  const [phoneticAssist, setPhoneticAssist] = useState<boolean>(() => {
    const stored = localStorage.getItem(PHONETIC_ASSIST_KEY)
    return stored == null ? true : stored === 'Y'
  })

  const currentUserId = localStorage.getItem(CURRENT_USER_ID_KEY)?.trim() ?? ''
  const { centreLimited, defaultCentre, filterOptions } = useCentreScope()
  const readOnly = isLocked || mode === 'view'
  const formFieldsRef = useRef<HTMLDivElement | null>(null)
  const activeSessionNo = typeof defaultSessionNo === 'number' ? defaultSessionNo : sessionNo

  const onPhoneticAssistChange = (enabled: boolean) => {
    setPhoneticAssist(enabled)
    localStorage.setItem(PHONETIC_ASSIST_KEY, enabled ? 'Y' : 'N')
  }

  const loadRows = async (forSession?: number, options?: { preserveNew?: boolean }) => {
    const targetSession = typeof forSession === 'number' ? forSession : activeSessionNo
    if (typeof targetSession !== 'number') {
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      const list = (await praveenApi.listCandidates()).map(normalizeCandidate)
      setRows(list)
      if (options?.preserveNew) return
      if (list.length > 0) {
        setIndex(0)
        setForm(list[0])
        setOriginalKey({ rollNo: list[0].rollNo, regionNo: list[0].regionNo })
        setMode('view')
      } else {
        setForm(emptyForm(targetSession))
        setOriginalKey(null)
      }
    } catch (err) {
      setError(praveenApi.messageFromError(err, 'Unable to load Praveen candidates.'))
      setRows([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (typeof defaultSessionNo === 'number') {
      setSessionNo(defaultSessionNo)
      return
    }
    let cancelled = false
    void praveenApi.getCurrentSession().then((current) => {
      if (cancelled) return
      const next = current?.sessionNo
      if (typeof next === 'number') setSessionNo(next)
    })
    return () => {
      cancelled = true
    }
  }, [defaultSessionNo])

  useEffect(() => {
    if (typeof activeSessionNo !== 'number') return
    let cancelled = false
    const run = async () => {
      setIsLoading(true)
      setError(null)
      try {
        const list = (await praveenApi.listCandidates()).map(normalizeCandidate)
        if (cancelled) return
        setRows(list)
        if (list.length > 0) {
          setIndex(0)
          setForm(list[0])
          setOriginalKey({ rollNo: list[0].rollNo, regionNo: list[0].regionNo })
          setMode('view')
        } else {
          setForm(emptyForm(activeSessionNo))
          setOriginalKey(null)
        }
      } catch (err) {
        if (cancelled) return
        setError(praveenApi.messageFromError(err, 'Unable to load Praveen candidates.'))
        setRows([])
      } finally {
        if (!cancelled) setIsLoading(false)
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [activeSessionNo])

  useEffect(() => {
    void CentersService.getApiCenters()
      .then((payload) => setCentres(toCenterList(payload)))
      .catch(() => setCentres([]))
  }, [])

  useEffect(() => {
    const centre = form.formCentre?.trim()
    if (!centre) {
      setCentreCount(0)
      return
    }
    void praveenApi.countForCentre(centre)
      .then(setCentreCount)
      .catch(() => setCentreCount(0))
  }, [form.formCentre, rows])

  const centreOptions = useMemo(
    () => filterOptions(centres.slice().sort((a, b) => (a.centreNo ?? '').localeCompare(b.centreNo ?? ''))),
    [centres, filterOptions],
  )
  const centreFieldLocked = centreLimited && centreOptions.length <= 1

  const findCentre = (centreNo: string): Center | undefined => {
    const wanted = normalizeCentreCode(centreNo)
    if (!wanted) return undefined
    return centres.find((item) => normalizeCentreCode(item.centreNo) === wanted)
  }

  const centreDisplayFromList = (centreNo: string): CentreResolve | null => {
    const code = centreNo.trim()
    if (!code) return null
    const centre = findCentre(code)
    if (!centre) return null
    const name = centre.centreName?.trim() || ''
    const city = centre.city?.trim() || '-'
    return {
      centreNo: centre.centreNo,
      centreName: centre.centreName,
      city: centre.city,
      display: name ? `${name}, ${city}` : city,
      districtName: centre.districtName,
      ...(() => {
        const region = regionFromDistrictName(centre.districtName)
        return { regionNo: region.regionNo, regionName: region.regionName }
      })(),
      isClosed: (centre.closeFlag ?? '').trim().toUpperCase() === 'Y',
    }
  }

  const selectCentreValue = (stored: string | null | undefined): string => {
    const code = (stored ?? '').trim()
    if (!code) return ''
    return findCentre(code)?.centreNo ?? code
  }

  useEffect(() => {
    const formCode = form.formCentre?.trim() ?? ''
    const localHint = formCode ? centreDisplayFromList(formCode) : null
    setFormCentreInfo(localHint)
    if (!formCode) return
    void resolveCentreCode(formCode)
      .then((resolved) => {
        const merged = mergeCentreRegion(
          normalizeCentreResolve(resolved as unknown as Record<string, unknown>) as CentreResolve,
          localHint,
        )
        setFormCentreInfo(merged)
        setForm((current) => (
          current.formCentre?.trim() === formCode
            ? {
                ...current,
                formCentre: merged.centreNo,
                regionNo: merged.regionNo ?? 0,
              }
            : current
        ))
      })
      .catch(() => {
        // Keep local display if API resolve fails.
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.formCentre, centres, regionFromDistrictName])

  useEffect(() => {
    const examCode = form.examCentre?.trim() ?? ''
    setExamCentreInfo(examCode ? centreDisplayFromList(examCode) : null)
    if (!examCode) return
    void resolveCentreCode(examCode)
      .then((resolved) => {
        setExamCentreInfo(normalizeCentreResolve(resolved as unknown as Record<string, unknown>) as CentreResolve)
        setForm((current) => (
          current.examCentre?.trim() === examCode
            ? { ...current, examCentre: resolved.centreNo }
            : current
        ))
      })
      .catch(() => {
        // Keep local display if API resolve fails.
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.examCentre, centres])

  const showRow = (nextIndex: number) => {
    if (rows.length === 0) return
    const safe = Math.max(0, Math.min(rows.length - 1, nextIndex))
    setIndex(safe)
    setForm(rows[safe])
    setOriginalKey({ rollNo: rows[safe].rollNo, regionNo: rows[safe].regionNo })
    setMode('view')
    setError(null)
    setSuccess(null)
  }

  const onFormCentreChange = async (value: string) => {
    const code = value.trim()
    const local = code ? centreDisplayFromList(code) : null
    setFormCentreInfo(local)
    setForm((current) => ({
      ...current,
      formCentre: value,
      regionNo: local?.regionNo ?? null,
      examCentre: mode === 'new' || mode === 'edit' ? value : current.examCentre,
    }))
    if (mode === 'new' || mode === 'edit') {
      setExamCentreInfo(local)
    }
    if (!code) return

    try {
      const resolved = mergeCentreRegion(
        normalizeCentreResolve(
          (await resolveCentreCode(code)) as unknown as Record<string, unknown>,
        ) as CentreResolve,
        local,
      )
      setFormCentreInfo(resolved)
      setForm((current) => ({
        ...current,
        formCentre: resolved.centreNo,
        regionNo: resolved.regionNo ?? 0,
        examCentre: mode === 'new' || mode === 'edit' ? resolved.centreNo : current.examCentre,
      }))
      if (mode === 'new' || mode === 'edit') {
        setExamCentreInfo(resolved)
      }
    } catch (err) {
      if (!local) {
        setFormCentreInfo(null)
        setError(praveenApi.messageFromError(err, 'Invalid form centre.'))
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
      setExamCentreInfo(normalizeCentreResolve(resolved as unknown as Record<string, unknown>) as CentreResolve)
      setForm((current) => ({ ...current, examCentre: resolved.centreNo }))
    } catch (err) {
      if (!local) {
        setExamCentreInfo(null)
        setError(praveenApi.messageFromError(err, 'Invalid exam centre.'))
      }
    }
  }

  const onNew = () => {
    if (isLocked) return
    setMode('new')
    setOriginalKey(null)
    setForm((current) => ({
      ...emptyForm(activeSessionNo),
      formCentre: centreLimited ? (defaultCentre || current.formCentre || '') : (current.formCentre ?? ''),
        examCentre: centreLimited ? (defaultCentre || current.formCentre || '') : (current.formCentre ?? ''),
      regionNo: current.regionNo ?? 0,
    }))
    setError(null)
    setSuccess(null)
  }

  const onEdit = () => {
    if (isLocked || !form.rollNo || !form.regionNo) return
    setMode('edit')
    setOriginalKey({ rollNo: form.rollNo, regionNo: form.regionNo })
    setError(null)
    setSuccess(null)
  }

  const onUndo = () => {
    if (rows[index]) {
      setForm(rows[index])
      setOriginalKey({ rollNo: rows[index].rollNo, regionNo: rows[index].regionNo })
      setMode('view')
    } else {
      setForm(emptyForm(activeSessionNo))
      setOriginalKey(null)
      setMode('view')
    }
    setError(null)
    setSuccess(null)
  }

  const buildPayload = (): CandidateWriteRequest => ({
    name: form.name?.trim() ?? '',
    rollNo: Number(form.rollNo),
    formCentre: form.formCentre?.trim() ?? '',
    examCentre: form.examCentre?.trim() ?? '',
    userId: currentUserId || undefined,
  })

  const onSave = async () => {
    setError(null)
    setSuccess(null)
    if (typeof activeSessionNo !== 'number') {
      setError('Session not selected.')
      return
    }

    const payload = buildPayload()
    if (!payload.name || !payload.formCentre || !payload.examCentre || !payload.rollNo) {
      setError('Name, roll no, form centre, and exam centre are required.')
      return
    }

    if (!containsDevanagari(payload.name)) {
      setError('Name should be in Marathi (Devanagari). Use Marathi keyboard or turn on phonetic assist and press Space after each English word.')
      return
    }

    const stayInNew = mode === 'new'
    try {
      if (mode === 'new') {
        const created = normalizeCandidate(await praveenApi.createCandidate(payload))
        setSuccess(`Created roll ${created.rollNo} in region ${created.regionNo}. Ready for next.`)
      } else if (mode === 'edit' && originalKey) {
        await praveenApi.updateCandidate(originalKey.rollNo, originalKey.regionNo, payload)
        setSuccess(`Updated roll ${payload.rollNo}.`)
      }
      if (stayInNew) {
        await loadRows(activeSessionNo, { preserveNew: true })
        onNew()
        requestAnimationFrame(() => focusFormEntryName(formFieldsRef.current))
      } else {
        await loadRows(activeSessionNo)
      }
    } catch (err) {
      setError(praveenApi.messageFromError(err, 'Unable to save candidate.'))
    }
  }

  const onDelete = async () => {
    if (isLocked || !form.rollNo || !form.regionNo) return
    if (!window.confirm(`Delete roll ${form.rollNo} (region ${form.regionNo})?`)) return
    try {
      await praveenApi.deleteCandidate(form.rollNo, form.regionNo)
      setSuccess('Candidate deleted.')
      await loadRows()
    } catch (err) {
      setError(praveenApi.messageFromError(err, 'Unable to delete candidate.'))
    }
  }

  const onSearch = async () => {
    if (!searchName.trim()) return
    try {
      const matches = (await praveenApi.searchByName(searchName.trim())).map(normalizeCandidate)
      if (matches.length === 0) {
        setError('No matching name found.')
        return
      }
      setRows(matches)
      setIndex(0)
      setForm(matches[0])
      setOriginalKey({ rollNo: matches[0].rollNo, regionNo: matches[0].regionNo })
      setMode('view')
      setSuccess(`Found ${matches.length} name match(es).`)
      setError(null)
    } catch (err) {
      setError(praveenApi.messageFromError(err, 'Search failed.'))
    }
  }

  const { onKeyDownCapture } = useFormEntryShortcuts({
    canNew: !isLocked,
    canSave: !isLocked && mode !== 'view',
    canEdit: !isLocked && Boolean(form.rollNo && form.regionNo),
    canUndo: mode !== 'view',
    canDelete: !isLocked && Boolean(form.rollNo && form.regionNo),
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

  const regionDisplay = formEntryRegionDisplay(formCentreInfo, form.regionNo, regions)

  const modeHint = mode === 'new' ? 'New entry' : mode === 'edit' ? 'Editing' : 'Viewing'

  return (
    <PageFrame
      dense
      title="Examination Form Entry · प्रवीण"
      actions={(
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
          <Chip
            size="small"
            color="default"
            variant="outlined"
            label={`Centre forms: ${form.formCentre?.trim() ? centreCount : '—'}`}
          />
          <Chip size="small" label={modeHint} variant="outlined" />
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
          bgcolor: 'background.paper',
        }}
      >
        <CardContent sx={{ p: { xs: 1.25, md: 1.5 }, '&:last-child': { pb: { xs: 1.25, md: 1.5 } } }}>
          <Stack spacing={1.25}>
            {error ? <Alert severity="error" sx={{ py: 0.25 }}>{error}</Alert> : null}
            {success ? <Alert severity="success" sx={{ py: 0.25 }}>{success}</Alert> : null}
            {typeof activeSessionNo !== 'number' ? (
              <Alert severity="warning" sx={{ py: 0.25 }}>Session not selected. Waiting for default session…</Alert>
            ) : null}

            <Box
              ref={formFieldsRef}
              sx={{
                display: 'grid',
                gap: 1.1,
                p: { xs: 1, md: 1.25 },
                borderRadius: 1.5,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: (theme) =>
                  theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(11, 79, 108, 0.03)',
              }}
            >
              <Box data-form-entry-field="rollNo">
                <FormEntryReadonlyMeta
                  rollEditable
                  rollNo={form.rollNo}
                  rollDisabled={readOnly}
                  onRollChange={(rollNo) => setForm((c) => ({ ...c, rollNo }))}
                  enteredBy={form.userId ?? currentUserId}
                />
              </Box>

              <FormEntryFieldRow label="Name" required>
                <MarathiNameField
                  value={form.name ?? ''}
                  disabled={readOnly}
                  phoneticAssist={phoneticAssist}
                  showAssistControls={false}
                  onChange={(name) => setForm((c) => ({ ...c, name }))}
                  helperText={
                    phoneticAssist
                      ? 'Type English (e.g. hemalata), then Space to convert to Marathi.'
                      : 'Enter Marathi with keyboard.'
                  }
                />
              </FormEntryFieldRow>

              <FormEntryFieldRow label="Form Filled From Centre" required>
                <Box data-form-entry-field="formCentre">
                  <CentreSearchField
                    centres={centreOptions}
                    value={selectCentreValue(form.formCentre)}
                    disabled={readOnly || centreFieldLocked}
                    allowEmpty={!centreLimited}
                    helperText=""
                    onChange={(centreNo) => void onFormCentreChange(centreNo)}
                  />
                </Box>
                {centreLimited ? (
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                    Limited to your assigned centre(s).
                  </Typography>
                ) : null}
              </FormEntryFieldRow>

              <FormEntryFieldRow label="Centre Chosen For Exam" required>
                <Box data-form-entry-field="examCentre">
                  <CentreSearchField
                    centres={centreOptions}
                    value={selectCentreValue(form.examCentre)}
                    disabled={readOnly || centreFieldLocked}
                    allowEmpty={!centreLimited}
                    helperText=""
                    onChange={(centreNo) => void onExamCentreChange(centreNo)}
                  />
                </Box>
              </FormEntryFieldRow>

              <FormEntryAutoValue label="Region Name" value={regionDisplay} />

              
            </Box>

            <Stack
              direction="row"
              spacing={0.75}
              flexWrap="wrap"
              useFlexGap
              alignItems="center"
            >
              <Button size="small" disabled={isLocked} variant="contained" onClick={onNew}>New</Button>
              <Button size="small" disabled={isLocked || !form.rollNo || !form.regionNo} variant="outlined" onClick={onEdit}>Update</Button>
              <Button size="small" disabled={isLocked || mode === 'view'} variant="contained" color="success" onClick={() => void onSave()}>Save</Button>
              <Button size="small" disabled={mode === 'view'} variant="outlined" onClick={onUndo}>Undo</Button>
              <Button size="small" disabled={isLocked || !form.rollNo || !form.regionNo} color="error" variant="outlined" onClick={() => void onDelete()}>Delete</Button>
              <Box sx={{ flex: 1, minWidth: 8 }} />
              <Button size="small" disabled={rows.length === 0} onClick={() => showRow(0)}>First</Button>
              <Button size="small" disabled={rows.length === 0} onClick={() => showRow(index - 1)}>Prev</Button>
              <Button size="small" disabled={rows.length === 0} onClick={() => showRow(index + 1)}>Next</Button>
              <Button size="small" disabled={rows.length === 0} onClick={() => showRow(rows.length - 1)}>Last</Button>
              <Button size="small" variant="outlined" onClick={() => setNameSearchOpen(true)}>Search</Button>
              <Button size="small" variant="text" onClick={() => void loadRows(activeSessionNo)}>{isLoading ? 'Loading...' : 'Reload'}</Button>
              {rows.length > 0 ? (
                <Typography variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                  Record {index + 1} of {rows.length}
                  {form.rollNo ? ` · Roll ${form.rollNo}` : ''}
                  {form.regionNo ? ` · Region ${form.regionNo}` : ''}
                </Typography>
              ) : null}
            </Stack>

            <FormEntryShortcutsHint />

            <CandidateSearchDialog
              open={nameSearchOpen}
              onClose={() => setNameSearchOpen(false)}
              phoneticAssist={phoneticAssist}
              onPhoneticAssistChange={onPhoneticAssistChange}
              searchByCentre={async (q) => (await praveenApi.searchByCentre(q)).map(normalizeCandidate)}
              searchByName={async (q) => (await praveenApi.searchByName(q)).map(normalizeCandidate)}
              searchByRoll={async (q) => (await praveenApi.searchByRoll(q)).map(normalizeCandidate)}
              getRowKey={(row) => `${row.rollNo}-${row.regionNo}`}
              columns={[
                { id: 'name', label: 'Name', render: (r) => r.name || '-' },
                { id: 'rollNo', label: 'Roll', width: 80, render: (r) => r.rollNo ?? '-' },
                { id: 'region', label: 'Region', width: 80, render: (r) => r.regionNo ?? '-' },
                { id: 'centre', label: 'Form Centre', render: (r) => r.formCentre || '-' },
              ]}
              onSelect={(row) => {
                setRows([row])
                setIndex(0)
                setForm(row)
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
