import { Box, Button, Card, CardContent, Stack, Typography } from '@mui/material'
import EditNoteRounded from '@mui/icons-material/EditNoteRounded'
import MenuRounded from '@mui/icons-material/MenuRounded'

import { PageFrame } from '../../layout/PageFrame'

type Props = {
  examNameEn: string
  examNameMr: string
  onOpenFormEntry: () => void
}

/** Landing screen after exam select — Form Entry opens from menu (or the button below). */
export const ExamWorkspaceHome = ({ examNameEn, examNameMr, onOpenFormEntry }: Props) => (
  <PageFrame
    title={`${examNameEn} · ${examNameMr}`}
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
        <Stack spacing={2} alignItems={{ xs: 'stretch', sm: 'flex-start' }} maxWidth={520}>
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
            </Typography>
          </Box>
          <Button
            variant="contained"
            startIcon={<EditNoteRounded />}
            onClick={onOpenFormEntry}
            sx={{ alignSelf: { xs: 'stretch', sm: 'flex-start' } }}
          >
            Open Form Entry
          </Button>
        </Stack>
      </CardContent>
    </Card>
  </PageFrame>
)
