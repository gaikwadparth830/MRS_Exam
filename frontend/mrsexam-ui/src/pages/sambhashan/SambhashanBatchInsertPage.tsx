import { sambhashanApi } from '../../api/sambhashan/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
  isLocked?: boolean
}

export const SambhashanBatchInsertPage = ({ defaultSessionNo, isLocked = false }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    isLocked={isLocked}
    resolveCentre={(centreNo) => sambhashanApi.resolveCentre(centreNo)}
    batchInsert={(payload) => sambhashanApi.batchInsert(payload)}
    listDashNames={(formCentre) => sambhashanApi.listDashNames(formCentre)}
    deleteDashNames={(rows) => sambhashanApi.deleteDashNames(rows)}
    messageFromError={sambhashanApi.messageFromError}
  />
)