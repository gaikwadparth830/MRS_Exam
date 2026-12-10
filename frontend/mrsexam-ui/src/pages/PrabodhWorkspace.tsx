import { useEffect, useState } from 'react'

import { clearAuthClaims, loadAuthClaims } from '../auth/permissions'
import { Alert, Card, CardContent, Typography } from '@mui/material'

import { prabodhApi, type CurrentSession } from '../api/prabodh/client'
import { SessionsService, type Session } from '../api/generatedClient'
import { BalbodhiniShell } from '../layout/BalbodhiniShell'
import { PageFrame } from '../layout/PageFrame'
import { defaultNavItemId, findNavItem, prabodhNav, type NavItemId } from '../layout/navConfig'
import { MasterMenuPage, type MasterPageKey } from './master/MasterPages'
import { PrabodhBatchInsertPage } from './prabodh/PrabodhBatchInsertPage'
import { PrabodhFormEntryPage } from './prabodh/PrabodhFormEntryPage'
import {
  PrabodhGenerateResultPage,
  PrabodhResetLockPage,
} from './prabodh/PrabodhGenerateResultPage'
import { PrabodhMarksPage } from './prabodh/PrabodhMarksPage'
import { PrabodhRollNumbersPage } from './prabodh/PrabodhRollNumbersPage'
import { PrabodhReportsPage, isReportNavId } from './prabodh/PrabodhReportsPage'
import { UserWiseFormsReportPage } from './common/UserWiseFormsReportPage'
import { CentreListReportPage } from './common/CentreListReportPage'
import { CentreLabelsExportPage } from './common/CentreLabelsExportPage'
import { PrabodhUpdateMarksPage } from './common/UpdateMarksPages'
import { SelectSessionPage } from './prabodh/SelectSessionPage'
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
  onSwitchExam: () => void
}

export const PrabodhWorkspace = ({ onSignOut, onSwitchExam }: Props) => {
  const [activeItemId, setActiveItemId] = useState<NavItemId>(defaultNavItemId)
  const [defaultSession, setDefaultSession] = useState<Session | null>(null)
  const [currentSessionMeta, setCurrentSessionMeta] = useState<CurrentSession | null>(null)
  const claims = loadAuthClaims()
  const userId = claims.userId
  const isSupervisor = claims.isSupervisor || claims.role === 'SUPER'
  const isLocked = currentSessionMeta?.isLockedPrabodh
    ?? (defaultSession?.resgenPrabodh?.trim().toUpperCase() === 'Y')

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const current = await prabodhApi.getCurrentSession()
        if (!mounted) return
        if (current) {
          setCurrentSessionMeta(current)
          setDefaultSession({
            sessionNo: current.sessionNo,
            month: current.month,
            defa: current.defa,
            backup: current.backup,
            resgenPrabodh: current.resgenPrabodh,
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
        resgenPrabodh: session.resgenPrabodh,
        isLocked: false,
        isLockedPrabodh: session.resgenPrabodh?.trim().toUpperCase() === 'Y',
        isBackup: session.backup?.trim().toUpperCase() === 'Y',
        resultDate: session.resultDate,
      })
    } else {
      setCurrentSessionMeta(null)
    }
  }

  const refreshSessionLock = async () => {
    try {
      const current = await prabodhApi.getCurrentSession()
      if (!current) return
      setCurrentSessionMeta(current)
      setDefaultSession({
        sessionNo: current.sessionNo,
        month: current.month,
        defa: current.defa,
        backup: current.backup,
        resgenPrabodh: current.resgenPrabodh,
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
            examId="prabodh"
            examNameEn="Prabodh"
            examNameMr="प्रबोध"
          />
        )
      case 'form-entry':
        return (
          <PrabodhFormEntryPage
            defaultSessionNo={defaultSession?.sessionNo}
            isLocked={isLocked}
          />
        )
      case 'marks':
        return (
          <PrabodhMarksPage
            defaultSessionNo={defaultSession?.sessionNo}
            isLocked={isLocked}
          />
        )
      case 'set-rolls':
        return <PrabodhRollNumbersPage defaultSessionNo={defaultSession?.sessionNo} mode="regular" isLocked={isLocked} />
      case 'aur-rolls':
        return <PrabodhRollNumbersPage defaultSessionNo={defaultSession?.sessionNo} mode="aur" isLocked={isLocked} />
      case 'clear-rolls':
        return <PrabodhRollNumbersPage defaultSessionNo={defaultSession?.sessionNo} mode="clear" isLocked={isLocked} />
      case 'generate-result':
        return (
          <PrabodhGenerateResultPage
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
        return <PrabodhBatchInsertPage defaultSessionNo={defaultSession?.sessionNo} isLocked={isLocked} />
      case 'report-centre-list':
        return <CentreListReportPage />
      case 'report-centre-labels':
        return <CentreLabelsExportPage defaultSessionNo={defaultSession?.sessionNo} />
      case 'report-userwise-forms':
        return <UserWiseFormsReportPage defaultSessionNo={defaultSession?.sessionNo} />
      case 'reset-lock':
        return <PrabodhResetLockPage onLockReset={() => void refreshSessionLock()} />
      case 'correct-marks':
        return <PrabodhUpdateMarksPage />
      default: {
        if (isReportNavId(activeItemId)) {
          return (
            <PrabodhReportsPage
              reportId={activeItemId}
              defaultSessionNo={defaultSession?.sessionNo}
            />
          )
        }

        const item = findNavItem(activeItemId, prabodhNav)
        return (
          <PageFrame title={item?.label ?? 'Prabodh'} description={item?.description}>
            <Card>
              <CardContent>
                <Alert severity="info" sx={{ mb: 1.5 }}>
                  This Prabodh screen is planned for a later milestone.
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
      navGroups={prabodhNav}
      examId="prabodh"
      examNameEn="Prabodh"
      examNameMr="प्रबोध"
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