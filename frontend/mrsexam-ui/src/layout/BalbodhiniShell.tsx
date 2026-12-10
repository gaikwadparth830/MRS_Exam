import {
  Box,
  Button,
  Chip,
  Collapse,
  Divider,
  IconButton,
  Stack,
  ThemeProvider,
  Tooltip,
  Typography,
  createTheme,
  useTheme,
} from '@mui/material'
import {
  DarkModeRounded,
  ExpandLessRounded,
  ExpandMoreRounded,
  LightModeRounded,
  LockOpenRounded,
  LockRounded,
  LogoutRounded,
  MenuOpenRounded,
  MenuRounded,
} from '@mui/icons-material'
import type { ReactNode } from 'react'
import { useEffect, useMemo, useRef, useState } from 'react'

import { featureForNavId, hasFeature, loadAuthClaims } from '../auth/permissions'
import monoLogo from '../assets/MONO.png'
import { getExamAccent, type ExamModuleId } from '../theme/examAccents'
import { useThemeMode } from '../theme/ThemeModeProvider'
import { balbodhiniNav, findNavItem, type NavGroup, type NavItemId } from './navConfig'
import { iconForNavGroup, iconForNavItem } from './navIcons'

type SessionInfo = {
  sessionNo?: number | null
  month?: string | null
  isLocked?: boolean
}

type BalbodhiniShellProps = {
  activeItemId: NavItemId
  onNavigate: (id: NavItemId) => void
  session?: SessionInfo | null
  userId?: string
  isSupervisor?: boolean
  onSignOut?: () => void
  onSwitchExam?: () => void
  /** Drives accent colors (sidebar, chips, stripe). */
  examId?: ExamModuleId
  /** English exam name, e.g. Balbodhini */
  examNameEn?: string
  /** Marathi exam name, e.g. बालबोधिनी */
  examNameMr?: string
  officeLabel?: string
  navGroups?: NavGroup[]
  children: ReactNode
}

const marathiExamSx = {
  fontFamily: '"Noto Sans Devanagari", "Source Serif 4", sans-serif',
  fontWeight: 700,
} as const

const SIDEBAR_EXPANDED = 288
const SIDEBAR_COLLAPSED = 84

