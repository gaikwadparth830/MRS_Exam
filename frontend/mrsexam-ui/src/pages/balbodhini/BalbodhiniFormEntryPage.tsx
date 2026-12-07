import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  FormControl,
  FormControlLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material'

import {
  balbodhiniApi,
  type Candidate,
  type CandidateWriteRequest,
  type CentreResolve,
} from '../../api/balbodhini/client'
import { CentersService, type Center } from '../../api/generatedClient'
import { CURRENT_USER_ID_KEY } from '../../auth/permissions'
import { useCentreScope } from '../../auth/useCentreScope'
import { CentreSearchField } from '../../components/CentreSearchField'
import { FormEntryAutoValue } from '../../components/FormEntryAutoValue'
import { FormEntryFieldRow } from '../../components/FormEntryFieldRow'
import { FormEntryReadonlyMeta } from '../../components/FormEntryReadonlyMeta'
import { FormEntryShortcutsHint } from '../../components/FormEntryShortcutsHint'
import { MarathiNameField, MarathiPhoneticToggle } from '../../components/MarathiNameField'
import { CandidateSearchDialog } from '../../components/CandidateSearchDialog'
import { focusFormEntryName, useFormEntryShortcuts } from '../../hooks/useFormEntryShortcuts'
import { useRegions } from '../../hooks/useRegions'
import { PageFrame } from '../../layout/PageFrame'
import { formEntryRegionDisplay } from '../../utils/formatRegionDisplay'
import { containsDevanagari, marathiNameFieldSx } from '../../utils/marathiTransliterate'
import { mergeCentreRegion, normalizeCentreResolve } from '../../utils/normalizeCentreResolve'

type Props = {
  defaultSessionNo?: number
  isLocked?: boolean
}

const emptyForm = (sessionNo?: number): Candidate => ({
  srNo: 0,
  rollNo: null,
  regionNo: null,
  name: '',
  sessionNo: sessionNo ?? null,
  gender: '',
  formCentre: '',
  examCentre: '',
  userId: '',
})

const PHONETIC_ASSIST_KEY = 'balbodhiniPhoneticNameAssist'

const toCenterList = (payload: unknown): Center[] => {
  if (Array.isArray(payload)) return payload as Center[]
  if (payload && typeof payload === 'object') {
    const data = (payload as Record<string, unknown>).data
    if (Array.isArray(data)) return data as Center[]
  }
  return []
}

