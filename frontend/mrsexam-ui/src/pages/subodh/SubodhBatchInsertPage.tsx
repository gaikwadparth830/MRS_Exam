import { subodhApi } from '../../api/subodh/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
}

export const SubodhBatchInsertPage = ({ defaultSessionNo }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    resolveCentre={(centreNo) => subodhApi.resolveCentre(centreNo)}
    batchInsert={(payload) => subodhApi.batchInsert(payload)}
    messageFromError={subodhApi.messageFromError}
  />
)
