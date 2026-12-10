import { DarkModeRounded, LightModeRounded, ArrowForwardRounded } from '@mui/icons-material'
import {
  Box,
  Card,
  CardActionArea,
  CardContent,
  Fade,
  Grow,
  IconButton,
  Stack,
  Tooltip,
  Typography,
  useTheme,
} from '@mui/material'
import { useMemo, useState } from 'react'

import { hasExam, loadAuthClaims } from '../auth/permissions'
import { examAccents, type ExamModuleId } from '../theme/examAccents'
import { useThemeMode } from '../theme/ThemeModeProvider'

export type ExamModule = ExamModuleId

type Props = {
  onSelect: (exam: ExamModule) => void
}

const exams: Array<{
  id: ExamModule
  nameEn: string
  nameMr: string
  description: string
  accent: string
  tint: string
}> = [
  {
    id: 'balbodhini',
    nameEn: 'Balbodhini',
    nameMr: 'बालबोधिनी',
    description: 'Form entry, marks, rolls, result, and reports.',
    accent: examAccents.balbodhini.main,
    tint: examAccents.balbodhini.tint,
  },
  {
    id: 'prathamik',
    nameEn: 'Prathamik',
    nameMr: 'प्राथमिक',
    description: 'Form entry with Marathi name assist, marks, rolls, result, and reports.',
    accent: examAccents.prathamik.main,
    tint: examAccents.prathamik.tint,
  },
  {
    id: 'praveshika',
    nameEn: 'Praveshika',
    nameMr: 'प्रवेशिका',
    description: 'Two-paper marks, rolls, result generation, and reports.',
    accent: examAccents.praveshika.main,
    tint: examAccents.praveshika.tint,
  },
  {
    id: 'subodh',
    nameEn: 'Subodh',
    nameMr: 'सुबोध',
    description: 'Two-paper marks, rolls, result generation, and reports.',
    accent: examAccents.subodh.main,
    tint: examAccents.subodh.tint,
  },
  {
    id: 'prabodh',
    nameEn: 'Prabodh',
    nameMr: 'प्रबोध',
    description: 'Three papers plus oral marks, rolls, results, and reports.',
    accent: examAccents.prabodh.main,
    tint: examAccents.prabodh.tint,
  },
  {
    id: 'praveen',
    nameEn: 'Praveen',
    nameMr: 'प्रवीण',
    description: 'Five papers plus oral and project/reg lang, results, and reports.',
    accent: examAccents.praveen.main,
    tint: examAccents.praveen.tint,
  },
  {
    id: 'pandit',
    nameEn: 'Pandit',
    nameMr: 'पंडित',
    description: 'Khand I/II, portion NEW/OLD, concession, cross-ref, results, and reports.',
    accent: examAccents.pandit.main,
    tint: examAccents.pandit.tint,
  },
  {
    id: 'sambhashan',
    nameEn: 'Sambhashan Yogyata',
    nameMr: 'संभाषण योग्यता',
    description: 'One-paper form entry, marks, rolls, result, and reports.',
    accent: examAccents.sambhashan.main,
    tint: examAccents.sambhashan.tint,
  },
]

const marathiTitleSx = {
  fontFamily: '"Noto Sans Devanagari", "Source Serif 4", sans-serif',
  fontWeight: 700,
} as const

