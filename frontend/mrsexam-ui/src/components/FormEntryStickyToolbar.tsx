import type { ReactNode } from 'react'
import { Box, Button, Divider, Typography } from '@mui/material'

type Props = {
  isLocked: boolean
  mode: 'view' | 'new' | 'edit'
  canUpdate: boolean
  canDelete: boolean
  canNavigate: boolean
  isLoading?: boolean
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
    <Button size="small" disabled={!canNavigate} onClick={onFirst}>
      First
    </Button>
    <Button size="small" disabled={!canNavigate} onClick={onPrev}>
      Prev
    </Button>
    <Button size="small" disabled={!canNavigate} onClick={onNext}>
      Next
    </Button>
    <Button size="small" disabled={!canNavigate} onClick={onLast}>
      Last
    </Button>
    <Button size="small" variant="text" onClick={onReload}>
      {isLoading ? 'Loading…' : 'Reload'}
    </Button>
    {recordLabel ? (
      <Typography variant="caption" color="text.secondary">
        {recordLabel}
      </Typography>
    ) : null}
  </Box>
)
