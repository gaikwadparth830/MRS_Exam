import { useEffect, useMemo, useState } from 'react'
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

import { panditApi } from '../../api/pandit/client'
import { CentersService, type Center } from '../../api/generatedClient'
import { CentreSearchField } from '../../components/CentreSearchField'
import { FormEntryFieldRow } from '../../components/FormEntryFieldRow'
import { MarathiNameField, MarathiPhoneticToggle } from '../../components/MarathiNameField'
import { marathiNameFieldSx } from '../../utils/marathiTransliterate'
import { DashNameCleanupPanel } from '../../components/DashNameCleanupPanel'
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

/** Pandit has no region on batch insert — same dense full-width layout otherwise. */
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
      dense
      title='Batch Insert (name = "-")'
      actions={(
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
          <Chip size="small" label={`Session ${defaultSessionNo ?? '-'}`} color="primary" variant="outlined" />
          {isLocked ? <Chip size="small" label="Result lock ON" color="warning" /> : null}
          <MarathiPhoneticToggle
            enabled={phoneticAssist}
            disabled={isSaving || isLocked}
            onChange={setPhoneticAssist}
          />
        </Stack>
      )}
    >
      <Card
        sx={{
          width: '100%',
          border: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <CardContent sx={{ p: { xs: 1.25, md: 1.5 }, '&:last-child': { pb: { xs: 1.25, md: 1.5 } } }}>
          <Stack spacing={1.25}>
            {isLocked ? (
              <Alert severity="warning" sx={{ py: 0.25 }}>
                Result lock is ON — Batch Insert is disabled until a supervisor resets the result lock.
              </Alert>
            ) : null}
            {error ? <Alert severity="error" sx={{ py: 0.25 }}>{error}</Alert> : null}
            {success ? <Alert severity="success" sx={{ py: 0.25 }}>{success}</Alert> : null}

            <Box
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
              <FormEntryFieldRow label="Session">
                <TextField
                  size="small"
                  value={defaultSessionNo ?? ''}
                  InputProps={{ readOnly: true }}
                  fullWidth
                  sx={{ maxWidth: { sm: 220 } }}
                />
              </FormEntryFieldRow>

              <FormEntryFieldRow label="Centre" required>
                <Box
                  sx={{
                    display: 'grid',
                    gap: 1.25,
                    gridTemplateColumns: { xs: '1fr', sm: 'minmax(180px, 240px) minmax(0, 1fr)' },
                    alignItems: 'start',
                  }}
                >
                  <CentreSearchField
                    label="Centre code"
                    centres={centres}
                    value={centreCode}
                    onChange={setCentreCode}
                    disabled={isSaving || isLocked}
                    helperText=""
                  />
                  <TextField
                    size="small"
                    label="Centre name"
                    value={centreName}
                    placeholder="—"
                    InputProps={{ readOnly: true }}
                    InputLabelProps={{ shrink: true }}
                    fullWidth
                    sx={marathiNameFieldSx}
                  />
                </Box>
              </FormEntryFieldRow>

              <Box
                sx={{
                  display: 'grid',
                  gap: 1.1,
                  pt: 0.25,
                  borderTop: '1px dashed',
                  borderColor: 'divider',
                }}
              >
                <FormEntryFieldRow label="Start" required>
                  <Box
                    sx={{
                      display: 'grid',
                      gap: 1.25,
                      gridTemplateColumns: { xs: '1fr', sm: 'minmax(140px, 180px) minmax(0, 1fr)' },
                      alignItems: 'start',
                    }}
                  >
                    <TextField
                      size="small"
                      label="Roll no"
                      type="number"
                      value={startRollNo}
                      onChange={(e) => setStartRollNo(e.target.value)}
                      disabled={isSaving || isLocked}
                      InputLabelProps={{ shrink: true }}
                      fullWidth
                    />
                    <MarathiNameField
                      label="Name"
                      value={startName}
                      required={false}
                      phoneticAssist={phoneticAssist}
                      showAssistControls={false}
                      disabled={isSaving || isLocked}
                      onChange={setStartName}
                      helperText=""
                    />
                  </Box>
                </FormEntryFieldRow>
                <FormEntryFieldRow label="End" required>
                  <Box
                    sx={{
                      display: 'grid',
                      gap: 1.25,
                      gridTemplateColumns: { xs: '1fr', sm: 'minmax(140px, 180px) minmax(0, 1fr)' },
                      alignItems: 'start',
                    }}
                  >
                    <TextField
                      size="small"
                      label="Roll no"
                      type="number"
                      value={endRollNo}
                      onChange={(e) => setEndRollNo(e.target.value)}
                      disabled={isSaving || isLocked}
                      InputLabelProps={{ shrink: true }}
                      fullWidth
                    />
                    <MarathiNameField
                      label="Name"
                      value={endName}
                      required={false}
                      phoneticAssist={phoneticAssist}
                      showAssistControls={false}
                      disabled={isSaving || isLocked}
                      onChange={setEndName}
                      helperText=""
                    />
                  </Box>
                </FormEntryFieldRow>
              </Box>

              <Typography variant="caption" color="text.secondary">
                Middle names for rolls between start and end are stored as &quot;-&quot;.
              </Typography>
            </Box>

            <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap alignItems="center">
              <Button size="small" variant="contained" disabled={isSaving || isLocked} onClick={() => void onSubmit()}>
                {isSaving ? 'Inserting…' : 'Insert'}
              </Button>
              <Button size="small" variant="outlined" disabled={isSaving} onClick={clearForm}>
                Exit
              </Button>
            </Stack>

            <DashNameCleanupPanel
              isLocked={isLocked}
              preferredCentre={centreCode}
              listDashNames={(formCentre) => panditApi.listDashNames(formCentre)}
              deleteSelected={(rows) => panditApi.deleteDashNames(rows)}
              messageFromError={panditApi.messageFromError}
            />
          </Stack>
        </CardContent>
      </Card>
    </PageFrame>
  )
}
