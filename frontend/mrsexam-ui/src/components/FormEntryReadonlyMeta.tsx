import { Box, Chip, TextField, Typography } from '@mui/material'

import { FormEntryFieldRow } from './FormEntryFieldRow'

type Props = {
  rollNo?: number | string | null
  enteredBy?: string | null
  /** Editable roll (Praveen / Pandit). Default is readonly assigned-later field. */
  rollEditable?: boolean
  rollDisabled?: boolean
  onRollChange?: (value: number) => void
  showEnteredBy?: boolean
}

/**
 * First Form Entry row: Roll Number aligned with other field rows;
 * Entered by + value chip tight and right-aligned on the form.
 */
export const FormEntryReadonlyMeta = ({
  rollNo,
  enteredBy,
  rollEditable = false,
  rollDisabled = false,
  onRollChange,
  showEnteredBy = true,
}: Props) => {
  const enteredValue = enteredBy?.trim() || '—'

  return (
    <Box
      sx={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 1,
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <Box sx={{ flex: '1 1 260px', minWidth: 0, maxWidth: { md: 420 } }}>
        <FormEntryFieldRow label="Roll Number" required={rollEditable}>
          {rollEditable ? (
            <TextField
              size="small"
              type="number"
              value={rollNo || ''}
              disabled={rollDisabled}
              onChange={(e) => onRollChange?.(Number(e.target.value) || 0)}
              sx={{ width: 120, maxWidth: '100%' }}
            />
          ) : (
            <TextField
              size="small"
              value={rollNo ?? ''}
              InputProps={{ readOnly: true }}
              placeholder="—"
              sx={{ width: 120, maxWidth: '100%' }}
            />
          )}
        </FormEntryFieldRow>
      </Box>

      {showEnteredBy ? (
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 0.75,
            ml: 'auto',
            flexShrink: 0,
          }}
        >
          <Typography
            component="span"
            variant="body2"
            sx={{ fontWeight: 600, color: 'text.primary', whiteSpace: 'nowrap' }}
          >
            Entered by
          </Typography>
          <Chip size="small" variant="outlined" label={enteredValue} />
        </Box>
      ) : null}
    </Box>
  )
}
