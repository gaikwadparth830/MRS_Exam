import { balbodhiniApi } from '../../api/balbodhini/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
  isLocked?: boolean
}

export const BalbodhiniBatchInsertPage = ({ defaultSessionNo, isLocked = false }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    isLocked={isLocked}
    resolveCentre={(centreNo) => balbodhiniApi.resolveCentre(centreNo)}
    batchInsert={(payload) => balbodhiniApi.batchInsert(payload)}
    messageFromError={balbodhiniApi.messageFromError}
  />
)