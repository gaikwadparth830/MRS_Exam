import type { ReactNode } from 'react'
import { Box, Stack, Typography, type SxProps, type Theme } from '@mui/material'

export const formEntrySectionCardSx = {
  border: '1px solid',
  borderColor: 'divider',
  borderRadius: 2,
  p: { xs: 1.25, md: 1.5 },
  bgcolor: 'background.paper',
} as const

export const formEntryShellCardSx = {
  width: '100%',
  border: '1px solid',
  borderColor: 'divider',
  bgcolor: (t: Theme) => (t.palette.mode === 'dark' ? 'background.default' : 'rgba(248,250,252,1)'),
} as const

export const formEntryModeChipColor = (
  mode: 'view' | 'new' | 'edit',
): 'default' | 'success' | 'warning' =>
  mode === 'new' ? 'success' : mode === 'edit' ? 'warning' : 'default'

export const FormEntrySectionTitle = ({
  children,
  hint,
}: {
  children: string
  hint?: string
}) => (
  <Stack direction="row" spacing={1} alignItems="baseline" sx={{ mb: 1.25 }}>
    <Typography variant="subtitle2" sx={{ fontWeight: 700, letterSpacing: 0.2 }}>
      {children}
    </Typography>
    {hint ? (
      <Typography variant="caption" color="text.secondary">
        {hint}
      </Typography>
    ) : null}
  </Stack>
)

type FormEntrySectionProps = {
  title: string
  hint?: string
  children: ReactNode
  sx?: SxProps<Theme>
}

export const FormEntrySection = ({ title, hint, children, sx }: FormEntrySectionProps) => (
  <Box sx={{ ...formEntrySectionCardSx, ...sx }}>
    <FormEntrySectionTitle hint={hint}>{title}</FormEntrySectionTitle>
    {children}
  </Box>
)
