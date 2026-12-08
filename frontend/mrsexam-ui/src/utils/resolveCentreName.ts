import type { Center } from '../api/generatedClient'
import { normalizeCentreCode } from './marathiTransliterate'

/** Resolve display centre name from header fields + centres master list. */
export const resolveCentreName = (
  centres: Center[],
  centreNo?: string | null,
  centreName?: string | null,
  examCentre?: string | null,
): string | null => {
  const fromHeader = (centreName ?? '').trim()
  // Ignore values that are only a centre code (legacy footers show name only).
  const codeHint = normalizeCentreCode(centreNo || examCentre || '')
  if (fromHeader && (!codeHint || normalizeCentreCode(fromHeader) !== codeHint)) {
    return fromHeader
  }

  const code = normalizeCentreCode(centreNo || examCentre || '')
  if (!code) return fromHeader || null

  const hit = centres.find((centre) => normalizeCentreCode(centre.centreNo ?? '') === code)
  const name = (hit?.centreName ?? '').trim()
  return name || fromHeader || null
}
