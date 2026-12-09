import { Alert } from '@mui/material'

type Props = {
  error?: string | null
  success?: string | null
  onCloseSuccess?: () => void
  onCloseError?: () => void
}

/** Prominent save/error banners for form-entry operator console. */
export const FormEntryFeedback = ({
  error,
  success,
  onCloseSuccess,
  onCloseError,
}: Props) => (
  <>
    {error ? (
      <Alert severity="error" variant="filled" onClose={onCloseError} sx={{ fontWeight: 600 }}>
        {error}
      </Alert>
    ) : null}
    {success ? (
      <Alert severity="success" variant="filled" onClose={onCloseSuccess} sx={{ fontWeight: 600 }}>
        {success}
      </Alert>
    ) : null}
  </>
)
