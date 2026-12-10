import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
  useTheme,
  keyframes,
} from '@mui/material'
import { DarkModeRounded, LightModeRounded, LoginRounded } from '@mui/icons-material'

import monoLogo from '../assets/MONO.png'
import { ACCESS_TOKEN_KEY, saveAuthClaims, type AuthClaims, type FeatureCode, type ExamModuleCode } from '../auth/permissions'
import { usePost } from '../hooks'
import { useThemeMode } from '../theme/ThemeModeProvider'

type LoginRequest = {
  userId: string
  password: string
}

type LoginResponse = {
  success?: boolean
  token?: string
  accessToken?: string
  userKey?: string
  userId?: string
  isSupervisor?: boolean
  role?: string
  exams?: string[]
  centres?: string[] | null
  features?: string[]
  message?: string
}

type LoginPageProps = {
  onLoginSuccess: () => void
}

const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to { opacity: 1; transform: translateY(0); }
`

const softPulse = keyframes`
  0%, 100% { opacity: 0.45; transform: scale(1); }
  50% { opacity: 0.7; transform: scale(1.04); }
`

const getTokenFromResponse = (payload: LoginResponse | null): string | null => {
  if (!payload) return null
  return payload.accessToken ?? payload.token ?? payload.userKey ?? null
}

export const LoginPage = ({ onLoginSuccess }: LoginPageProps) => {
  const [form, setForm] = useState<LoginRequest>({ userId: '', password: '' })
  const [validationError, setValidationError] = useState<string | null>(null)
  const { post, error, isLoading } = usePost<LoginResponse, LoginRequest>('/api/Users/validate')
  const theme = useTheme()
  const { mode, toggleMode } = useThemeMode()
  const isDark = mode === 'dark'

  const onChange = (field: keyof LoginRequest, value: string) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!form.userId.trim() || !form.password?.trim()) {
      setValidationError('User ID and password are required.')
      return
    }

    setValidationError(null)
    const response = await post({
      userId: form.userId.trim(),
      password: form.password,
    })

    if (!response || response.success === false) {
      setValidationError(response?.message ?? 'Invalid credentials.')
      return
    }

    const token = getTokenFromResponse(response)
    if (token) localStorage.setItem(ACCESS_TOKEN_KEY, token)

    const claims: Partial<AuthClaims> = {
      userId: (response.userId ?? form.userId).trim().toUpperCase(),
      role: (response.role as AuthClaims['role']) ?? (response.isSupervisor ? 'SUPER' : 'OPERATOR'),
      isSupervisor: Boolean(response.isSupervisor),
      exams: (response.exams ?? []) as ExamModuleCode[],
      centres: response.centres === undefined ? null : response.centres,
      features: (response.features ?? []) as FeatureCode[],
    }
    saveAuthClaims(claims)
    onLoginSuccess()
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: { xs: '1fr', md: '1.05fr 0.95fr' },
        position: 'relative',
        overflow: 'hidden',
        bgcolor: isDark ? '#081018' : '#e8f0f5',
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
            zIndex: 2,
            border: `1px solid ${theme.palette.divider}`,
            borderRadius: 2,
            color: 'text.primary',
            bgcolor: isDark ? 'rgba(19, 34, 48, 0.85)' : 'rgba(255,255,255,0.88)',
            backdropFilter: 'blur(8px)',
            '&:hover': {
              bgcolor: isDark ? 'rgba(19, 34, 48, 1)' : 'rgba(255,255,255,1)',
            },
          }}
        >
          {isDark ? <LightModeRounded /> : <DarkModeRounded />}
        </IconButton>
      </Tooltip>

      {/* Brand panel */}
      <Box
        sx={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: { xs: 3, md: 6 },
          py: { xs: 5, md: 6 },
          minHeight: { xs: 280, md: '100vh' },
          background: isDark
            ? 'linear-gradient(145deg, #0a1c28 0%, #0b4f6c 48%, #07384d 100%)'
            : 'linear-gradient(145deg, #0b4f6c 0%, #1a6f92 52%, #0a3d54 100%)',
          color: '#f7fafc',
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: 0,
            backgroundImage:
              'radial-gradient(circle at 18% 22%, rgba(255,255,255,0.14) 0 1px, transparent 1.5px), radial-gradient(circle at 78% 68%, rgba(255,255,255,0.1) 0 1px, transparent 1.5px)',
            backgroundSize: '28px 28px, 36px 36px',
            opacity: 0.55,
            pointerEvents: 'none',
          },
          '&::after': {
            content: '""',
            position: 'absolute',
            width: 340,
            height: 340,
            borderRadius: '50%',
            right: -80,
            bottom: -100,
            background: 'radial-gradient(circle, rgba(180,83,9,0.35) 0%, transparent 68%)',
            animation: `${softPulse} 7s ease-in-out infinite`,
            pointerEvents: 'none',
          },
        }}
      >
        <Stack
          spacing={2.5}
          sx={{
            position: 'relative',
            zIndex: 1,
            maxWidth: 440,
            width: '100%',
            animation: `${fadeUp} 0.55s ease-out both`,
          }}
        >
          <Box
            component="img"
            src={monoLogo}
            alt="MRS"
            sx={{
              width: { xs: 72, md: 88 },
              height: { xs: 72, md: 88 },
              objectFit: 'contain',
              filter: 'drop-shadow(0 10px 24px rgba(0,0,0,0.25))',
            }}
          />
          <Box>
            <Typography
              variant="overline"
              sx={{
                letterSpacing: '0.18em',
                color: 'rgba(247,250,252,0.78)',
                fontWeight: 700,
              }}
            >
              Maharashtra Rashtrabhasha Sabha
            </Typography>
            <Typography
              component="h1"
              sx={{
                mt: 0.75,
                fontFamily: '"Source Serif 4", "Noto Serif Devanagari", Georgia, serif',
                fontWeight: 700,
                fontSize: { xs: '2.4rem', md: '3.15rem' },
                lineHeight: 1.05,
                letterSpacing: '-0.03em',
              }}
            >
              MRS Exam
            </Typography>
            <Typography
              sx={{
                mt: 1.5,
                maxWidth: 360,
                color: 'rgba(247,250,252,0.86)',
                fontSize: '1.05rem',
                lineHeight: 1.55,
              }}
            >
              Examination office workspace for form entry, marks, rolls, and results.
            </Typography>
          </Box>
          <Typography
            sx={{
              fontFamily: '"Noto Sans Devanagari", "Source Serif 4", sans-serif',
              fontWeight: 600,
              fontSize: '1.05rem',
              color: 'rgba(247,250,252,0.72)',
            }}
          >
            महाराष्ट्र राष्ट्रभाषा सभा
          </Typography>
        </Stack>
      </Box>

      {/* Sign-in panel */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          px: { xs: 2.5, sm: 4 },
          py: { xs: 4, md: 6 },
          background: isDark
            ? 'radial-gradient(circle at 80% 12%, rgba(26,111,146,0.18), transparent 42%), linear-gradient(180deg, #0d1822 0%, #0a141c 100%)'
            : 'radial-gradient(circle at 80% 12%, rgba(11,79,108,0.1), transparent 42%), linear-gradient(180deg, #f4f8fb 0%, #e8f0f5 100%)',
        }}
      >
        <Box
          sx={{
            width: '100%',
            maxWidth: 420,
            animation: `${fadeUp} 0.65s ease-out 0.08s both`,
          }}
        >
          <Stack spacing={3}>
            <Box>
              <Typography
                component="h2"
                sx={{
                  fontFamily: '"Source Serif 4", Georgia, serif',
                  fontWeight: 700,
                  fontSize: { xs: '1.75rem', md: '2rem' },
                  letterSpacing: '-0.02em',
                  color: 'text.primary',
                }}
              >
                Sign in
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.75, lineHeight: 1.5 }}>
                Enter your office credentials to continue.
              </Typography>
            </Box>

            <Box
              component="form"
              onSubmit={onSubmit}
              noValidate
              sx={{
                p: { xs: 2.5, sm: 3 },
                borderRadius: 2.5,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: isDark ? 'rgba(19, 34, 48, 0.72)' : 'rgba(255,255,255,0.92)',
                backdropFilter: 'blur(10px)',
                boxShadow: isDark
                  ? '0 18px 40px rgba(0,0,0,0.35)'
                  : '0 18px 40px rgba(18, 38, 58, 0.08)',
              }}
            >
              <Stack spacing={2.25}>
                <TextField
                  id="userId"
                  name="userId"
                  label="User ID"
                  value={form.userId}
                  onChange={(event) => onChange('userId', event.target.value)}
                  autoComplete="username"
                  autoFocus
                  fullWidth
                />
                <TextField
                  id="password"
                  name="password"
                  type="password"
                  label="Password"
                  value={form.password ?? ''}
                  onChange={(event) => onChange('password', event.target.value)}
                  autoComplete="current-password"
                  fullWidth
                />
                <Button
                  type="submit"
                  variant="contained"
                  size="large"
                  disabled={isLoading}
                  startIcon={
                    isLoading ? (
                      <CircularProgress size={18} color="inherit" />
                    ) : (
                      <LoginRounded />
                    )
                  }
                  sx={{
                    mt: 0.5,
                    py: 1.25,
                    background: 'linear-gradient(90deg, #0b4f6c 0%, #1a6f92 100%)',
                    boxShadow: '0 10px 22px rgba(11, 79, 108, 0.28)',
                    transition:
                      'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease, background 200ms ease',
                    '&:hover': {
                      background: 'linear-gradient(90deg, #07384d 0%, #0b4f6c 100%)',
                      transform: 'translateY(-2px)',
                      boxShadow: '0 14px 28px rgba(11, 79, 108, 0.34)',
                    },
                    '&:active': {
                      transform: 'translateY(1px) scale(0.98)',
                    },
                  }}
                >
                  {isLoading ? 'Signing in...' : 'Sign in'}
                </Button>
              </Stack>
            </Box>

            {validationError ? <Alert severity="error">{validationError}</Alert> : null}
            {error ? <Alert severity="error">{error}</Alert> : null}
          </Stack>
        </Box>
      </Box>
    </Box>
  )
}
