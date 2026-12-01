import { praveshikaApi } from '../../api/praveshika/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
}

export const PraveshikaBatchInsertPage = ({ defaultSessionNo }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    resolveCentre={(centreNo) => praveshikaApi.resolveCentre(centreNo)}
    batchInsert={(payload) => praveshikaApi.batchInsert(payload)}
    messageFromError={praveshikaApi.messageFromError}
  />
)
