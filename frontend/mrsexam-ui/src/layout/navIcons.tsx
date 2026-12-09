import type { SvgIconComponent } from '@mui/icons-material'
import {
  AdminPanelSettingsRounded,
  AssignmentIndRounded,
  AssessmentRounded,
  BadgeRounded,
  BookRounded,
  BorderColorRounded,
  BusinessRounded,
  CalendarMonthRounded,
  ChecklistRounded,
  DescriptionRounded,
  EditNoteRounded,
  EventNoteRounded,
  FactCheckRounded,
  FormatListNumberedRounded,
  GradingRounded,
  GroupsRounded,
  HowToRegRounded,
  ListAltRounded,
  LocalOfferRounded,
  LockResetRounded,
  MapRounded,
  MenuBookRounded,
  HomeRounded,
  PeopleAltRounded,
  PlaylistAddCheckRounded,
  PrintRounded,
  SchoolRounded,
  SettingsRounded,
  SummarizeRounded,
  TableChartRounded,
  TuneRounded,
  WorkspacePremiumRounded,
} from '@mui/icons-material'

import type { NavItemId } from './navConfig'

const map: Partial<Record<NavItemId, SvgIconComponent>> = {
  home: HomeRounded,
  'form-entry': EditNoteRounded,
  'batch-insert': PlaylistAddCheckRounded,
  marks: GradingRounded,
  'set-rolls': FormatListNumberedRounded,
  'aur-rolls': HowToRegRounded,
  'clear-rolls': BorderColorRounded,
  'cross-reference': FactCheckRounded,
  'generate-result': AssessmentRounded,
  'select-session': CalendarMonthRounded,
  'master-region': MapRounded,
  'master-district': BusinessRounded,
  'master-centre': SchoolRounded,
  'master-exam': MenuBookRounded,
  'master-paper': BookRounded,
  'master-session': EventNoteRounded,
  'master-user': AdminPanelSettingsRounded,
  'reset-lock': LockResetRounded,
  'correct-marks': TuneRounded,
  'report-userwise-forms': PeopleAltRounded,
  'report-centre-list': ListAltRounded,
  'report-centre-labels': LocalOfferRounded,
  'report-attendance': ChecklistRounded,
  'report-name-list': AssignmentIndRounded,
  'report-result-sheet': SummarizeRounded,
  'report-result-details': DescriptionRounded,
  'report-mark-sheet': TableChartRounded,
  'report-hall-ticket': BadgeRounded,
  'report-certificate': WorkspacePremiumRounded,
  'report-register': PrintRounded,
  'report-ranks': GroupsRounded,
  'report-students-passing': FactCheckRounded,
  'report-lost-by-2': AssessmentRounded,
  'report-centre-wise-students': GroupsRounded,
}

const groupIcons: Record<string, SvgIconComponent> = {
  candidates: EditNoteRounded,
  processing: SettingsRounded,
  masters: TuneRounded,
  supervisor: AdminPanelSettingsRounded,
  reports: PrintRounded,
}

export const iconForNavItem = (id: NavItemId): SvgIconComponent =>
  map[id] ?? DescriptionRounded

export const iconForNavGroup = (groupId: string): SvgIconComponent =>
  groupIcons[groupId] ?? DescriptionRounded
