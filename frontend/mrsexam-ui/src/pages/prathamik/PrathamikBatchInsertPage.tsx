import { prathamikApi } from '../../api/prathamik/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
  isLocked?: boolean
}

export const PrathamikBatchInsertPage = ({ defaultSessionNo, isLocked = false }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    isLocked={isLocked}
    resolveCentre={(centreNo) => prathamikApi.resolveCentre(centreNo)}
    batchInsert={(payload) => prathamikApi.batchInsert(payload)}
    listDashNames={(formCentre) => prathamikApi.listDashNames(formCentre)}
    deleteDashNames={(rows) => prathamikApi.deleteDashNames(rows)}
    messageFromError={prathamikApi.messageFromError}
  />
)