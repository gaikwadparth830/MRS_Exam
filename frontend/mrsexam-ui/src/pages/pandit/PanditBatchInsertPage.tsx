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

import { panditApi } from '../../api/pandit/client'
import { CentersService, type Center } from '../../api/generatedClient'
import { CentreSearchField } from '../../components/CentreSearchField'
import { MarathiNameField, MarathiPhoneticToggle } from '../../components/MarathiNameField'
import { marathiNameFieldSx } from '../../utils/marathiTransliterate'
import { PageFrame } from '../../layout/PageFrame'

type Props = {
  defaultSessionNo?: number
  isLocked?: boolean
}

const toList = <T,>(payload: unknown): T[] => {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object') {
    const data = (payload as Record<string, unknown>).data
    if (Array.isArray(data)) return data as T[]
  }
  return []
}

/** Pandit has no region on batch insert — same legacy layout otherwise (no exam field). */
export const PanditBatchInsertPage = ({ defaultSessionNo, isLocked = false }: Props) => {
  const [centres, setCentres] = useState<Center[]>([])
  const [centreCode, setCentreCode] = useState('')
  const [startRollNo, setStartRollNo] = useState('')
  const [endRollNo, setEndRollNo] = useState('')
  const [startName, setStartName] = useState('')
  const [endName, setEndName] = useState('')
  const [phoneticAssist, setPhoneticAssist] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    void CentersService.getApiCenters()
      .then((payload) => setCentres(toList<Center>(payload)))
      .catch(() => setCentres([]))
  }, [])

  const centreName = useMemo(() => {
    const centre = centres.find((c) => c.centreNo === centreCode)
    const name = centre?.centreName?.trim() || ''
    const city = centre?.city?.trim() || ''
    if (name && city) return `${name}, ${city}`
    return name || city || ''
  }, [centres, centreCode])

  const clearForm = () => {
    setCentreCode('')
    setStartRollNo('')
    setEndRollNo('')
    setStartName('')
    setEndName('')
    setError(null)
    setSuccess(null)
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
    if (!centreCode || !startRollNo || !endRollNo) {
      setError('Centre code, start rollno and end rollno are required.')
      return
    }
    const start = Number(startRollNo)
    const end = Number(endRollNo)
    if (end < start) {
      setError('End rollno must be greater than or equal to start rollno.')
      return
    }
    setIsSaving(true)
    try {
      const result = await panditApi.batchInsert({
        centreCode,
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
      setError(panditApi.messageFromError(err, 'Batch insert failed.'))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <PageFrame
      title='Batch Insert (name = "-")'
      description="Enter centre, then start/end roll and name. No exam field — current Pandit workspace is used."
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

            <MarathiPhoneticToggle enabled={phoneticAssist} disabled={isSaving || isLocked} onChange={setPhoneticAssist} />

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
                onChange={setCentreCode}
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
              <Button variant="contained" disabled={isSaving || isLocked} onClick={() => void onSubmit()}>
                {isSaving ? 'Inserting…' : 'Insert'}
              </Button>
              <Button variant="outlined" disabled={isSaving} onClick={clearForm}>
                Exit
              </Button>
            </Stack>
          </Stack>
        </CardContent>
      </Card>
    </PageFrame>
  )
}
