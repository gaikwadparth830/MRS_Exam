import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material'

import { CentreSearchField } from './CentreSearchField'
import { FormEntryFieldRow } from './FormEntryFieldRow'
import { CentersService, type Center } from '../api/generatedClient'

export type DashNameRow = {
  /** Stable row id for checkbox selection */
  key: string
  srNo?: number | null
  rollNo?: number | null
  regionNo?: number | null
  name?: string | null
  formCentre?: string | null
  examCentre?: string | null
  result?: string | null
}

type Props = {
  isLocked?: boolean
  /** Prefill from Batch Insert centre field when present */
  preferredCentre?: string
  listDashNames: (formCentre?: string) => Promise<DashNameRow[]>
  deleteSelected: (rows: DashNameRow[]) => Promise<{ deleted: number; skipped?: number }>
  messageFromError: (error: unknown, fallback: string) => string
}

const toList = <T,>(payload: unknown): T[] => {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object') {
    const data = (payload as Record<string, unknown>).data
    if (Array.isArray(data)) return data as T[]
  }
  return []
}

/**
 * Supervisor tool: list Batch Insert placeholders (name = "-"), multi-select, delete.
 */
export const DashNameCleanupPanel = ({
  isLocked = false,
  preferredCentre,
  listDashNames,
  deleteSelected,
  messageFromError,
}: Props) => {
  const [centres, setCentres] = useState<Center[]>([])
  const [formCentre, setFormCentre] = useState(preferredCentre?.trim() ?? '')
  const [rows, setRows] = useState<DashNameRow[]>([])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    void CentersService.getApiCenters()
      .then((payload) => setCentres(toList<Center>(payload)))
      .catch(() => setCentres([]))
  }, [])

  useEffect(() => {
    if (preferredCentre?.trim()) setFormCentre(preferredCentre.trim())
  }, [preferredCentre])

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    setSuccess(null)
    try {
      const list = await listDashNames(formCentre.trim() || undefined)
      setRows(list)
      setSelected(new Set())
      if (list.length === 0) setSuccess('No dash-name (-) records found for this filter.')
    } catch (err) {
      setRows([])
      setSelected(new Set())
      setError(messageFromError(err, 'Unable to load dash-name records.'))
    } finally {
      setIsLoading(false)
    }
  }, [formCentre, listDashNames, messageFromError])

  const allKeys = useMemo(() => rows.map((r) => r.key), [rows])
  const allSelected = allKeys.length > 0 && allKeys.every((k) => selected.has(k))
  const someSelected = selected.size > 0 && !allSelected

  const toggleAll = () => {
    if (allSelected) setSelected(new Set())
    else setSelected(new Set(allKeys))
  }

  const toggleOne = (key: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const onDelete = async () => {
    setError(null)
    setSuccess(null)
    if (isLocked) {
      setError('Result lock is ON. Delete is disabled until the lock is reset.')
      return
    }
    const picked = rows.filter((r) => selected.has(r.key))
    if (picked.length === 0) {
      setError('Select at least one record.')
      return
    }
    if (!window.confirm(`Delete ${picked.length} selected dash-name (-) record(s)?`)) return

    setIsDeleting(true)
    try {
      const result = await deleteSelected(picked)
      const skipped = result.skipped ?? 0
      setSuccess(
        skipped > 0
          ? `Deleted ${result.deleted}. Skipped ${skipped} (already have result).`
          : `Deleted ${result.deleted} record(s).`,
      )
      await load()
    } catch (err) {
      setError(messageFromError(err, 'Delete failed.'))
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Box
      sx={{
        mt: 0.5,
        p: { xs: 1, md: 1.25 },
        borderRadius: 1.5,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: (theme) =>
          theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(11, 79, 108, 0.03)',
      }}
    >
      <Stack spacing={1.1}>
        <Typography variant="subtitle2" fontWeight={700}>
          Remove dash-name (-) records
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Lists Batch Insert placeholders (name = &quot;-&quot;). Tick rows and delete selected. Real names are not shown.
        </Typography>

        {error ? <Alert severity="error" sx={{ py: 0.25 }}>{error}</Alert> : null}
        {success ? <Alert severity="success" sx={{ py: 0.25 }}>{success}</Alert> : null}

        <FormEntryFieldRow label="Filter centre">
          <CentreSearchField
            centres={centres}
            value={formCentre}
            allowEmpty
            helperText="Leave empty to list all centres in this session."
            onChange={setFormCentre}
          />
        </FormEntryFieldRow>

        <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap alignItems="center">
          <Button size="small" variant="outlined" onClick={() => void load()} disabled={isLoading || isDeleting}>
            {isLoading ? 'Loading…' : 'Load dash names'}
          </Button>
          <Button
            size="small"
            color="error"
            variant="contained"
            disabled={isLocked || isDeleting || selected.size === 0}
            onClick={() => void onDelete()}
          >
            {isDeleting ? 'Deleting…' : `Delete selected (${selected.size})`}
          </Button>
          {isLocked ? (
            <Typography variant="caption" color="warning.main">
              Result lock ON
            </Typography>
          ) : null}
        </Stack>

        {rows.length > 0 ? (
          <TableContainer sx={{ maxHeight: 360, border: '1px solid', borderColor: 'divider', borderRadius: 1 }}>
            <Table size="small" stickyHeader>
              <TableHead>
                <TableRow>
                  <TableCell padding="checkbox">
                    <Checkbox
                      size="small"
                      checked={allSelected}
                      indeterminate={someSelected}
                      onChange={toggleAll}
                      disabled={isDeleting}
                    />
                  </TableCell>
                  <TableCell>Sr No</TableCell>
                  <TableCell>Roll</TableCell>
                  <TableCell>Region</TableCell>
                  <TableCell>Centre</TableCell>
                  <TableCell>Name</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.key} hover selected={selected.has(row.key)}>
                    <TableCell padding="checkbox">
                      <Checkbox
                        size="small"
                        checked={selected.has(row.key)}
                        onChange={() => toggleOne(row.key)}
                        disabled={isDeleting || Boolean(row.result?.trim())}
                      />
                    </TableCell>
                    <TableCell>{row.srNo ?? '—'}</TableCell>
                    <TableCell>{row.rollNo ?? '—'}</TableCell>
                    <TableCell>{row.regionNo ?? '—'}</TableCell>
                    <TableCell>{row.formCentre ?? '—'}</TableCell>
                    <TableCell>{row.name ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        ) : null}
      </Stack>
    </Box>
  )
}
