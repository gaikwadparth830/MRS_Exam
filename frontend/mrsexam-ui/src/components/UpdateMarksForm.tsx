import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material'

import { RegionsService, type Region } from '../api/generatedClient'
import { PageFrame } from '../layout/PageFrame'
import { marathiNameFieldSx } from '../utils/marathiTransliterate'

export type MarkFieldKey =
  | 'paper1'
  | 'paper2'
  | 'paper3'
  | 'paper4'
  | 'paper5'
  | 'paper6'
  | 'paper7'
  | 'paper8'
  | 'oralMarks'
  | 'regLang'

export type MarkFieldDef = {
  key: MarkFieldKey
  label: string
  /** Maps API response property (e.g. marks1) */
  responseKey: string
}

export type CorrectionRecord = {
  rollNo?: number | null
  regionNo?: number | null
  name?: string | null
  totMarks?: number | null
  grade?: string | null
  result?: string | null
  specialRank?: string | null
  [key: string]: unknown
}

export type CorrectionSaveResult = {
  message?: string
  clearedRegion?: boolean
  clearedSession?: boolean
}

type Props = {
  examLabel: string
  requiresRegion?: boolean
  fields: MarkFieldDef[]
  /** Papers that sum into total (exclude oral/regLang typically). */
  totalFromKeys?: MarkFieldKey[]
  getCorrection: (args: { regionNo?: number; rollNo: number }) => Promise<CorrectionRecord>
  saveCorrection: (body: Record<string, string | number>) => Promise<CorrectionSaveResult>
  messageFromError: (error: unknown, fallback: string) => string
}

const toList = <T,>(payload: unknown): T[] => (Array.isArray(payload) ? payload as T[] : [])

