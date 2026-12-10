import { useEffect, useState } from 'react'

import { clearAuthClaims, loadAuthClaims } from '../auth/permissions'
import { Alert, Card, CardContent, Typography } from '@mui/material'

import { balbodhiniApi, type CurrentSession } from '../api/balbodhini/client'
import { SessionsService, type Session } from '../api/generatedClient'
import { BalbodhiniShell } from '../layout/BalbodhiniShell'
import { PageFrame } from '../layout/PageFrame'
import { defaultNavItemId, findNavItem, type NavItemId } from '../layout/navConfig'
import { MasterMenuPage, type MasterPageKey } from './master/MasterPages'
import { BalbodhiniBatchInsertPage } from './balbodhini/BalbodhiniBatchInsertPage'
import { BalbodhiniFormEntryPage } from './balbodhini/BalbodhiniFormEntryPage'
import {
  BalbodhiniGenerateResultPage,
  BalbodhiniResetLockPage,
} from './balbodhini/BalbodhiniGenerateResultPage'
import { BalbodhiniMarksPage } from './balbodhini/BalbodhiniMarksPage'
import { BalbodhiniRollNumbersPage } from './balbodhini/BalbodhiniRollNumbersPage'
import { BalbodhiniReportsPage, isReportNavId } from './balbodhini/BalbodhiniReportsPage'
import { UserWiseFormsReportPage } from './common/UserWiseFormsReportPage'
import { CentreListReportPage } from './common/CentreListReportPage'
import { CentreLabelsExportPage } from './common/CentreLabelsExportPage'
import { BalbodhiniUpdateMarksPage } from './common/UpdateMarksPages'
import { SelectSessionPage } from './balbodhini/SelectSessionPage'
import { ExamWorkspaceHome } from './common/ExamWorkspaceHome'
import { UserManualPage } from './common/UserManualPage'


const masterPageByNav: Partial<Record<NavItemId, MasterPageKey>> = {
  'master-region': 'Region Master',
  'master-district': 'District Master',
  'master-centre': 'Center Master',
  'master-exam': 'Exam Master',
  'master-paper': 'Paper Master',
  'master-session': 'Session Master',
  'master-user': 'User Master',
}

type Props = {
  onSignOut: () => void
  onSwitchExam?: () => void
}