export const BalbodhiniFormEntryPage = ({ defaultSessionNo, isLocked = false }: Props) => {
  const { regions, regionFromDistrictName } = useRegions()
  const [rows, setRows] = useState<Candidate[]>([])
  const [index, setIndex] = useState(0)
  const [form, setForm] = useState<Candidate>(() => emptyForm(defaultSessionNo))
  const [mode, setMode] = useState<'view' | 'new' | 'edit'>('view')
  const [centres, setCentres] = useState<Center[]>([])
  const [formCentreInfo, setFormCentreInfo] = useState<CentreResolve | null>(null)
  const [examCentreInfo, setExamCentreInfo] = useState<CentreResolve | null>(null)
  const [centreCount, setCentreCount] = useState(0)
  const [searchName, setSearchName] = useState('')
  const [nameSearchOpen, setNameSearchOpen] = useState(false)
  const [insertPreviousSrNo, setInsertPreviousSrNo] = useState<number | ''>('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [phoneticAssist, setPhoneticAssist] = useState<boolean>(() => {
    const stored = localStorage.getItem(PHONETIC_ASSIST_KEY)
    return stored == null ? true : stored === 'Y'
  })

  const currentUserId = localStorage.getItem(CURRENT_USER_ID_KEY)?.trim() ?? ''
  const { centreLimited, defaultCentre, filterOptions } = useCentreScope()
  const readOnly = isLocked || mode === 'view'
  const formFieldsRef = useRef<HTMLDivElement | null>(null)

  const onPhoneticAssistChange = (enabled: boolean) => {
    setPhoneticAssist(enabled)
    localStorage.setItem(PHONETIC_ASSIST_KEY, enabled ? 'Y' : 'N')
  }

  const loadRows = async (options?: { preserveNew?: boolean }) => {
    if (typeof defaultSessionNo !== 'number') {
      setRows([])
      return
    }
    setIsLoading(true)
    setError(null)
    try {
      const list = await balbodhiniApi.listCandidates()
      setRows(list)
      if (options?.preserveNew) return
      if (list.length > 0) {
        setIndex(0)
        setForm(list[0])
        setMode('view')
      } else {
        setForm(emptyForm(defaultSessionNo))
      }
    } catch (err) {
      setError(balbodhiniApi.messageFromError(err, 'Unable to load Balbodhini candidates.'))
      setRows([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadRows()
  }, [defaultSessionNo])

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
    void balbodhiniApi.countForCentre(centre)
      .then(setCentreCount)
      .catch(() => setCentreCount(0))
  }, [form.formCentre, rows])

  const centreOptions = useMemo(
    () => filterOptions(centres.slice().sort((a, b) => (a.centreNo ?? '').localeCompare(b.centreNo ?? ''))),
    [centres, filterOptions],
  )
  const centreFieldLocked = centreLimited && centreOptions.length <= 1

  const centreDisplayFromList = (centreNo: string): CentreResolve | null => {
    const code = centreNo.trim()
    if (!code) return null
    const centre = centres.find((item) => item.centreNo === code)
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

  // Keep Form/Exam Centre Name fields in sync when navigating rows or centres load.
  useEffect(() => {
    const formCode = form.formCentre?.trim() ?? ''
    const localHint = formCode ? centreDisplayFromList(formCode) : null
    setFormCentreInfo(localHint)
    if (!formCode) return
    void balbodhiniApi.resolveCentre(formCode)
      .then((raw) => {
        const resolved = mergeCentreRegion(
          normalizeCentreResolve(raw as unknown as Record<string, unknown>) as CentreResolve,
          localHint,
        )
        setFormCentreInfo(resolved)
        setForm((current) => (
          current.formCentre?.trim() === formCode
            ? { ...current, regionNo: resolved.regionNo ?? null }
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
    void balbodhiniApi.resolveCentre(examCode)
      .then((raw) => {
        setExamCentreInfo(normalizeCentreResolve(raw as unknown as Record<string, unknown>) as CentreResolve)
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
    setMode('view')
    setInsertPreviousSrNo('')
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
          (await balbodhiniApi.resolveCentre(code)) as unknown as Record<string, unknown>,
        ) as CentreResolve,
        local,
      )
      setFormCentreInfo(resolved)
      setForm((current) => ({
        ...current,
        formCentre: resolved.centreNo,
        regionNo: resolved.regionNo ?? null,
        examCentre: mode === 'new' || mode === 'edit' ? resolved.centreNo : current.examCentre,
      }))
      if (mode === 'new' || mode === 'edit') {
        setExamCentreInfo(resolved)
      }
    } catch (err) {
      // Local name already shown; only warn if centre was not in the list.
      if (!local) {
        setFormCentreInfo(null)
        setError(balbodhiniApi.messageFromError(err, 'Invalid form centre.'))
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
      const resolved = normalizeCentreResolve(
        (await balbodhiniApi.resolveCentre(code)) as unknown as Record<string, unknown>,
      ) as CentreResolve
      setExamCentreInfo(resolved)
      setForm((current) => ({ ...current, examCentre: resolved.centreNo }))
    } catch (err) {
      if (!local) {
        setExamCentreInfo(null)
        setError(balbodhiniApi.messageFromError(err, 'Invalid exam centre.'))
      }
    }
  }

  const onNew = () => {
    if (isLocked) return
    setMode('new')
    setInsertPreviousSrNo('')
    setForm((current) => {
      const preferred = centreLimited
        ? (defaultCentre || current.formCentre || '')
        : (current.formCentre ?? '')
      return {
        ...emptyForm(defaultSessionNo),
        formCentre: preferred,
        examCentre: preferred,
        regionNo: current.regionNo ?? null,
      }
    })
    setError(null)
    setSuccess(null)
  }

  const onEdit = () => {
    if (isLocked || !form.srNo) return
    setMode('edit')
    setInsertPreviousSrNo('')
    setError(null)
    setSuccess(null)
  }

  const onUndo = () => {
    if (rows[index]) {
      setForm(rows[index])
      setMode('view')
    } else {
      setForm(emptyForm(defaultSessionNo))
      setMode('view')
    }
    setInsertPreviousSrNo('')
    setError(null)
    setSuccess(null)
  }

  const buildPayload = (): CandidateWriteRequest => ({
    name: form.name?.trim() ?? '',
    gender: (form.gender ?? '').trim().toUpperCase(),
    formCentre: form.formCentre?.trim() ?? '',
    examCentre: form.examCentre?.trim() ?? '',
    userId: currentUserId || undefined,
  })

  const onSave = async () => {
    setError(null)
    setSuccess(null)
    if (typeof defaultSessionNo !== 'number') {
      setError('Session not selected.')
      return
    }

    const payload = buildPayload()
    if (!payload.name || !payload.formCentre || !payload.examCentre || !payload.gender) {
      setError('Name, gender, form centre, and exam centre are required.')
      return
    }

    if (!containsDevanagari(payload.name)) {
      setError('Name should be in Marathi (Devanagari). Use Marathi keyboard or turn on phonetic assist and press Space after each English word.')
      return
    }

    const stayInNew = mode === 'new'
    try {
      if (mode === 'new' && insertPreviousSrNo !== '') {
        const created = await balbodhiniApi.insertBetween(Number(insertPreviousSrNo), payload)
        setSuccess(`Inserted between records as Sr No ${created.srNo}. Ready for next.`)
      } else if (mode === 'new') {
        const created = await balbodhiniApi.createCandidate(payload)
        setSuccess(`Created Sr No ${created.srNo}. Ready for next.`)
      } else if (mode === 'edit' && form.srNo) {
        await balbodhiniApi.updateCandidate(form.srNo, payload)
        setSuccess(`Updated Sr No ${form.srNo}.`)
      }
      if (stayInNew) {
        await loadRows({ preserveNew: true })
        onNew()
        requestAnimationFrame(() => focusFormEntryName(formFieldsRef.current))
      } else {
        await loadRows()
      }
    } catch (err) {
      setError(balbodhiniApi.messageFromError(err, 'Unable to save candidate.'))
    }
  }

  const onDelete = async () => {
    if (isLocked || !form.srNo) return
    if (!window.confirm(`Delete Sr No ${form.srNo}?`)) return
    try {
      await balbodhiniApi.deleteCandidate(form.srNo)
      setSuccess('Candidate deleted.')
      await loadRows()
    } catch (err) {
      setError(balbodhiniApi.messageFromError(err, 'Unable to delete candidate.'))
    }
  }

  const onSearch = async () => {
    if (!searchName.trim()) return
    try {
      const matches = await balbodhiniApi.searchByName(searchName.trim())
      if (matches.length === 0) {
        setError('No matching name found.')
        return
      }
      setRows(matches)
      setIndex(0)
      setForm(matches[0])
      setMode('view')
      setSuccess(`Found ${matches.length} name match(es).`)
      setError(null)
    } catch (err) {
      setError(balbodhiniApi.messageFromError(err, 'Search failed.'))
    }
  }

  const { onKeyDownCapture } = useFormEntryShortcuts({
    canNew: !isLocked,
    canSave: !isLocked && mode !== 'view',
    canEdit: !isLocked && Boolean(form.srNo),
    canUndo: mode !== 'view',
    canDelete: !isLocked && Boolean(form.srNo),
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
      title="Examination Form Entry · बालबोधिनी"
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
              <FormEntryReadonlyMeta
                rollNo={form.rollNo}
                enteredBy={form.userId ?? currentUserId}
              />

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

              <FormEntryFieldRow label="Gender" required>
                <Box data-form-entry-field="gender">
                  <RadioGroup
                    row
                    value={(form.gender ?? '').toUpperCase()}
                    onChange={(e) => setForm((c) => ({ ...c, gender: e.target.value }))}
                  >
                    <FormControlLabel value="M" control={<Radio size="small" disabled={readOnly} />} label="Male" />
                    <FormControlLabel value="F" control={<Radio size="small" disabled={readOnly} />} label="Female" />
                  </RadioGroup>
                </Box>
              </FormEntryFieldRow>

              <FormEntryFieldRow label="Form Filled From Centre" required>
                <Box data-form-entry-field="formCentre">
                  <CentreSearchField
                    centres={centreOptions}
                    value={form.formCentre ?? ''}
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
                    value={form.examCentre ?? ''}
                    disabled={readOnly || centreFieldLocked}
                    allowEmpty={!centreLimited}
                    helperText=""
                    onChange={(centreNo) => void onExamCentreChange(centreNo)}
                  />
                </Box>
              </FormEntryFieldRow>

              <FormEntryAutoValue label="Region Name" value={regionDisplay} />

              <Box
                sx={{
                  pt: 0.25,
                  borderTop: '1px dashed',
                  borderColor: 'divider',
                }}
              >
                <FormEntryFieldRow label="Insert After Sr No">
                  <FormControl size="small" disabled={isLocked || mode !== 'new'} fullWidth data-form-entry-field="insertAfter">
                    <Select
                      displayEmpty
                      value={insertPreviousSrNo}
                      onChange={(e) => {
                        const next = e.target.value as number | ''
                        setInsertPreviousSrNo(next === '' ? '' : Number(next))
                      }}
                    >
                      <MenuItem value="">Append (srno + 3)</MenuItem>
                      {rows.map((row) => (
                        <MenuItem key={row.srNo} value={row.srNo}>{row.srNo} - {row.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </FormEntryFieldRow>
              </Box>
            </Box>

            <Stack
              direction="row"
              spacing={0.75}
              flexWrap="wrap"
              useFlexGap
              alignItems="center"
            >
              <Button size="small" disabled={isLocked} variant="contained" onClick={onNew}>New</Button>
              <Button size="small" disabled={isLocked || !form.srNo} variant="outlined" onClick={onEdit}>Update</Button>
              <Button size="small" disabled={isLocked || mode === 'view'} variant="contained" color="success" onClick={() => void onSave()}>Save</Button>
              <Button size="small" disabled={mode === 'view'} variant="outlined" onClick={onUndo}>Undo</Button>
              <Button size="small" disabled={isLocked || !form.srNo} color="error" variant="outlined" onClick={() => void onDelete()}>Delete</Button>
              <Box sx={{ flex: 1, minWidth: 8 }} />
              <Button size="small" disabled={rows.length === 0} onClick={() => showRow(0)}>First</Button>
              <Button size="small" disabled={rows.length === 0} onClick={() => showRow(index - 1)}>Prev</Button>
              <Button size="small" disabled={rows.length === 0} onClick={() => showRow(index + 1)}>Next</Button>
              <Button size="small" disabled={rows.length === 0} onClick={() => showRow(rows.length - 1)}>Last</Button>
              <Button size="small" variant="outlined" onClick={() => setNameSearchOpen(true)}>Search</Button>
              <Button size="small" variant="text" onClick={() => void loadRows()}>{isLoading ? 'Loading...' : 'Reload'}</Button>
              {rows.length > 0 ? (
                <Typography variant="caption" color="text.secondary" sx={{ ml: 0.5 }}>
                  Record {index + 1} of {rows.length}
                  {form.srNo ? ` · Sr No ${form.srNo}` : ''}
                </Typography>
              ) : null}
            </Stack>

            <FormEntryShortcutsHint />

            <CandidateSearchDialog
              open={nameSearchOpen}
              onClose={() => setNameSearchOpen(false)}
              phoneticAssist={phoneticAssist}
              onPhoneticAssistChange={onPhoneticAssistChange}
              searchByCentre={async (q) => await balbodhiniApi.searchByCentre(q)}
              searchByName={async (q) => await balbodhiniApi.searchByName(q)}
              searchByRoll={async (q) => await balbodhiniApi.searchByRoll(q)}
              getRowKey={(row) => String(row.srNo)}
              columns={[
                { id: 'name', label: 'Name', render: (r) => r.name || '-' },
                { id: 'srNo', label: 'Sr No', width: 80, render: (r) => r.srNo || '-' },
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
