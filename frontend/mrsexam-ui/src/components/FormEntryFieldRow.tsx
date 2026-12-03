import { Box, Typography } from '@mui/material'
import type { ReactNode } from 'react'

type Props = {
  label: string
  required?: boolean
  children: ReactNode
  /** Stretch content across full width under the label on small screens */
  fullWidth?: boolean
}

/** Classic label-left / field-right row for dense exam form entry. */
export const FormEntryFieldRow = ({ label, required, children, fullWidth }: Props) => (
  <Box
    sx={{
      display: 'grid',
      gridTemplateColumns: { xs: '1fr', sm: 'minmax(160px, 210px) minmax(0, 1fr)' },
      columnGap: 1.5,
      rowGap: 0.5,
      alignItems: 'start',
      ...(fullWidth ? { gridColumn: '1 / -1' } : null),
    }}
  >
    <Typography
      component="label"
      variant="body2"
      sx={{
        fontWeight: 600,
        color: 'text.primary',
        lineHeight: 1.3,
        pt: { xs: 0, sm: 0.85 },
      }}
    >
      {label}
      {required ? (
        <Box component="span" sx={{ color: 'error.main', ml: 0.25 }}>
          *
        </Box>
      ) : null}
    </Typography>
    <Box sx={{ minWidth: 0 }}>{children}</Box>
  </Box>
)
