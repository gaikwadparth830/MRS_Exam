import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { MarathiNameField, MarathiPhoneticToggle } from './MarathiNameField'
import { marathiNameFieldSx } from '../utils/marathiTransliterate'

export type CandidateSearchMode = 'centre' | 'name' | 'roll'

export type CandidateSearchColumn<T> = {
  id: string
  label: string
  width?: number | string
  align?: 'left' | 'right' | 'center'
  render: (row: T) => ReactNode
}

type Props<T> = {
  open: boolean
  onClose: () => void
  title?: string
  phoneticAssist: boolean
  onPhoneticAssistChange?: (enabled: boolean) => void
  searchByCentre: (centreNo: string) => Promise<T[]>
  searchByName: (name: string) => Promise<T[]>
  searchByRoll: (rollNo: string) => Promise<T[]>
  getRowKey: (row: T) => string
  columns: Array<CandidateSearchColumn<T>>
  onSelect: (row: T) => void
  debounceMs?: number
}

const MODE_LABEL: Record<CandidateSearchMode, string> = {
  centre: 'Enter Centre No.',
  name: 'Enter Name',
  roll: 'Enter Roll No.',
}

const minCharsFor = (mode: CandidateSearchMode) => (mode === 'name' ? 2 : 1)

/**
 * Legacy Frm_Search — Search On: Centre No / Name / Roll No.
 */
