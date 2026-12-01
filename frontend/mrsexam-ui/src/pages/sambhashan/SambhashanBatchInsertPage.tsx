import { sambhashanApi } from '../../api/sambhashan/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
}

export const SambhashanBatchInsertPage = ({ defaultSessionNo }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    resolveCentre={(centreNo) => sambhashanApi.resolveCentre(centreNo)}
    batchInsert={(payload) => sambhashanApi.batchInsert(payload)}
    messageFromError={sambhashanApi.messageFromError}
  />
)
