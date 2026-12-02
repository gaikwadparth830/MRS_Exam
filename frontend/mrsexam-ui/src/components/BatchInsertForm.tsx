import { useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Stack,
  TextField,
} from '@mui/material'

import {
  CentersService,
  DistrictsService,
  RegionsService,
  type Center,
  type District,
  type Region,
} from '../api/generatedClient'
import { CentreSearchField } from './CentreSearchField'
import { MarathiNameField, MarathiPhoneticToggle } from './MarathiNameField'
import { marathiNameFieldSx, toAsciiDigits } from '../utils/marathiTransliterate'
import { PageFrame } from '../layout/PageFrame'

export type BatchInsertPayload = {
  centreCode: string
  regionNo: number
  startRollNo: number
  endRollNo: number
  startName?: string
  endName?: string
  userId?: string
}

export type CentreRegionResolve = {
  regionNo?: number | null
  regionName?: string | null
  centreName?: string | null
  city?: string | null
  display?: string | null
}

type Props = {
  defaultSessionNo?: number
  /** When result is generated, batch insert is blocked. */
  isLocked?: boolean
  resolveCentre: (centreNo: string) => Promise<CentreRegionResolve>
  batchInsert: (payload: BatchInsertPayload) => Promise<{ inserted: number }>
  messageFromError: (error: unknown, fallback: string) => string
  /** Optional Exit action (legacy closes form). Defaults to clear fields. */
  onExit?: () => void
}

const toList = <T,>(payload: unknown): T[] => {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object') {
    const data = (payload as Record<string, unknown>).data
    if (Array.isArray(data)) return data as T[]
  }
  return []
}

const centreNameDisplay = (resolved: CentreRegionResolve | null, centres: Center[], centreCode: string) => {
  if (resolved?.display?.trim()) return resolved.display.trim()
  const name = resolved?.centreName?.trim() || centres.find((c) => c.centreNo === centreCode)?.centreName?.trim() || ''
  const city = resolved?.city?.trim() || centres.find((c) => c.centreNo === centreCode)?.city?.trim() || ''
  if (name && city) return `${name}, ${city}`
  return name || city || ''
}

/**
 * Legacy frm_insertbatch UI:
 * session → centre code + name → region (disabled) → start roll/name → end roll/name → Insert / Exit
 * No exam dropdown (current exam workspace is used).
 */
