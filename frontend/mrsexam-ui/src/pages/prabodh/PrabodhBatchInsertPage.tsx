import { prabodhApi } from '../../api/prabodh/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
  isLocked?: boolean
}

export const PrabodhBatchInsertPage = ({ defaultSessionNo, isLocked = false }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    isLocked={isLocked}
    resolveCentre={(centreNo) => prabodhApi.resolveCentre(centreNo)}
    batchInsert={(payload) => prabodhApi.batchInsert(payload)}
    listDashNames={(formCentre) => prabodhApi.listDashNames(formCentre)}
    deleteDashNames={(rows) => prabodhApi.deleteDashNames(rows)}
    messageFromError={prabodhApi.messageFromError}
  />
)