import { praveenApi } from '../../api/praveen/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
}

export const PraveenBatchInsertPage = ({ defaultSessionNo }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    resolveCentre={(centreNo) => praveenApi.resolveCentre(centreNo)}
    batchInsert={(payload) => praveenApi.batchInsert(payload)}
    messageFromError={praveenApi.messageFromError}
  />
)
