import { useEffect, useState } from 'react'

import { clearAuthClaims, loadAuthClaims } from '../auth/permissions'
import { Alert, Card, CardContent, Typography } from '@mui/material'

import { prathamikApi, type CurrentSession } from '../api/prathamik/client'
import { SessionsService, type Session } from '../api/generatedClient'
import { BalbodhiniShell } from '../layout/BalbodhiniShell'
import { PageFrame } from '../layout/PageFrame'
import { defaultNavItemId, findNavItem, prathamikNav, type NavItemId } from '../layout/navConfig'
import { MasterMenuPage, type MasterPageKey } from './master/MasterPages'
import { PrathamikBatchInsertPage } from './prathamik/PrathamikBatchInsertPage'
import { PrathamikFormEntryPage } from './prathamik/PrathamikFormEntryPage'
import {
  PrathamikGenerateResultPage,
  PrathamikResetLockPage,
} from './prathamik/PrathamikGenerateResultPage'
import { PrathamikMarksPage } from './prathamik/PrathamikMarksPage'
import { PrathamikRollNumbersPage } from './prathamik/PrathamikRollNumbersPage'
import { PrathamikReportsPage, isReportNavId } from './prathamik/PrathamikReportsPage'
import { UserWiseFormsReportPage } from './common/UserWiseFormsReportPage'
import { CentreListReportPage } from './common/CentreListReportPage'
import { CentreLabelsExportPage } from './common/CentreLabelsExportPage'
import { PrathamikUpdateMarksPage } from './common/UpdateMarksPages'
import { SelectSessionPage } from './prathamik/SelectSessionPage'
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

export const PrathamikWorkspace = ({ onSignOut, onSwitchExam }: Props) => {
  const [activeItemId, setActiveItemId] = useState<NavItemId>(defaultNavItemId)
  const [defaultSession, setDefaultSession] = useState<Session | null>(null)
  const [currentSessionMeta, setCurrentSessionMeta] = useState<CurrentSession | null>(null)
  const claims = loadAuthClaims()
  const userId = claims.userId
  const isSupervisor = claims.isSupervisor || claims.role === 'SUPER'
  const isLocked = currentSessionMeta?.isLockedPrathamik
    ?? (defaultSession?.resgenPrathamik?.trim().toUpperCase() === 'Y')

  useEffect(() => {
    let mounted = true
    const load = async () => {
      try {
        const current = await prathamikApi.getCurrentSession()
        if (!mounted) return
        if (current) {
          setCurrentSessionMeta(current)
          setDefaultSession({
            sessionNo: current.sessionNo,
            month: current.month,
            defa: current.defa,
            backup: current.backup,
            resgenPrathamik: current.resgenPrathamik,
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
        resgenPrathamik: session.resgenPrathamik,
        isLocked: false,
        isLockedPrathamik: session.resgenPrathamik?.trim().toUpperCase() === 'Y',
        isBackup: session.backup?.trim().toUpperCase() === 'Y',
        resultDate: session.resultDate,
      })
    } else {
      setCurrentSessionMeta(null)
    }
  }

  const refreshSessionLock = async () => {
    try {
      const current = await prathamikApi.getCurrentSession()
      if (!current) return
      setCurrentSessionMeta(current)
      setDefaultSession({
        sessionNo: current.sessionNo,
        month: current.month,
        defa: current.defa,
        backup: current.backup,
        resgenPrathamik: current.resgenPrathamik,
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
            examId="prathamik"
            examNameEn="Prathamik"
            examNameMr="प्राथमिक"
          />
        )
      case 'form-entry':
        return (
          <PrathamikFormEntryPage
            defaultSessionNo={defaultSession?.sessionNo}
            isLocked={isLocked}
          />
        )
      case 'marks':
        return (
          <PrathamikMarksPage
            defaultSessionNo={defaultSession?.sessionNo}
            isLocked={isLocked}
          />
        )
      case 'set-rolls':
        return <PrathamikRollNumbersPage defaultSessionNo={defaultSession?.sessionNo} mode="regular" isLocked={isLocked} />
      case 'aur-rolls':
        return <PrathamikRollNumbersPage defaultSessionNo={defaultSession?.sessionNo} mode="aur" isLocked={isLocked} />
      case 'clear-rolls':
        return <PrathamikRollNumbersPage defaultSessionNo={defaultSession?.sessionNo} mode="clear" isLocked={isLocked} />
      case 'generate-result':
        return (
          <PrathamikGenerateResultPage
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
        return <PrathamikBatchInsertPage defaultSessionNo={defaultSession?.sessionNo} isLocked={isLocked} />
      case 'report-centre-list':
        return <CentreListReportPage />
      case 'report-centre-labels':
        return <CentreLabelsExportPage defaultSessionNo={defaultSession?.sessionNo} />
      case 'report-userwise-forms':
        return <UserWiseFormsReportPage defaultSessionNo={defaultSession?.sessionNo} />
      case 'reset-lock':
        return <PrathamikResetLockPage onLockReset={() => void refreshSessionLock()} />
      case 'correct-marks':
        return <PrathamikUpdateMarksPage />
      default: {
        if (isReportNavId(activeItemId)) {
          return (
            <PrathamikReportsPage
              reportId={activeItemId}
              defaultSessionNo={defaultSession?.sessionNo}
            />
          )
        }

        const item = findNavItem(activeItemId, prathamikNav)
        return (
          <PageFrame title={item?.label ?? 'Prathamik'} description={item?.description}>
            <Card>
              <CardContent>
                <Alert severity="info" sx={{ mb: 1.5 }}>
                  This Prathamik screen is planned for a later milestone.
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
      navGroups={prathamikNav}
      examId="prathamik"
      examNameEn="Prathamik"
      examNameMr="प्राथमिक"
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