export const ExamSelectPage = ({ onSelect }: Props) => {
  const claims = useMemo(() => loadAuthClaims(), [])
  const visibleExams = useMemo(
    () => exams.filter((exam) => hasExam(exam.id, claims)),
    [claims],
  )
  const theme = useTheme()
  const { mode, toggleMode } = useThemeMode()
  const isDark = mode === 'dark'
  const [hoveredId, setHoveredId] = useState<ExamModule | null>(null)

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        px: 2,
        py: 3,
        position: 'relative',
        background: isDark
          ? 'linear-gradient(160deg, #0d1822 0%, #0a141c 55%, #081018 100%)'
          : 'linear-gradient(160deg, #e8f1f6 0%, #f7fafc 55%, #eef6fa 100%)',
      }}
    >
      <Tooltip title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
        <IconButton
          onClick={toggleMode}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: 2,
            color: 'text.primary',
            bgcolor: isDark ? 'rgba(19, 34, 48, 0.85)' : 'rgba(255,255,255,0.85)',
          }}
        >
          {isDark ? <LightModeRounded /> : <DarkModeRounded />}
        </IconButton>
      </Tooltip>
      <Stack spacing={3} sx={{ width: '100%', maxWidth: 980 }}>
        <Fade in timeout={450}>
          <Box textAlign="center">
            <Typography
              variant="h4"
              sx={{ fontFamily: '"Source Serif 4", serif', fontWeight: 700, color: 'primary.main' }}
            >
              MRS Exam
            </Typography>
            <Typography color="text.secondary" sx={{ mt: 1 }}>
              Choose the examination module to continue. / परीक्षा निवडा
            </Typography>
            {visibleExams.length === 0 ? (
              <Typography color="error" sx={{ mt: 1.5 }}>
                {claims.role === 'CENTRE'
                  ? 'No exams assigned for this centre user. Ask SUPER to add USER_EXAM (and USER_CENTRE) rows.'
                  : 'No exams are assigned to this user. Ask SUPER to add USER_EXAM rows, or log in as SUPER / an OPERATOR.'}
              </Typography>
            ) : null}
          </Box>
        </Fade>

        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: {
              xs: '1fr',
              sm: 'repeat(2, 1fr)',
              md: 'repeat(3, 1fr)',
              lg: 'repeat(4, 1fr)',
            },
          }}
        >
          {visibleExams.map((exam, index) => (
            <Grow
              key={exam.id}
              in
              timeout={380 + index * 70}
              style={{ transformOrigin: '50% 60%' }}
            >
              <Card
                elevation={0}
                onMouseEnter={() => setHoveredId(exam.id)}
                onMouseLeave={() => setHoveredId(null)}
                sx={{
                  height: '100%',
                  border: '1px solid',
                  borderColor: isDark ? 'rgba(148, 180, 198, 0.16)' : 'rgba(11, 79, 108, 0.12)',
                  borderLeft: `4px solid ${exam.accent}`,
                  bgcolor: isDark ? 'background.paper' : exam.tint,
                  borderRadius: 2,
                  transition:
                    'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 220ms ease, border-color 220ms ease',
                  '&:hover': {
                    transform: 'translateY(-6px) scale(1.015)',
                    boxShadow: isDark
                      ? `0 16px 32px rgba(0, 0, 0, 0.4), 0 0 0 1px ${exam.accent}55`
                      : `0 16px 32px rgba(11, 79, 108, 0.14), 0 0 0 1px ${exam.accent}44`,
                    borderColor: exam.accent,
                  },
                  '&:active': {
                    transform: 'translateY(-1px) scale(0.99)',
                  },
                }}
              >
                <CardActionArea
                  onClick={() => onSelect(exam.id)}
                  TouchRippleProps={{ center: false }}
                  sx={{
                    height: '100%',
                    alignItems: 'stretch',
                    '.MuiCardActionArea-focusHighlight': {
                      background: exam.accent,
                      opacity: 0,
                    },
                    '&:hover .MuiCardActionArea-focusHighlight': {
                      opacity: 0.06,
                    },
                  }}
                >
                  <CardContent
                    sx={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 0.5,
                      minHeight: 148,
                      position: 'relative',
                    }}
                  >
                    <Typography
                      variant="h5"
                      sx={{
                        ...marathiTitleSx,
                        color: isDark ? 'primary.light' : exam.accent,
                        lineHeight: 1.25,
                      }}
                    >
                      {exam.nameMr}
                    </Typography>
                    <Typography variant="subtitle1" fontWeight={700} color="text.primary">
                      {exam.nameEn}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 'auto', pt: 1, pr: 3 }}>
                      {exam.description}
                    </Typography>
                    <ArrowForwardRounded
                      sx={{
                        position: 'absolute',
                        right: 14,
                        bottom: 14,
                        fontSize: 20,
                        color: exam.accent,
                        opacity: hoveredId === exam.id ? 1 : 0.35,
                        transform: hoveredId === exam.id ? 'translateX(3px)' : 'translateX(0)',
                        transition: 'opacity 180ms ease, transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                    />
                  </CardContent>
                </CardActionArea>
              </Card>
            </Grow>
          ))}
        </Box>
      </Stack>
    </Box>
  )
}
