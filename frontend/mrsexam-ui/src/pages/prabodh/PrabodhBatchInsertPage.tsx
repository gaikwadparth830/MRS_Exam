import { prabodhApi } from '../../api/prabodh/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
}

export const PrabodhBatchInsertPage = ({ defaultSessionNo }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    resolveCentre={(centreNo) => prabodhApi.resolveCentre(centreNo)}
    batchInsert={(payload) => prabodhApi.batchInsert(payload)}
    messageFromError={prabodhApi.messageFromError}
  />
)