export const BalbodhiniShell = ({
  activeItemId,
  onNavigate,
  session,
  userId,
  isSupervisor = false,
  onSignOut,
  onSwitchExam,
  examId = 'balbodhini',
  examNameEn = 'Balbodhini',
  examNameMr = 'बालबोधिनी',
  officeLabel,
  navGroups = balbodhiniNav,
  children,
}: BalbodhiniShellProps) => {
  const [collapsed, setCollapsed] = useState(false)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})
  const mainRef = useRef<HTMLDivElement | null>(null)
  const activeItem = findNavItem(activeItemId, navGroups)
  const claims = useMemo(() => loadAuthClaims(), [])
  const supervisor = isSupervisor || claims.role === 'SUPER' || claims.isSupervisor
  const theme = useTheme()
  const { mode, toggleMode } = useThemeMode()
  const isDark = mode === 'dark'
  const accent = useMemo(() => getExamAccent(examId), [examId])
  const examTheme = useMemo(
    () =>
      createTheme(theme, {
        palette: {
          primary: {
            main: accent.main,
            dark: accent.dark,
            light: accent.light,
            contrastText: accent.contrastText,
          },
        },
      }),
    [accent, theme],
  )
  const sidebarBg = isDark
    ? `linear-gradient(175deg, #0a0f14 0%, #111820 48%, ${accent.dark} 100%)`
    : `linear-gradient(175deg, ${accent.sidebarFrom} 0%, ${accent.dark} 42%, ${accent.sidebarTo} 100%)`
  const sidebarBorder = isDark ? `${accent.main}55` : 'rgba(255,255,255,0.06)'
  const navActiveBg = isDark ? `${accent.main}33` : accent.tint
  const navActiveColor = isDark ? '#f5f9fc' : accent.dark
  const navIdleColor = isDark ? 'rgba(220,230,238,0.78)' : 'rgba(232,241,246,0.9)'

  useEffect(() => {
    const previous = document.title
    document.title = examNameEn ? `MRS Exam · ${examNameEn}` : 'MRS Exam'
    return () => {
      document.title = previous
    }
  }, [examNameEn])

  const visibleGroups = useMemo(
    () => navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => {
          if (item.supervisorOnly && !supervisor) return false
          const feature = featureForNavId(item.id)
          if (feature && !hasFeature(feature, claims)) return false
          return true
        }),
      }))
      .filter((group) => group.items.length > 0),
    [claims, navGroups, supervisor],
  )

  // Keep the group that owns the active item expanded.
  useEffect(() => {
    const owner = visibleGroups.find((g) => g.items.some((i) => i.id === activeItemId))
    if (!owner) return
    setOpenGroups((prev) => (prev[owner.id] ? prev : { ...prev, [owner.id]: true }))
  }, [activeItemId, visibleGroups])

  // Seed open state once groups are known.
  useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev }
      let changed = false
      for (const group of visibleGroups) {
        if (next[group.id] === undefined) {
          next[group.id] = group.id === 'candidates' || group.id === 'processing'
            || group.items.some((i) => i.id === activeItemId)
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [activeItemId, visibleGroups])

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [activeItemId])

  const toggleGroup = (groupId: string) => {
    setOpenGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }))
  }

  const handleNavigate = (id: NavItemId) => {
    onNavigate(id)
  }

  return (
    <Box
      className="app-shell-root"
      sx={{
        height: { xs: '100dvh', md: '100vh' },
        maxHeight: { xs: '100dvh', md: '100vh' },
        overflow: 'hidden',
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr',
          md: collapsed ? `${SIDEBAR_COLLAPSED}px 1fr` : `${SIDEBAR_EXPANDED}px 1fr`,
        },
        transition: 'grid-template-columns 200ms ease',
        '@media print': {
          display: 'block',
          height: 'auto',
          maxHeight: 'none',
          overflow: 'visible',
        },
      }}
    >
      <ThemeProvider theme={examTheme}>
      <Box
        component="aside"
        className="no-print"
        sx={{
          display: { xs: 'none', md: 'flex' },
          flexDirection: 'column',
          color: isDark ? '#dce6ee' : '#e8f1f6',
          background: sidebarBg,
          borderRight: `1px solid ${sidebarBorder}`,
          boxShadow: isDark
            ? `inset 3px 0 0 ${accent.main}, inset -1px 0 0 rgba(255,255,255,0.04)`
            : 'inset -1px 0 0 rgba(255,255,255,0.04)',
          height: '100vh',
          maxHeight: '100vh',
          overflow: 'hidden',
          position: 'sticky',
          top: 0,
          transition: 'background 200ms ease, border-color 200ms ease, box-shadow 200ms ease, color 200ms ease',
          '@media print': { display: 'none !important' },
        }}
      >
        {/* Brand */}
        <Box
          sx={{
            px: collapsed ? 1 : 2,
            pt: 2,
            pb: 1.75,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {collapsed ? (
            <Stack spacing={1.25} alignItems="center">
              <Tooltip title={`${examNameMr} (${examNameEn})`} placement="right">
                <Box
                  component="img"
                  src={monoLogo}
                  alt="MRS"
                  sx={{
                    width: 42,
                    height: 42,
                    objectFit: 'contain',
                    borderRadius: 2,
                    bgcolor: 'rgba(255,255,255,0.1)',
                    p: 0.6,
                    border: '1px solid rgba(255,255,255,0.12)',
                  }}
                />
              </Tooltip>
              <Tooltip title="Expand menu" placement="right">
                <IconButton
                  size="small"
                  onClick={() => setCollapsed(false)}
                  sx={{
                    color: 'inherit',
                    bgcolor: 'rgba(255,255,255,0.1)',
                    border: '1px solid rgba(255,255,255,0.16)',
                    width: 36,
                    height: 36,
                    '&:hover': { bgcolor: 'rgba(255,255,255,0.18)' },
                  }}
                  aria-label="Expand menu"
                >
                  <MenuRounded fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          ) : (
            <Stack direction="row" spacing={1.25} alignItems="flex-start">
              <Box
                component="img"
                src={monoLogo}
                alt="MRS"
                sx={{
                  width: 44,
                  height: 44,
                  objectFit: 'contain',
                  borderRadius: 2,
                  bgcolor: 'rgba(255,255,255,0.1)',
                  p: 0.6,
                  border: '1px solid rgba(255,255,255,0.12)',
                  flexShrink: 0,
                }}
              />
              <Box sx={{ minWidth: 0, flex: 1, pt: 0.15 }}>
                <Typography
                  sx={{
                    fontFamily: '"Source Serif 4", serif',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    letterSpacing: '0.02em',
                    lineHeight: 1.15,
                  }}
                >
                  MRS Exam
                </Typography>
                <Typography
                  sx={{
                    ...marathiExamSx,
                    mt: 0.4,
                    fontSize: '1.05rem',
                    lineHeight: 1.2,
                    color: '#fff',
                  }}
                >
                  {examNameMr}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{
                    mt: 0.2,
                    display: 'block',
                    opacity: 0.72,
                    fontWeight: 600,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                    fontSize: '0.65rem',
                  }}
                >
                  {examNameEn}
                  {officeLabel ? ` · ${officeLabel}` : ''}
                </Typography>
              </Box>
              <IconButton
                size="small"
                onClick={() => setCollapsed(true)}
                sx={{
                  color: 'rgba(255,255,255,0.75)',
                  mt: -0.25,
                  '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.08)' },
                }}
                aria-label="Collapse menu"
              >
                <MenuOpenRounded fontSize="small" />
              </IconButton>
            </Stack>
          )}
        </Box>

        {/* Nav */}
        <Box
          sx={{
            px: collapsed ? 0.75 : 1.25,
            py: 1.5,
            overflowY: 'auto',
            flex: 1,
            minHeight: 0,
            '&::-webkit-scrollbar': { width: 6 },
            '&::-webkit-scrollbar-thumb': {
              bgcolor: 'rgba(255,255,255,0.18)',
              borderRadius: 8,
            },
            '&::-webkit-scrollbar-track': { bgcolor: 'transparent' },
          }}
        >
          {visibleGroups.map((group, groupIndex) => {
            const GroupIcon = iconForNavGroup(group.id)
            const isOpen = collapsed ? true : Boolean(openGroups[group.id])
            const groupHasActive = group.items.some((i) => i.id === activeItemId)

            return (
              <Box key={group.id} sx={{ mb: collapsed ? 1 : 0.75 }}>
                {!collapsed ? (
                  <Button
                    fullWidth
                    onClick={() => toggleGroup(group.id)}
                    endIcon={isOpen ? <ExpandLessRounded /> : <ExpandMoreRounded />}
                    startIcon={<GroupIcon sx={{ fontSize: 18 }} />}
                    sx={{
                      justifyContent: 'flex-start',
                      color: groupHasActive ? '#fff' : 'rgba(232,241,246,0.7)',
                      px: 1.25,
                      py: 0.85,
                      mb: 0.35,
                      borderRadius: 2,
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      bgcolor: groupHasActive ? 'rgba(255,255,255,0.06)' : 'transparent',
                      '& .MuiButton-endIcon': { ml: 'auto', opacity: 0.65 },
                      '&:hover': {
                        bgcolor: 'rgba(255,255,255,0.08)',
                        color: '#fff',
                      },
                    }}
                  >
                    {group.label}
                  </Button>
                ) : (
                  groupIndex > 0 ? (
                    <Divider sx={{ borderColor: 'rgba(255,255,255,0.08)', mb: 1, mx: 0.5 }} />
                  ) : null
                )}

                <Collapse in={isOpen} timeout={180} unmountOnExit={false}>
                  <Stack spacing={0.35}>
                    {group.items.map((item) => {
                      const active = item.id === activeItemId
                      const ItemIcon = iconForNavItem(item.id)
                      const button = (
                        <Button
                          fullWidth
                          onClick={() => handleNavigate(item.id)}
                          disabled={item.comingSoon}
                          startIcon={
                            collapsed ? undefined : (
                              <ItemIcon sx={{ fontSize: 18, opacity: active ? 1 : 0.85 }} />
                            )
                          }
                          sx={{
                            justifyContent: collapsed ? 'center' : 'flex-start',
                            position: 'relative',
                            color: active ? navActiveColor : navIdleColor,
                            bgcolor: active ? navActiveBg : 'transparent',
                            px: collapsed ? 1 : 1.35,
                            py: 0.95,
                            minHeight: 40,
                            borderRadius: 2,
                            fontWeight: active ? 700 : 550,
                            fontSize: '0.875rem',
                            boxShadow: active
                              ? (isDark ? `0 0 0 1px ${accent.main}66` : '0 6px 16px rgba(0,0,0,0.12)')
                              : 'none',
                            '&::before': active && !collapsed
                              ? {
                                  content: '""',
                                  position: 'absolute',
                                  left: 0,
                                  top: 8,
                                  bottom: 8,
                                  width: 3,
                                  borderRadius: '0 3px 3px 0',
                                  bgcolor: accent.rail,
                                }
                              : undefined,
                            '&:hover': {
                              bgcolor: active ? navActiveBg : (isDark ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.08)'),
                            },
                            '&.Mui-disabled': {
                              color: isDark ? 'rgba(220,230,238,0.28)' : 'rgba(232,241,246,0.32)',
                            },
                            '& .MuiButton-startIcon': {
                              ml: 0.25,
                              mr: 1.1,
                            },
                          }}
                        >
                          {collapsed ? (
                            <ItemIcon sx={{ fontSize: 20 }} />
                          ) : (
                            item.label
                          )}
                          {!collapsed && item.comingSoon ? (
                            <Chip
                              size="small"
                              label="Soon"
                              sx={{
                                ml: 'auto',
                                height: 20,
                                bgcolor: 'rgba(255,255,255,0.12)',
                                color: 'inherit',
                              }}
                            />
                          ) : null}
                        </Button>
                      )

                      return collapsed ? (
                        <Tooltip key={item.id} title={item.label} placement="right">
                          {button}
                        </Tooltip>
                      ) : (
                        <Box key={item.id}>{button}</Box>
                      )
                    })}
                  </Stack>
                </Collapse>
              </Box>
            )
          })}
        </Box>

        {/* Sidebar footer */}
        {!collapsed ? (
          <Box
            sx={{
              px: 2,
              py: 1.5,
              borderTop: '1px solid rgba(255,255,255,0.08)',
              bgcolor: 'rgba(0,0,0,0.12)',
            }}
          >
            <Typography
              variant="caption"
              sx={{ opacity: 0.55, display: 'block', lineHeight: 1.35 }}
            >
              Maharashtra Rashtrabhasha Sabha
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.4 }}>
              Exam operations workspace
            </Typography>
          </Box>
        ) : null}
      </Box>

      <Box
        sx={{
          minWidth: 0,
          minHeight: 0,
          height: { xs: '100dvh', md: '100vh' },
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          '@media print': {
            height: 'auto',
            maxHeight: 'none',
            overflow: 'visible',
            display: 'block',
          },
        }}
      >
        <Box
          component="header"
          className="no-print"
          sx={{
            flexShrink: 0,
            zIndex: 8,
            px: { xs: 2, md: 3 },
            py: 1.5,
            backdropFilter: 'blur(10px)',
            background: isDark ? 'rgba(19, 34, 48, 0.92)' : 'rgba(245, 248, 250, 0.92)',
            borderBottom: `1px solid ${theme.palette.divider}`,
            '@media print': { display: 'none !important' },
          }}
        >
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.5}
            justifyContent="space-between"
            alignItems={{ xs: 'flex-start', md: 'center' }}
          >
            <Box>
              <Typography variant="overline" color="text.secondary">
                Current exam
              </Typography>
              <Stack direction="row" spacing={1} alignItems="baseline" flexWrap="wrap" useFlexGap>
                <Typography
                  variant="h5"
                  sx={{
                    ...marathiExamSx,
                    lineHeight: 1.2,
                    color: accent.main,
                  }}
                >
                  {examNameMr}
                </Typography>
                <Typography variant="h6" sx={{ lineHeight: 1.2, fontWeight: 700, color: accent.main }}>
                  {examNameEn}
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {activeItem?.label ?? (activeItemId === 'home' ? 'Home' : 'Workspace')}
              </Typography>
            </Box>

            <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
              <Tooltip title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}>
                <IconButton
                  size="small"
                  onClick={toggleMode}
                  aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                  sx={{
                    border: `1px solid ${theme.palette.divider}`,
                    borderRadius: 2,
                    color: 'text.primary',
                  }}
                >
                  {isDark ? <LightModeRounded fontSize="small" /> : <DarkModeRounded fontSize="small" />}
                </IconButton>
              </Tooltip>
              <Chip
                label={`${examNameMr} · ${examNameEn}`}
                sx={{
                  fontWeight: 700,
                  bgcolor: accent.main,
                  color: accent.contrastText,
                  '& .MuiChip-label': {
                    fontFamily: '"Noto Sans Devanagari", "IBM Plex Sans", sans-serif',
                  },
                }}
              />
              <Chip
                label={`Session ${session?.sessionNo ?? '-'}`}
                sx={{
                  fontWeight: 800,
                  letterSpacing: 0.2,
                  bgcolor: accent.dark,
                  color: accent.contrastText,
                  boxShadow: `0 0 0 2px ${isDark ? 'rgba(255,255,255,0.18)' : `${accent.main}38`}`,
                  '& .MuiChip-label': {
                    px: 1.25,
                  },
                }}
              />
              <Chip
                label={session?.month?.trim() || 'Month -'}
                variant="outlined"
              />
              <Chip
                icon={session?.isLocked ? <LockRounded /> : <LockOpenRounded />}
                label={session?.isLocked ? 'Result locked' : 'Entry open'}
                color={session?.isLocked ? 'warning' : 'success'}
                variant="outlined"
              />
              <Chip
                label={userId ? `User ${userId}` : 'Signed in'}
                variant="outlined"
              />
              {onSwitchExam ? (
                <Button size="small" variant="text" onClick={onSwitchExam}>
                  Switch exam
                </Button>
              ) : null}
              {onSignOut ? (
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<LogoutRounded />}
                  onClick={onSignOut}
                >
                  Sign out
                </Button>
              ) : null}
            </Stack>
          </Stack>

          {/* Mobile nav */}
          <Box sx={{ display: { xs: 'block', md: 'none' }, mt: 1.5, overflowX: 'auto', pb: 0.5 }}>
            <Stack direction="row" spacing={0.75}>
              {visibleGroups.flatMap((group) => group.items).map((item) => {
                const ItemIcon = iconForNavItem(item.id)
                const active = item.id === activeItemId
                return (
                  <Button
                    key={item.id}
                    size="small"
                    variant={active ? 'contained' : 'outlined'}
                    disabled={item.comingSoon}
                    startIcon={<ItemIcon sx={{ fontSize: 16 }} />}
                    onClick={() => handleNavigate(item.id)}
                    sx={{ whiteSpace: 'nowrap', borderRadius: 999 }}
                  >
                    {item.label}
                  </Button>
                )
              })}
            </Stack>
          </Box>
        </Box>

        <Box
          ref={mainRef}
          component="main"
          sx={{
            p: { xs: 2, md: 3 },
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            borderTop: { xs: `4px solid ${accent.main}`, md: `4px solid ${accent.main}` },
            backgroundImage: isDark
              ? 'none'
              : `linear-gradient(180deg, ${accent.tint} 0%, transparent 72px)`,
            '@media print': {
              p: 0,
              overflow: 'visible',
              height: 'auto',
              maxHeight: 'none',
              minHeight: 0,
              borderTop: 'none',
              backgroundImage: 'none',
            },
          }}
        >
          {children}
        </Box>
      </Box>
      </ThemeProvider>
    </Box>
  )
}