export function CandidateSearchDialog<T>({
  open,
  onClose,
  title = 'Search Form',
  phoneticAssist,
  onPhoneticAssistChange,
  searchByCentre,
  searchByName,
  searchByRoll,
  getRowKey,
  columns,
  onSelect,
  debounceMs = 350,
}: Props<T>) {
  const [mode, setMode] = useState<CandidateSearchMode>('roll')
  const [query, setQuery] = useState('')
  const [rows, setRows] = useState<T[]>([])
  const [activeIndex, setActiveIndex] = useState(0)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [searched, setSearched] = useState(false)
  const requestIdRef = useRef(0)
  const listRef = useRef<HTMLDivElement | null>(null)
  const searchByCentreRef = useRef(searchByCentre)
  const searchByNameRef = useRef(searchByName)
  const searchByRollRef = useRef(searchByRoll)
  searchByCentreRef.current = searchByCentre
  searchByNameRef.current = searchByName
  searchByRollRef.current = searchByRoll

  useEffect(() => {
    if (!open) return
    setMode('roll')
    setQuery('')
    setRows([])
    setActiveIndex(0)
    setError(null)
    setSearched(false)
    setLoading(false)
  }, [open])

  const runSearch = async (nextMode: CandidateSearchMode, nextQuery: string) => {
    const trimmed = nextQuery.trim()
    const minChars = minCharsFor(nextMode)
    if (trimmed.length < minChars) {
      setRows([])
      setSearched(false)
      setLoading(false)
      setError(null)
      return
    }

    const requestId = ++requestIdRef.current
    setLoading(true)
    setError(null)
    try {
      const matches =
        nextMode === 'centre'
          ? await searchByCentreRef.current(trimmed)
          : nextMode === 'roll'
            ? await searchByRollRef.current(trimmed)
            : await searchByNameRef.current(trimmed)
      if (requestId !== requestIdRef.current) return
      setRows(matches)
      setActiveIndex(0)
      setSearched(true)
    } catch (err) {
      if (requestId !== requestIdRef.current) return
      setRows([])
      setSearched(true)
      setError(err instanceof Error ? err.message : 'Search failed.')
    } finally {
      if (requestId === requestIdRef.current) setLoading(false)
    }
  }

  useEffect(() => {
    if (!open) return
    const trimmed = query.trim()
    const minChars = minCharsFor(mode)
    if (trimmed.length < minChars) {
      setRows([])
      setSearched(false)
      setLoading(false)
      setError(null)
      return
    }

    const timer = window.setTimeout(() => {
      void runSearch(mode, query)
    }, debounceMs)

    return () => window.clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentional debounce on query/mode only
  }, [query, mode, open, debounceMs])

  useEffect(() => {
    if (!open || rows.length === 0) return
    const el = listRef.current?.querySelector<HTMLElement>(`[data-search-row="${activeIndex}"]`)
    el?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open, rows.length])

  const statusText = useMemo(() => {
    if (loading) return 'Searching…'
    if (!searched) {
      if (mode === 'name') return 'Type at least 2 characters. Matches appear as you type.'
      if (mode === 'centre') return 'Enter form centre code (e.g. पु/001).'
      return 'Enter roll number.'
    }
    if (rows.length === 0) return `No matches for “${query.trim()}”.`
    return `${rows.length} match${rows.length === 1 ? '' : 'es'} — click a row or press Find.`
  }, [loading, searched, rows.length, query, mode])

  const selectRow = (row: T) => {
    onSelect(row)
    onClose()
  }

  const onFind = () => {
    if (rows.length > 0 && !loading) {
      selectRow(rows[activeIndex] ?? rows[0])
      return
    }
    void runSearch(mode, query)
  }

  const onKeyDownCapture = (event: React.KeyboardEvent) => {
    if (!open) return
    if (event.key === 'Enter' && (event.ctrlKey || mode !== 'name')) {
      event.preventDefault()
      onFind()
      return
    }
    if (rows.length === 0) return
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setActiveIndex((i) => Math.min(i + 1, rows.length - 1))
      return
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActiveIndex((i) => Math.max(i - 1, 0))
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="md"
      onKeyDownCapture={onKeyDownCapture}
    >
      <DialogTitle>{title}</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            alignItems={{ xs: 'stretch', sm: 'flex-start' }}
          >
            <FormControl component="fieldset" sx={{ minWidth: 160 }}>
              <FormLabel component="legend">Search On</FormLabel>
              <RadioGroup
                value={mode}
                onChange={(_, value) => {
                  setMode(value as CandidateSearchMode)
                  setQuery('')
                  setRows([])
                  setSearched(false)
                  setError(null)
                }}
              >
                <FormControlLabel value="centre" control={<Radio size="small" />} label="Centre No" />
                <FormControlLabel value="name" control={<Radio size="small" />} label="Name" />
                <FormControlLabel value="roll" control={<Radio size="small" />} label="Roll No." />
              </RadioGroup>
            </FormControl>

            <Box sx={{ flex: 1, minWidth: 0 }}>
              {mode === 'name' ? (
                <>
                  {onPhoneticAssistChange ? (
                    <MarathiPhoneticToggle
                      enabled={phoneticAssist}
                      onChange={onPhoneticAssistChange}
                    />
                  ) : null}
                  <MarathiNameField
                    label={MODE_LABEL.name}
                    value={query}
                    required={false}
                    phoneticAssist={phoneticAssist}
                    showAssistControls={false}
                    onChange={setQuery}
                    helperText={
                      phoneticAssist
                        ? 'Type English (gaikwad), press Space to convert.'
                        : 'Type Marathi name.'
                    }
                  />
                </>
              ) : (
                <TextField
                  fullWidth
                  size="small"
                  label={MODE_LABEL[mode]}
                  value={query}
                  autoFocus
                  onChange={(e) => setQuery(e.target.value)}
                  inputProps={{ inputMode: mode === 'roll' ? 'numeric' : 'text' }}
                />
              )}
            </Box>
          </Stack>

          <Stack direction="row" spacing={1} alignItems="center">
            {loading ? <CircularProgress size={16} /> : null}
            <Typography variant="body2" color="text.secondary">
              {statusText}
            </Typography>
          </Stack>

          {error ? <Alert severity="error">{error}</Alert> : null}

          {rows.length > 0 ? (
            <Box
              ref={listRef}
              sx={{
                maxHeight: 360,
                overflow: 'auto',
                border: '1px solid',
                borderColor: 'divider',
                borderRadius: 1.5,
              }}
            >
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    {columns.map((col) => (
                      <TableCell
                        key={col.id}
                        align={col.align ?? 'left'}
                        sx={{ width: col.width, fontWeight: 700, bgcolor: '#f4f8fb' }}
                      >
                        {col.label}
                      </TableCell>
                    ))}
                    <TableCell sx={{ width: 88, fontWeight: 700, bgcolor: '#f4f8fb' }} />
                  </TableRow>
                </TableHead>
                <TableBody>
                  {rows.map((row, index) => {
                    const selected = index === activeIndex
                    return (
                      <TableRow
                        key={getRowKey(row)}
                        hover
                        selected={selected}
                        data-search-row={index}
                        onClick={() => selectRow(row)}
                        onMouseEnter={() => setActiveIndex(index)}
                        sx={{
                          cursor: 'pointer',
                          bgcolor: selected ? 'rgba(11, 79, 108, 0.08)' : undefined,
                        }}
                      >
                        {columns.map((col) => (
                          <TableCell
                            key={col.id}
                            align={col.align ?? 'left'}
                            sx={
                              col.id === 'name'
                                ? marathiNameFieldSx['& .MuiInputBase-input']
                                : undefined
                            }
                          >
                            {col.render(row)}
                          </TableCell>
                        ))}
                        <TableCell align="right">
                          <Button
                            size="small"
                            variant={selected ? 'contained' : 'outlined'}
                            onClick={(e) => {
                              e.stopPropagation()
                              selectRow(row)
                            }}
                          >
                            Select
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </Box>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={onFind} disabled={loading || query.trim().length < minCharsFor(mode)}>
          Find
        </Button>
        <Button onClick={onClose}>Exit</Button>
      </DialogActions>
    </Dialog>
  )
}
