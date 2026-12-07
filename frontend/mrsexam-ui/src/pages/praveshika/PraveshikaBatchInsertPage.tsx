import { praveshikaApi } from '../../api/praveshika/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
  isLocked?: boolean
}

export const PraveshikaBatchInsertPage = ({ defaultSessionNo, isLocked = false }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    isLocked={isLocked}
    resolveCentre={(centreNo) => praveshikaApi.resolveCentre(centreNo)}
    batchInsert={(payload) => praveshikaApi.batchInsert(payload)}
    listDashNames={(formCentre) => praveshikaApi.listDashNames(formCentre)}
    deleteDashNames={(rows) => praveshikaApi.deleteDashNames(rows)}
    messageFromError={praveshikaApi.messageFromError}
  />
)