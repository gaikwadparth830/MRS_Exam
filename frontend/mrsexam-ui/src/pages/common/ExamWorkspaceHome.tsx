import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import EditNoteRounded from '@mui/icons-material/EditNoteRounded'
import MenuBookRounded from '@mui/icons-material/MenuBookRounded'
import MenuRounded from '@mui/icons-material/MenuRounded'

import { PageFrame } from '../../layout/PageFrame'

type Props = {
  onOpenFormEntry: () => void
  onOpenUserManual?: () => void
}

/** Landing screen after exam select — Form Entry opens from menu (or the button below). */
export const ExamWorkspaceHome = ({ onOpenFormEntry, onOpenUserManual }: Props) => (
  <PageFrame
    title="Home"
    description="Choose a screen from the left menu to continue."
  >
    <Card
      sx={{
        border: '1px solid',
        borderColor: 'divider',
        bgcolor: (t) => (t.palette.mode === 'dark' ? 'background.default' : 'rgba(248,250,252,1)'),
      }}
    >
      <CardContent sx={{ p: { xs: 2, md: 3 }, '&:last-child': { pb: { xs: 2, md: 3 } } }}>
        <Stack spacing={2} alignItems={{ xs: 'stretch', sm: 'flex-start' }} maxWidth={560}>
          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: 2,
              display: 'grid',
              placeItems: 'center',
              bgcolor: 'rgba(11, 79, 108, 0.08)',
              color: 'primary.main',
            }}
          >
            <MenuRounded />
          </Box>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, mb: 0.5 }}>
              Ready when you are
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Form Entry does not open automatically. Use the menu on the left — for example{' '}
              <strong>Form Entry</strong> under Candidates — when you want to register students.
              Open <strong>Help → User Manual</strong> for the Marathi guide for this exam.
            </Typography>
          </Box>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.25} sx={{ width: '100%' }}>
            <Button
              variant="contained"
              startIcon={<EditNoteRounded />}
              onClick={onOpenFormEntry}
              sx={{ alignSelf: { xs: 'stretch', sm: 'flex-start' } }}
            >
              Open Form Entry
            </Button>
            {onOpenUserManual ? (
              <Button
                variant="outlined"
                startIcon={<MenuBookRounded />}
                onClick={onOpenUserManual}
                sx={{ alignSelf: { xs: 'stretch', sm: 'flex-start' } }}
              >
                User Manual (मराठी)
              </Button>
            ) : null}
          </Stack>
        </Stack>
      </CardContent>
    </Card>
  </PageFrame>
)
