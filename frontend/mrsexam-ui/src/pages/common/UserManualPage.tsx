import { useEffect, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material'
import MenuBookRounded from '@mui/icons-material/MenuBookRounded'
import PrintRounded from '@mui/icons-material/PrintRounded'
import RefreshRounded from '@mui/icons-material/RefreshRounded'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

import { PageFrame } from '../../layout/PageFrame'
import type { ExamModuleId } from '../../theme/examAccents'

type Props = {
  examId: ExamModuleId
  examNameEn: string
  examNameMr: string
}

const manualFileByExam: Record<ExamModuleId, string> = {
  balbodhini: 'balbodhini.md',
  prathamik: 'prathamik.md',
  praveshika: 'praveshika.md',
  subodh: 'subodh.md',
  prabodh: 'prabodh.md',
  praveen: 'praveen.md',
  pandit: 'pandit.md',
  sambhashan: 'sambhashan.md',
}

export const UserManualPage = ({ examId, examNameEn, examNameMr }: Props) => {
  const [markdown, setMarkdown] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    setError(null)
    const file = manualFileByExam[examId]
    try {
      const response = await fetch(`/user-manuals/${file}`)
      if (!response.ok) throw new Error(`Manual not found (${response.status})`)
      setMarkdown(await response.text())
    } catch (err) {
      setMarkdown('')
      setError(err instanceof Error ? err.message : 'Unable to load user manual.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [examId])

  return (
    <PageFrame
      title="User Manual"
      description={`${examNameMr} / ${examNameEn} — मराठी वापरकर्ता मार्गदर्शिका`}
      actions={
        <Stack direction="row" spacing={1}>
          <Button
            size="small"
            variant="outlined"
            startIcon={<RefreshRounded />}
            onClick={() => void load()}
            disabled={loading}
          >
            Reload
          </Button>
          <Button
            size="small"
            variant="contained"
            startIcon={<PrintRounded />}
            onClick={() => window.print()}
            disabled={loading || Boolean(error)}
          >
            Print / PDF
          </Button>
        </Stack>
      }
    >
      <Box
        sx={{
          border: '1px solid',
          borderColor: 'divider',
          borderRadius: 2,
          bgcolor: (t) => (t.palette.mode === 'dark' ? 'background.paper' : '#fff'),
          p: { xs: 2, md: 3 },
          minHeight: 280,
        }}
      >
        {loading ? (
          <Stack alignItems="center" justifyContent="center" spacing={1.5} sx={{ py: 8 }}>
            <CircularProgress size={28} />
            <Typography color="text.secondary">मार्गदर्शिका लोड होत आहे…</Typography>
          </Stack>
        ) : null}

        {error ? (
          <Alert
            severity="error"
            action={
              <Button color="inherit" size="small" onClick={() => void load()}>
                Retry
              </Button>
            }
          >
            {error}
          </Alert>
        ) : null}

        {!loading && !error ? (
          <Box
            className="user-manual-print"
            sx={{
              fontFamily: '"Noto Sans Devanagari", "IBM Plex Sans", sans-serif',
              color: 'text.primary',
              '& h1': {
                fontFamily: '"Source Serif 4", "Noto Serif Devanagari", serif',
                fontSize: '1.75rem',
                fontWeight: 700,
                mt: 0,
                mb: 1.5,
                color: 'primary.main',
              },
              '& h2': {
                fontFamily: '"Source Serif 4", "Noto Serif Devanagari", serif',
                fontSize: '1.25rem',
                fontWeight: 700,
                mt: 3,
                mb: 1,
                pb: 0.5,
                borderBottom: '1px solid',
                borderColor: 'divider',
              },
              '& h3': {
                fontSize: '1.05rem',
                fontWeight: 700,
                mt: 2,
                mb: 0.75,
              },
              '& p, & li': {
                lineHeight: 1.7,
                fontSize: '0.98rem',
              },
              '& ul, & ol': {
                pl: 2.5,
                mb: 1.5,
              },
              '& blockquote': {
                m: 0,
                mb: 1.5,
                pl: 1.5,
                borderLeft: '3px solid',
                borderColor: 'primary.main',
                color: 'text.secondary',
              },
              '& code': {
                fontFamily: 'ui-monospace, Consolas, monospace',
                fontSize: '0.88em',
                px: 0.6,
                py: 0.15,
                borderRadius: 1,
                bgcolor: (t) =>
                  t.palette.mode === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(11,79,108,0.08)',
              },
              '& pre': {
                p: 1.5,
                borderRadius: 1.5,
                overflow: 'auto',
                bgcolor: (t) =>
                  t.palette.mode === 'dark' ? 'rgba(0,0,0,0.35)' : 'rgba(11,79,108,0.06)',
                border: '1px solid',
                borderColor: 'divider',
              },
              '& pre code': {
                p: 0,
                bgcolor: 'transparent',
              },
              '& table': {
                width: '100%',
                borderCollapse: 'collapse',
                mb: 2,
                fontSize: '0.92rem',
              },
              '& th, & td': {
                border: '1px solid',
                borderColor: 'divider',
                px: 1.25,
                py: 0.85,
                textAlign: 'left',
                verticalAlign: 'top',
              },
              '& th': {
                bgcolor: (t) =>
                  t.palette.mode === 'dark' ? 'rgba(94,179,212,0.12)' : 'rgba(11,79,108,0.06)',
                fontWeight: 700,
              },
              '& hr': {
                border: 0,
                borderTop: '1px solid',
                borderColor: 'divider',
                my: 2.5,
              },
              '& a': {
                color: 'primary.main',
              },
            }}
          >
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }} className="no-print">
              <MenuBookRounded color="primary" />
              <Typography variant="subtitle2" color="text.secondary">
                ही मार्गदर्शिका फक्त सध्याच्या परीक्षेसाठी आहे.
              </Typography>
            </Stack>
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
          </Box>
        ) : null}
      </Box>
    </PageFrame>
  )
}
