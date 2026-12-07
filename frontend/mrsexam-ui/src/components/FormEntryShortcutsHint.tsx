import { Typography } from '@mui/material'

/** Compact reminder under Form Entry toolbar — same for every exam. */
export const FormEntryShortcutsHint = () => (
  <Typography variant="caption" color="text.secondary" sx={{ display: 'block', lineHeight: 1.4 }}>
    Shortcuts: F2 / Alt+N new · Alt+S / Ctrl+S save · F4 / Alt+E update · Esc undo · Ctrl+Del delete ·
    Alt+←/→ prev/next · F3 search · Enter next field (last saves). Click in the form first so keys go to the page.
  </Typography>
)