export const BatchInsertForm = ({
  defaultSessionNo,
  isLocked = false,
  resolveCentre,
  batchInsert,
  messageFromError,
  onExit,
}: Props) => {
  const [centres, setCentres] = useState<Center[]>([])
  const [districts, setDistricts] = useState<District[]>([])
  const [regions, setRegions] = useState<Region[]>([])
  const [centreCode, setCentreCode] = useState('')
  const [centreResolved, setCentreResolved] = useState<CentreRegionResolve | null>(null)
  const [regionNo, setRegionNo] = useState<number | ''>('')
  const [regionName, setRegionName] = useState('')
  const [startRollNo, setStartRollNo] = useState('')
  const [endRollNo, setEndRollNo] = useState('')
  const [startName, setStartName] = useState('')
  const [endName, setEndName] = useState('')
  const [phoneticAssist, setPhoneticAssist] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    void Promise.all([
      CentersService.getApiCenters(),
      DistrictsService.getApiDistricts(),
      RegionsService.getApiRegions(),
    ])
      .then(([centresPayload, districtsPayload, regionsPayload]) => {
        setCentres(toList<Center>(centresPayload))
        setDistricts(toList<District>(districtsPayload))
        setRegions(toList<Region>(regionsPayload))
      })
      .catch(() => {
        setCentres([])
        setDistricts([])
        setRegions([])
      })
  }, [])

  const regionNameFor = (no: number | null | undefined, apiName?: string | null): string => {
    if (apiName?.trim()) return apiName.trim()
    if (no == null) return ''
    return regions.find((r) => r.regionNo === no)?.regionName?.trim() || ''
  }

  const applyRegion = (no: number | null | undefined, apiName?: string | null) => {
    if (no == null) {
      setRegionNo('')
      setRegionName('')
      return
    }
    setRegionNo(no)
    setRegionName(regionNameFor(no, apiName))
  }

  const regionFromCentreMaster = (code: string): number | null => {
    const centre =
      centres.find((c) => (c.centreNo ?? '').trim() === code.trim())
      ?? centres.find((c) => toAsciiDigits(c.centreNo ?? '').trim() === toAsciiDigits(code).trim())
    const districtName = centre?.districtName?.trim()
    if (!districtName) return null
    const district = districts.find(
      (d) => (d.districtName ?? '').trim().toLowerCase() === districtName.toLowerCase(),
    )
    return district?.regionNo ?? null
  }

  const resolveCentreWithFallback = async (code: string): Promise<CentreRegionResolve> => {
    try {
      return await resolveCentre(code)
    } catch (first) {
      const ascii = toAsciiDigits(code)
      if (ascii !== code) {
        return await resolveCentre(ascii)
      }
      throw first
    }
  }

  const centreName = useMemo(
    () => centreNameDisplay(centreResolved, centres, centreCode),
    [centreResolved, centres, centreCode],
  )

  // Fill region name if region no was set before regions master finished loading.
  useEffect(() => {
    if (regionNo === '' || regionName || regions.length === 0) return
    const name = regions.find((r) => r.regionNo === regionNo)?.regionName?.trim()
    if (name) setRegionName(name)
  }, [regionNo, regionName, regions])

  const regionDisplay = useMemo(() => {
    if (regionNo === '') return ''
    return regionName ? `${regionNo} · ${regionName}` : String(regionNo)
  }, [regionNo, regionName])

  const clearForm = () => {
    setCentreCode('')
    setCentreResolved(null)
    setRegionNo('')
    setRegionName('')
    setStartRollNo('')
    setEndRollNo('')
    setStartName('')
    setEndName('')
    setError(null)
    setSuccess(null)
  }

  const onCentreChange = (code: string) => {
    setCentreCode(code)
    setCentreResolved(null)
    setRegionNo('')
    setRegionName('')
    setError(null)
    setSuccess(null)
    if (!code.trim()) return

    // Immediate fallback from centre master → district → region (while API resolve runs).
    const localRegion = regionFromCentreMaster(code)
    if (localRegion != null) applyRegion(localRegion)

    void resolveCentreWithFallback(code.trim())
      .then((resolved) => {
        setCentreResolved(resolved)
        if (resolved.regionNo != null) {
          applyRegion(resolved.regionNo, resolved.regionName)
        } else if (localRegion == null) {
          applyRegion(regionFromCentreMaster(code))
        }
      })
      .catch(() => {
        setCentreResolved(null)
        if (localRegion == null) {
          applyRegion(regionFromCentreMaster(code))
        }
      })
  }

  const onSubmit = async () => {
    setError(null)
    setSuccess(null)
    if (isLocked) {
      setError('Result has been generated. Batch insert is locked.')
      return
    }
    if (typeof defaultSessionNo !== 'number') {
      setError('Select a default session first.')
      return
    }
    if (!centreCode.trim()) {
      setError('Centre code is required.')
      return
    }
    if (regionNo === '') {
      setError('Region could not be resolved from the centre.')
      return
    }
    const start = Number(startRollNo)
    const end = Number(endRollNo)
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      setError('Start rollno and end rollno are required.')
      return
    }
    if (end < start) {
      setError('End rollno must be greater than or equal to start rollno.')
      return
    }

    setIsSaving(true)
    try {
      const result = await batchInsert({
        centreCode: centreCode.trim(),
        regionNo: Number(regionNo),
        startRollNo: start,
        endRollNo: end,
        startName: startName.trim() || undefined,
        endName: endName.trim() || undefined,
        userId: localStorage.getItem('currentUserId') ?? undefined,
      })
      setSuccess(`Inserted ${result.inserted} record(s). Middle names stored as "-".`)
      setStartRollNo('')
      setEndRollNo('')
      setStartName('')
      setEndName('')
    } catch (err) {
      setError(messageFromError(err, 'Batch insert failed.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <PageFrame
      title='Batch Insert (name = "-")'
      description="Enter centre, then start/end roll and name. Region fills from centre and stays disabled."
    >
      <Card sx={{ maxWidth: 720 }}>
        <CardContent>
          <Stack spacing={2}>
            {isLocked ? (
              <Alert severity="warning">
                Result lock is ON — Batch Insert is disabled until a supervisor resets the result lock.
              </Alert>
            ) : null}
            {error ? <Alert severity="error">{error}</Alert> : null}
            {success ? <Alert severity="success">{success}</Alert> : null}

            <MarathiPhoneticToggle
              enabled={phoneticAssist}
              disabled={isSaving || isLocked}
              onChange={setPhoneticAssist}
            />

            <TextField
              size="small"
              label="Session"
              value={defaultSessionNo ?? ''}
              InputProps={{ readOnly: true }}
              sx={{ maxWidth: 200 }}
            />

            <Box
              sx={{
                display: 'grid',
                gap: 1.5,
                gridTemplateColumns: { xs: '1fr', sm: 'minmax(160px, 220px) 1fr' },
                alignItems: 'start',
              }}
            >
              <CentreSearchField
                label="Centre code"
                centres={centres}
                value={centreCode}
                onChange={onCentreChange}
                disabled={isSaving || isLocked}
              />
              <TextField
                size="small"
                label="Centre name"
                value={centreName}
                InputProps={{ readOnly: true }}
                fullWidth
                sx={marathiNameFieldSx}
              />
            </Box>

            <TextField
              size="small"
              label="Region"
              value={regionDisplay}
              InputProps={{ readOnly: true }}
              fullWidth
              sx={{ ...marathiNameFieldSx, maxWidth: 420 }}
              helperText={
                !centreCode
                  ? 'Select centre first'
                  : regionNo === ''
                    ? 'No region found for this centre'
                    : 'Auto-filled from centre'
              }
            />

            <Box
              sx={{
                display: 'grid',
                gap: 1.5,
                gridTemplateColumns: { xs: '1fr', sm: 'minmax(140px, 180px) 1fr' },
                alignItems: 'start',
              }}
            >
              <TextField
                size="small"
                label="Start rollno"
                type="number"
                value={startRollNo}
                onChange={(e) => setStartRollNo(e.target.value)}
                disabled={isSaving || isLocked}
              />
              <MarathiNameField
                label="Start name"
                value={startName}
                required={false}
                phoneticAssist={phoneticAssist}
                showAssistControls={false}
                disabled={isSaving || isLocked}
                onChange={setStartName}
                helperText=""
              />
            </Box>

            <Box
              sx={{
                display: 'grid',
                gap: 1.5,
                gridTemplateColumns: { xs: '1fr', sm: 'minmax(140px, 180px) 1fr' },
                alignItems: 'start',
              }}
            >
              <TextField
                size="small"
                label="End rollno"
                type="number"
                value={endRollNo}
                onChange={(e) => setEndRollNo(e.target.value)}
                disabled={isSaving || isLocked}
              />
              <MarathiNameField
                label="End name"
                value={endName}
                required={false}
                phoneticAssist={phoneticAssist}
                showAssistControls={false}
                disabled={isSaving || isLocked}
                onChange={setEndName}
                helperText=""
              />
            </Box>

            <Stack direction="row" spacing={1.5} sx={{ pt: 1 }}>
              <Button variant="contained" onClick={() => void onSubmit()} disabled={isSaving || isLocked}>
                {isSaving ? 'Inserting…' : 'Insert'}
              </Button>
              <Button
                variant="outlined"
                disabled={isSaving}
                onClick={() => {
                  if (onExit) onExit()
                  else clearForm()
                }}
              >
                Exit
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </PageFrame>
  )
}