const markValue = (raw: string): number => {
  const v = raw.trim().toUpperCase()
  if (!v || v === 'A') return 0
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

const emptyMarks = (fields: MarkFieldDef[]): Record<MarkFieldKey, string> => {
  const next = {} as Record<MarkFieldKey, string>
  for (const field of fields) next[field.key] = ''
  return next
}

/**
 * Legacy Supervisor → Update Marks (Frm_RegenResult).
 * Load a resulted candidate, edit papers, save (clears result; region-wide if ranked).
 */
export const UpdateMarksForm = ({
  examLabel,
  requiresRegion = true,
  fields,
  totalFromKeys,
  getCorrection,
  saveCorrection,
  messageFromError,
}: Props) => {
  const [regions, setRegions] = useState<Region[]>([])
  const [regionNo, setRegionNo] = useState<number | ''>('')
  const [rollNo, setRollNo] = useState('')
  const [marks, setMarks] = useState<Record<MarkFieldKey, string>>(() => emptyMarks(fields))
  const [record, setRecord] = useState<CorrectionRecord | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let mounted = true
    if (!requiresRegion) return () => { mounted = false }
    void RegionsService.getApiRegions()
      .then((payload) => { if (mounted) setRegions(toList<Region>(payload)) })
      .catch(() => { if (mounted) setRegions([]) })
    return () => { mounted = false }
  }, [requiresRegion])

  const computedTotal = useMemo(() => {
    const keys = totalFromKeys ?? fields.map((f) => f.key).filter((k) => k.startsWith('paper'))
    return keys.reduce((sum, key) => sum + markValue(marks[key] ?? ''), 0)
  }, [fields, marks, totalFromKeys])

  const onDisplay = async () => {
    setError(null)
    setSuccess(null)
    const roll = Number(rollNo)
    if (!Number.isFinite(roll) || roll <= 0) {
      setError('Enter a valid roll number.')
      return
    }
    if (requiresRegion && (regionNo === '' || regionNo <= 0)) {
      setError('Select region.')
      return
    }

    setLoading(true)
    setRecord(null)
    try {
      const data = await getCorrection({
        regionNo: requiresRegion ? Number(regionNo) : undefined,
        rollNo: roll,
      })
      setRecord(data)
      const next = emptyMarks(fields)
      for (const field of fields) {
        const raw = data[field.responseKey]
        next[field.key] = raw == null ? '' : String(raw)
      }
      setMarks(next)
    } catch (err) {
      setError(messageFromError(err, 'Candidate with result not found for this roll/region.'))
    } finally {
      setLoading(false)
    }
  }

  const onSave = async () => {
    setError(null)
    setSuccess(null)
    if (!record) {
      setError('Display a candidate first.')
      return
    }
    const roll = Number(record.rollNo ?? rollNo)
    if (!Number.isFinite(roll) || roll <= 0) {
      setError('Invalid roll number.')
      return
    }

    const body: Record<string, string | number> = { rollNo: roll }
    if (requiresRegion) {
      body.regionNo = Number(record.regionNo ?? regionNo)
    }
    for (const field of fields) {
      body[field.key] = (marks[field.key] ?? '').trim()
    }

    setSaving(true)
    try {
      const result = await saveCorrection(body)
      setSuccess(result.message ?? 'Marks updated. Candidate result cleared.')
      setRecord(null)
      setMarks(emptyMarks(fields))
    } catch (err) {
      setError(messageFromError(err, 'Unable to save mark correction.'))
    } finally {
      setSaving(false)
    }
  }

  const onClear = () => {
    setError(null)
    setSuccess(null)
    setRecord(null)
    setMarks(emptyMarks(fields))
  }

  return (
    <PageFrame
      title="Update Marks"
      description={`Supervisor — correct ${examLabel} marks after result (legacy Frm_RegenResult). Clears grade/result/rank; if special rank exists, clears the whole region.`}
    >
      <Card>
        <CardContent>
          <Stack spacing={2}>
            {error ? <Alert severity="error">{error}</Alert> : null}
            {success ? <Alert severity="success">{success}</Alert> : null}

            <Box
              sx={{
                display: 'grid',
                gap: 2,
                gridTemplateColumns: { xs: '1fr', md: 'repeat(3, minmax(0, 1fr))' },
              }}
            >
              {requiresRegion ? (
                <FormControl size="small" fullWidth>
                  <InputLabel id="update-marks-region">Region *</InputLabel>
                  <Select
                    labelId="update-marks-region"
                    label="Region *"
                    value={regionNo}
                    onChange={(e) => {
                      const next = e.target.value as number | ''
                      setRegionNo(next === '' ? '' : Number(next))
                      onClear()
                    }}
                  >
                    <MenuItem value="">Select region</MenuItem>
                    {regions.map((region) => (
                      <MenuItem key={region.regionNo} value={region.regionNo}>
                        {region.regionNo}{region.regionName ? ` · ${region.regionName}` : ''}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              ) : null}

              <TextField
                size="small"
                label="Roll No *"
                value={rollNo}
                onChange={(e) => {
                  setRollNo(e.target.value)
                  if (record) onClear()
                }}
              />

              <Stack direction="row" spacing={1} alignItems="center">
                <Button variant="contained" onClick={() => void onDisplay()} disabled={loading}>
                  {loading ? 'Loading…' : 'Display'}
                </Button>
                <Button variant="outlined" onClick={onClear} disabled={loading || saving}>
                  Clear
                </Button>
              </Stack>
            </Box>

            {record ? (
              <>
                <Stack spacing={0.5}>
                  <Typography variant="subtitle2">
                    Name:{' '}
                    <Box component="span" sx={marathiNameFieldSx['& .MuiInputBase-input']}>
                      {record.name ?? '—'}
                    </Box>
                  </Typography>
                  <Typography variant="body2">
                    Result: {record.result ?? '—'} · Grade: {record.grade ?? '—'}
                    {record.specialRank ? ` · Special rank: ${record.specialRank}` : ''}
                  </Typography>
                  {record.specialRank ? (
                    <Alert severity="warning">
                      This candidate has a special rank. Saving will clear results for the entire region/session — regenerate after save.
                    </Alert>
                  ) : null}
                </Stack>

                <Box
                  sx={{
                    display: 'grid',
                    gap: 2,
                    gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, minmax(0, 1fr))' },
                  }}
                >
                  {fields.map((field) => (
                    <TextField
                      key={field.key}
                      size="small"
                      label={field.label}
                      value={marks[field.key] ?? ''}
                      onChange={(e) => setMarks((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      helperText="0–100 or A"
                    />
                  ))}
                  <TextField
                    size="small"
                    label="Total"
                    value={computedTotal}
                    InputProps={{ readOnly: true }}
                  />
                </Box>

                <Button
                  variant="contained"
                  color="warning"
                  onClick={() => void onSave()}
                  disabled={saving}
                  sx={{ alignSelf: 'flex-start' }}
                >
                  {saving ? 'Saving…' : 'Save'}
                </Button>
              </>
            ) : null}
          </Stack>
        </CardContent>
      </Card>
    </PageFrame>
  )
}
