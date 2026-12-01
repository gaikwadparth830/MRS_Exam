import { prathamikApi } from '../../api/prathamik/client'
import { BatchInsertForm } from '../../components/BatchInsertForm'

type Props = {
  defaultSessionNo?: number
}

export const PrathamikBatchInsertPage = ({ defaultSessionNo }: Props) => (
  <BatchInsertForm
    defaultSessionNo={defaultSessionNo}
    resolveCentre={(centreNo) => prathamikApi.resolveCentre(centreNo)}
    batchInsert={(payload) => prathamikApi.batchInsert(payload)}
    messageFromError={prathamikApi.messageFromError}
  />
)
