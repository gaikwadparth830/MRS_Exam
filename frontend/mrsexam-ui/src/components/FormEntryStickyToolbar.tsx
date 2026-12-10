import type { ReactNode } from 'react'
import {
  Box,
  Button,
  ButtonGroup,
  Chip,
  Divider,
  IconButton,
  Tooltip,
} from '@mui/material'
import FirstPageRounded from '@mui/icons-material/FirstPageRounded'
import LastPageRounded from '@mui/icons-material/LastPageRounded'
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded'
import RefreshRounded from '@mui/icons-material/RefreshRounded'

type Props = {
  isLocked: boolean
  mode: 'view' | 'new' | 'edit'
  canUpdate: boolean
  canDelete: boolean
  canNavigate: boolean
  isLoading?: boolean
  /** Position only, e.g. "3/128" — no Sr No / Roll text. */
  recordLabel?: string
  onNew: () => void
  onEdit: () => void
  onSave: () => void
  onUndo: () => void
  onDelete: () => void
  onFirst: () => void
  onPrev: () => void
  onNext: () => void
  onLast: () => void
  onSearch: () => void
  onReload: () => void
  extraActions?: ReactNode
}

export const FormEntryStickyToolbar = ({
  isLocked,
  mode,
  canUpdate,
  canDelete,
  canNavigate,
  isLoading = false,
  recordLabel,
  onNew,
  onEdit,
  onSave,
  onUndo,
  onDelete,
  onFirst,
  onPrev,
  onNext,
  onLast,
  onSearch,
  onReload,
  extraActions,
}: Props) => (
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
    <Button size="small" variant="contained" disabled={isLocked} onClick={onNew}>
      New
    </Button>
    <Button size="small" variant="outlined" disabled={isLocked || !canUpdate} onClick={onEdit}>
      Update
    </Button>
    <Button
      size="small"
      variant="contained"
      color="success"
      disabled={isLocked || mode === 'view'}
      onClick={onSave}
    >
      Save
    </Button>
    <Button size="small" variant="outlined" disabled={mode === 'view'} onClick={onUndo}>
      Undo
    </Button>
    <Button
      size="small"
      variant="outlined"
      color="error"
      disabled={isLocked || !canDelete}
      onClick={onDelete}
    >
      Delete
    </Button>
    {extraActions ? (
      <>
        <Divider orientation="vertical" flexItem sx={{ mx: 0.25 }} />
        {extraActions}
      </>
    ) : null}
    <Button size="small" variant="outlined" onClick={onSearch}>
      Search
    </Button>

    <Box sx={{ flex: 1, minWidth: 8 }} />

    <Box
      sx={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 0.5,
        px: 0.5,
        py: 0.25,
        borderRadius: 999,
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: (t) =>
          t.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(11, 79, 108, 0.04)',
      }}
    >
      <ButtonGroup size="small" variant="text" disabled={!canNavigate}>
        <Tooltip title="First (Alt+Home)">
          <span>
            <IconButton size="small" disabled={!canNavigate} onClick={onFirst} aria-label="First">
              <FirstPageRounded fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Previous (Alt+←)">
          <span>
            <IconButton size="small" disabled={!canNavigate} onClick={onPrev} aria-label="Previous">
              <ChevronLeftRounded fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </ButtonGroup>

      <Chip
        size="small"
        label={recordLabel ?? '—'}
        variant="filled"
        color={canNavigate ? 'primary' : 'default'}
        sx={{
          minWidth: 64,
          fontWeight: 700,
          fontVariantNumeric: 'tabular-nums',
          '& .MuiChip-label': { px: 1 },
        }}
      />

      <ButtonGroup size="small" variant="text" disabled={!canNavigate}>
        <Tooltip title="Next (Alt+→)">
          <span>
            <IconButton size="small" disabled={!canNavigate} onClick={onNext} aria-label="Next">
              <ChevronRightRounded fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
        <Tooltip title="Last (Alt+End)">
          <span>
            <IconButton size="small" disabled={!canNavigate} onClick={onLast} aria-label="Last">
              <LastPageRounded fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </ButtonGroup>
    </Box>

    <Tooltip title="Reload">
      <span>
        <IconButton size="small" onClick={onReload} aria-label="Reload" disabled={isLoading}>
          <RefreshRounded fontSize="small" />
        </IconButton>
      </span>
    </Tooltip>
  </Box>
)
