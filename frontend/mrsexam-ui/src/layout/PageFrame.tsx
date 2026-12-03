import { Box, Stack, Typography } from '@mui/material'
import type { ReactNode } from 'react'

type PageFrameProps = {
  title: string
  description?: string
  actions?: ReactNode
  children: ReactNode
  /** Tighter header/spacing for dense screens like Form Entry. */
  dense?: boolean
}

export const PageFrame = ({
  title,
  description,
  actions,
  children,
  dense = false,
}: PageFrameProps) => {
  return (
    <Stack spacing={dense ? 1.25 : 2.5}>
      <Box
        className="no-print"
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          justifyContent: 'space-between',
          gap: dense ? 1 : 2,
          alignItems: { xs: 'flex-start', md: 'center' },
          pb: dense ? 0.25 : 0.5,
          borderBottom: '1px solid rgba(11, 79, 108, 0.12)',
          '@media print': { display: 'none !important' },
        }}
      >
        <Box>
          <Typography
            variant={dense ? 'h6' : 'h5'}
            component="h1"
            sx={{ fontWeight: 650, letterSpacing: '-0.01em', lineHeight: 1.2 }}
          >
            {title}
          </Typography>
          {description ? (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: dense ? 0.15 : 0.5, maxWidth: 720, lineHeight: 1.3 }}
            >
              {description}
            </Typography>
          ) : null}
        </Box>
        {actions ? <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>{actions}</Box> : null}
      </Box>
      {children}
    </Stack>
  )
}
