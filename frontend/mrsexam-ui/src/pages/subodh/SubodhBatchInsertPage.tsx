import { subodhApi } from '../../api/subodh/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
  isLocked?: boolean
}

export const SubodhBatchInsertPage = ({ defaultSessionNo, isLocked = false }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    isLocked={isLocked}
    resolveCentre={(centreNo) => subodhApi.resolveCentre(centreNo)}
    batchInsert={(payload) => subodhApi.batchInsert(payload)}
    listDashNames={(formCentre) => subodhApi.listDashNames(formCentre)}
    deleteDashNames={(rows) => subodhApi.deleteDashNames(rows)}
    messageFromError={subodhApi.messageFromError}
  />
)