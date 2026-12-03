import { Box, Chip, Typography } from '@mui/material'

import { FormEntryFieldRow } from './FormEntryFieldRow'

type Props = {
  label: string
  value?: string | null
  /** Short note that this is filled automatically (not editable / not required). */
  hint?: string
}

/** Readonly auto-filled value shown as a chip so it is not mistaken for an editable input. */
export const FormEntryAutoValue = ({
  label,
  value,
  hint = 'Auto from form centre — not editable',
}: Props) => {
  const text = value?.trim() || '—'

  return (
    <FormEntryFieldRow label={label}>
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 1,
          minHeight: 40,
        }}
      >
        <Chip
          size="small"
          variant="outlined"
          label={text}
          sx={{
            maxWidth: '100%',
            height: 'auto',
            py: 0.5,
            fontFamily: '"Noto Sans Devanagari", "IBM Plex Sans", sans-serif',
            bgcolor: (theme) =>
              theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
            color: 'text.secondary',
            borderStyle: 'dashed',
            '& .MuiChip-label': {
              whiteSpace: 'normal',
              px: 1,
            },
          }}
        />
        <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.3 }}>
          {hint}
        </Typography>
      </Box>
    </FormEntryFieldRow>
  )
}
