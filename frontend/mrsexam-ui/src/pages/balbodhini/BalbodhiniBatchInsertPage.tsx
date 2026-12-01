import { balbodhiniApi } from '../../api/balbodhini/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
}

export const BalbodhiniBatchInsertPage = ({ defaultSessionNo }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    resolveCentre={(centreNo) => balbodhiniApi.resolveCentre(centreNo)}
    batchInsert={(payload) => balbodhiniApi.batchInsert(payload)}
    messageFromError={balbodhiniApi.messageFromError}
  />
)
