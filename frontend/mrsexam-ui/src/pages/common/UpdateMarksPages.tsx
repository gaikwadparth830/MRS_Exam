import { balbodhiniApi } from '../../api/balbodhini/client'
import { panditApi } from '../../api/pandit/client'
import { prabodhApi } from '../../api/prabodh/client'
import { prathamikApi } from '../../api/prathamik/client'
import { praveenApi } from '../../api/praveen/client'
import { praveshikaApi } from '../../api/praveshika/client'
import { sambhashanApi } from '../../api/sambhashan/client'
import { subodhApi } from '../../api/subodh/client'
import { UpdateMarksForm, type MarkFieldDef } from '../../components/UpdateMarksForm'

const paper1: MarkFieldDef[] = [
  { key: 'paper1', label: 'Paper 1', responseKey: 'marks1' },
]

const sambhashanOral: MarkFieldDef[] = [
  { key: 'paper1', label: 'Oral', responseKey: 'marks1' },
]

const paper12: MarkFieldDef[] = [
  { key: 'paper1', label: 'Paper 1', responseKey: 'marks1' },
  { key: 'paper2', label: 'Paper 2', responseKey: 'marks2' },
]

const prabodhFields: MarkFieldDef[] = [
  { key: 'paper1', label: 'Paper 1', responseKey: 'marks1' },
  { key: 'paper2', label: 'Paper 2', responseKey: 'marks2' },
  { key: 'paper3', label: 'Paper 3', responseKey: 'marks3' },
  { key: 'oralMarks', label: 'Oral', responseKey: 'oralMarks' },
]

const praveenFields: MarkFieldDef[] = [
  { key: 'paper1', label: 'Paper 1', responseKey: 'marks1' },
  { key: 'paper2', label: 'Paper 2', responseKey: 'marks2' },
  { key: 'paper3', label: 'Paper 3', responseKey: 'marks3' },
  { key: 'paper4', label: 'Paper 4', responseKey: 'marks4' },
  { key: 'paper5', label: 'Paper 5', responseKey: 'marks5' },
  { key: 'oralMarks', label: 'Oral', responseKey: 'oralMarks' },
  { key: 'regLang', label: 'Reg Lang / Project', responseKey: 'regLang' },
]

const panditFields: MarkFieldDef[] = [
  { key: 'paper1', label: 'Paper 1', responseKey: 'marks1' },
  { key: 'paper2', label: 'Paper 2', responseKey: 'marks2' },
  { key: 'paper3', label: 'Paper 3', responseKey: 'marks3' },
  { key: 'paper4', label: 'Paper 4', responseKey: 'marks4' },
  { key: 'paper5', label: 'Paper 5', responseKey: 'marks5' },
  { key: 'paper6', label: 'Paper 6', responseKey: 'marks6' },
  { key: 'paper7', label: 'Paper 7', responseKey: 'marks7' },
  { key: 'paper8', label: 'Paper 8', responseKey: 'marks8' },
  { key: 'oralMarks', label: 'Oral', responseKey: 'oralMarks' },
]

export const BalbodhiniUpdateMarksPage = () => (
  <UpdateMarksForm
    examLabel="Balbodhini"
    fields={paper1}
    totalFromKeys={['paper1']}
    getCorrection={balbodhiniApi.getCorrection}
    saveCorrection={balbodhiniApi.saveCorrection}
    messageFromError={balbodhiniApi.messageFromError}
  />
)

export const PrathamikUpdateMarksPage = () => (
  <UpdateMarksForm
    examLabel="Prathamik"
    fields={paper1}
    totalFromKeys={['paper1']}
    getCorrection={prathamikApi.getCorrection}
    saveCorrection={prathamikApi.saveCorrection}
    messageFromError={prathamikApi.messageFromError}
  />
)

export const SambhashanUpdateMarksPage = () => (
  <UpdateMarksForm
    examLabel="Sambhashan"
    fields={sambhashanOral}
    totalFromKeys={['paper1']}
    getCorrection={sambhashanApi.getCorrection}
    saveCorrection={sambhashanApi.saveCorrection}
    messageFromError={sambhashanApi.messageFromError}
  />
)

export const PraveshikaUpdateMarksPage = () => (
  <UpdateMarksForm
    examLabel="Praveshika"
    fields={paper12}
    totalFromKeys={['paper1', 'paper2']}
    getCorrection={praveshikaApi.getCorrection}
    saveCorrection={praveshikaApi.saveCorrection}
    messageFromError={praveshikaApi.messageFromError}
  />
)

export const SubodhUpdateMarksPage = () => (
  <UpdateMarksForm
    examLabel="Subodh"
    fields={paper12}
    totalFromKeys={['paper1', 'paper2']}
    getCorrection={subodhApi.getCorrection}
    saveCorrection={subodhApi.saveCorrection}
    messageFromError={subodhApi.messageFromError}
  />
)

export const PrabodhUpdateMarksPage = () => (
  <UpdateMarksForm
    examLabel="Prabodh"
    fields={prabodhFields}
    totalFromKeys={['paper1', 'paper2', 'paper3']}
    getCorrection={prabodhApi.getCorrection}
    saveCorrection={prabodhApi.saveCorrection}
    messageFromError={prabodhApi.messageFromError}
  />
)

export const PraveenUpdateMarksPage = () => (
  <UpdateMarksForm
    examLabel="Praveen"
    fields={praveenFields}
    totalFromKeys={['paper1', 'paper2', 'paper3', 'paper4', 'paper5']}
    getCorrection={praveenApi.getCorrection}
    saveCorrection={praveenApi.saveCorrection}
    messageFromError={praveenApi.messageFromError}
  />
)

export const PanditUpdateMarksPage = () => (
  <UpdateMarksForm
    examLabel="Pandit"
    requiresRegion={false}
    fields={panditFields}
    totalFromKeys={['paper1', 'paper2', 'paper3', 'paper4', 'paper5', 'paper6', 'paper7']}
    getCorrection={panditApi.getCorrection}
    saveCorrection={panditApi.saveCorrection}
    messageFromError={panditApi.messageFromError}
  />
)