export const BalbodhiniWorkspace = ({ onSignOut, onSwitchExam }: Props) => {
  const [activeItemId, setActiveItemId] = useState<NavItemId>(defaultNavItemId)
  const [defaultSession, setDefaultSession] = useState<Session | null>(null)
  const [currentSessionMeta, setCurrentSessionMeta] = useState<CurrentSession | null>(null)
  const claims = loadAuthClaims()
  const userId = claims.userId
  const isSupervisor = claims.isSupervisor || claims.role === 'SUPER'
  const isLocked = currentSessionMeta?.isLocked
    ?? (defaultSession?.resgenBalbodhini?.trim().toUpperCase() === 'Y')

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const current = await balbodhiniApi.getCurrentSession()
        if (!mounted) return
        if (current) {
          setCurrentSessionMeta(current)
          setDefaultSession({
            sessionNo: current.sessionNo,
            month: current.month,
            defa: current.defa,
            backup: current.backup,
            resgenBalbodhini: current.resgenBalbodhini,
            resultDate: current.resultDate,
          } as Session)
          return
        }
        const payload = await SessionsService.getApiSessions()
        const list = Array.isArray(payload) ? payload as Session[] : []
        const match = list.find((session) => session.defa?.trim().toUpperCase() === 'Y') ?? null
        setDefaultSession(match)
        setCurrentSessionMeta(null)
      } catch {
        if (mounted) {
          setDefaultSession(null)
          setCurrentSessionMeta(null)
        }
      }
    }
    void load()
    return () => {
      mounted = false
    }
  }, [])

  const handleSignOut = () => {
    clearAuthClaims()
    onSignOut()
  }

  const handleSessionChanged = (session: Session | null) => {
    setDefaultSession(session)
    if (session) {
      setCurrentSessionMeta({
        sessionNo: session.sessionNo,
        month: session.month,
        defa: session.defa,
        backup: session.backup,
        resgenBalbodhini: session.resgenBalbodhini,
        isLocked: session.resgenBalbodhini?.trim().toUpperCase() === 'Y',
        isBackup: session.backup?.trim().toUpperCase() === 'Y',
        resultDate: session.resultDate,
      })
    } else {
      setCurrentSessionMeta(null)
    }
  }

  const refreshSessionLock = async () => {
    try {
      const current = await balbodhiniApi.getCurrentSession()
      if (!current) return
      setCurrentSessionMeta(current)
      setDefaultSession({
        sessionNo: current.sessionNo,
        month: current.month,
        defa: current.defa,
        backup: current.backup,
        resgenBalbodhini: current.resgenBalbodhini,
        resultDate: current.resultDate,
      } as Session)
    } catch {
      // keep existing session state
    }
  }

  const renderContent = () => {
    const masterKey = masterPageByNav[activeItemId]
    if (masterKey) {
      return (
        <PageFrame dense title={masterKey}>
          <MasterMenuPage pageKey={masterKey} />
        </PageFrame>
      )
    }

    switch (activeItemId) {
      case 'home':
        return (
          <ExamWorkspaceHome
            onOpenFormEntry={() => setActiveItemId('form-entry')}
            onOpenUserManual={() => setActiveItemId('user-manual')}
          />
        )
      case 'user-manual':
        return (
          <UserManualPage
            examId="balbodhini"
            examNameEn="Balbodhini"
            examNameMr="बालबोधिनी"
          />
        )
      case 'form-entry':
        return (
          <BalbodhiniFormEntryPage
            defaultSessionNo={defaultSession?.sessionNo}
            isLocked={isLocked}
          />
        )
      case 'marks':
        return (
          <BalbodhiniMarksPage
            defaultSessionNo={defaultSession?.sessionNo}
            isLocked={isLocked}
          />
        )
      case 'set-rolls':
        return <BalbodhiniRollNumbersPage defaultSessionNo={defaultSession?.sessionNo} mode="regular" isLocked={isLocked} />
      case 'aur-rolls':
        return <BalbodhiniRollNumbersPage defaultSessionNo={defaultSession?.sessionNo} mode="aur" isLocked={isLocked} />
      case 'clear-rolls':
        return <BalbodhiniRollNumbersPage defaultSessionNo={defaultSession?.sessionNo} mode="clear" isLocked={isLocked} />
      case 'generate-result':
        return (
          <BalbodhiniGenerateResultPage
            defaultSessionNo={defaultSession?.sessionNo}
            onResultGenerated={() => void refreshSessionLock()}
          />
        )
      case 'select-session':
        return (
          <SelectSessionPage
            currentDefaultSession={defaultSession}
            onDefaultSessionChanged={handleSessionChanged}
          />
        )
      case 'batch-insert':
        return <BalbodhiniBatchInsertPage defaultSessionNo={defaultSession?.sessionNo} isLocked={isLocked} />
      case 'report-centre-list':
        return <CentreListReportPage />
      case 'report-centre-labels':
        return <CentreLabelsExportPage defaultSessionNo={defaultSession?.sessionNo} />
      case 'report-userwise-forms':
        return <UserWiseFormsReportPage defaultSessionNo={defaultSession?.sessionNo} />
      case 'reset-lock':
        return <BalbodhiniResetLockPage onLockReset={() => void refreshSessionLock()} />
      case 'correct-marks':
        return <BalbodhiniUpdateMarksPage />
      default: {
        if (isReportNavId(activeItemId)) {
          return (
            <BalbodhiniReportsPage
              reportId={activeItemId}
              defaultSessionNo={defaultSession?.sessionNo}
            />
          )
        }

        const item = findNavItem(activeItemId)
        return (
          <PageFrame title={item?.label ?? 'Balbodhini'} description={item?.description}>
            <Card>
              <CardContent>
                <Alert severity="info" sx={{ mb: 1.5 }}>
                  This screen is planned for a later Balbodhini milestone.
                </Alert>
                <Typography color="text.secondary">
                  Menu and core candidate / marks / roll / result flows are available now.
                </Typography>
              </CardContent>
            </Card>
          </PageFrame>
        )
      }
    }
  }

  return (
    <BalbodhiniShell
      activeItemId={activeItemId}
      onNavigate={setActiveItemId}
      examId="balbodhini"
      examNameEn="Balbodhini"
      examNameMr="बालबोधिनी"
      session={{
        sessionNo: defaultSession?.sessionNo,
        month: defaultSession?.month,
        isLocked,
      }}
      userId={userId}
      isSupervisor={isSupervisor}
      onSignOut={handleSignOut}
      onSwitchExam={onSwitchExam}
    >
      {renderContent()}
    </BalbodhiniShell>
  )
}
