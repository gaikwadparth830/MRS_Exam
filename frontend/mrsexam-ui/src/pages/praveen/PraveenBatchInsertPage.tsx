import { praveenApi } from '../../api/praveen/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
  isLocked?: boolean
}

export const PraveenBatchInsertPage = ({ defaultSessionNo, isLocked = false }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    isLocked={isLocked}
    resolveCentre={(centreNo) => praveenApi.resolveCentre(centreNo)}
    batchInsert={(payload) => praveenApi.batchInsert(payload)}
    messageFromError={praveenApi.messageFromError}
  />
)