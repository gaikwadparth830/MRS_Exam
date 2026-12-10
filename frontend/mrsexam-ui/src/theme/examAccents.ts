/** Per-exam accent so operators can tell which exam is open after switching. */
export type ExamModuleId =
  | 'balbodhini'
  | 'prathamik'
  | 'praveshika'
  | 'subodh'
  | 'prabodh'
  | 'praveen'
  | 'pandit'
  | 'sambhashan'

export type ExamAccent = {
  /** Primary accent (chips, buttons, header name) */
  main: string
  dark: string
  light: string
  contrastText: string
  /** Soft background tint (exam select cards, home hints) */
  tint: string
  /** Sidebar gradient */
  sidebarFrom: string
  sidebarTo: string
  /** Active-nav rail / highlight strip */
  rail: string
}

export const examAccents: Record<ExamModuleId, ExamAccent> = {
  balbodhini: {
    main: '#0B7A75',
    dark: '#065A56',
    light: '#14A39C',
    contrastText: '#f4fffe',
    tint: '#e6f5f4',
    sidebarFrom: '#043f3c',
    sidebarTo: '#0B7A75',
    rail: '#5eead4',
  },
  prathamik: {
    main: '#0B4F6C',
    dark: '#07384d',
    light: '#1a6f92',
    contrastText: '#f7fafc',
    tint: '#e8f2f7',
    sidebarFrom: '#062f42',
    sidebarTo: '#0b5474',
    rail: '#7dd3fc',
  },
  praveshika: {
    main: '#3D5A80',
    dark: '#2B405C',
    light: '#5C7A9E',
    contrastText: '#f5f8fc',
    tint: '#eef2f7',
    sidebarFrom: '#1e2f45',
    sidebarTo: '#3D5A80',
    rail: '#93c5fd',
  },
  subodh: {
    main: '#2D6A4F',
    dark: '#1B4332',
    light: '#40916C',
    contrastText: '#f3faf6',
    tint: '#eef5e6',
    sidebarFrom: '#14281f',
    sidebarTo: '#2D6A4F',
    rail: '#86efac',
  },
  prabodh: {
    main: '#B86E00',
    dark: '#8A5200',
    light: '#D97706',
    contrastText: '#fffaf0',
    tint: '#f8f0e6',
    sidebarFrom: '#4a2e00',
    sidebarTo: '#B86E00',
    rail: '#fcd34d',
  },
  praveen: {
    main: '#9A3412',
    dark: '#7C2D12',
    light: '#C2410C',
    contrastText: '#fff7ed',
    tint: '#f8eee8',
    sidebarFrom: '#3f1408',
    sidebarTo: '#9A3412',
    rail: '#fdba74',
  },
  pandit: {
    main: '#6B3FA0',
    dark: '#4C2C71',
    light: '#8B5CF6',
    contrastText: '#faf5ff',
    tint: '#f3eef9',
    sidebarFrom: '#2e1648',
    sidebarTo: '#6B3FA0',
    rail: '#d8b4fe',
  },
  sambhashan: {
    main: '#1F6F78',
    dark: '#155E66',
    light: '#2A9AA3',
    contrastText: '#f0fafa',
    tint: '#e8f4f5',
    sidebarFrom: '#0f3a3f',
    sidebarTo: '#1F6F78',
    rail: '#5eead4',
  },
}

export const getExamAccent = (examId: ExamModuleId | string | undefined): ExamAccent =>
  examAccents[(examId as ExamModuleId) in examAccents ? (examId as ExamModuleId) : 'prathamik']
