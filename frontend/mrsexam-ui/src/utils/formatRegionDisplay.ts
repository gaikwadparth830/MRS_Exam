/** Prefer "12 · पुणे"; fall back to name or number alone. */
export const formatRegionDisplay = (opts: {
  regionNo?: number | null
  regionName?: string | null
  regions?: Array<{ regionNo?: number | null; regionName?: string | null }>
}): string => {
  const no = opts.regionNo == null || Number.isNaN(Number(opts.regionNo))
    ? null
    : Number(opts.regionNo)
  const fromInfo = opts.regionName?.trim() || ''
  const fromMaster = no == null
    ? ''
    : (opts.regions?.find((r) => Number(r.regionNo) === no)?.regionName?.trim() || '')
  const name = fromInfo || fromMaster
  if (name && no != null) return `${no} · ${name}`
  if (name) return name
  if (no != null) return String(no)
  return ''
}

/**
 * Form Entry region line: while a centre is selected, only use that centre's
 * resolved region — never the previous candidate's form.regionNo (e.g. stale Pune).
 */
export const formEntryRegionDisplay = (
  formCentreInfo: { regionNo?: number | null; regionName?: string | null } | null,
  formRegionNo: number | null | undefined,
  regions?: Array<{ regionNo?: number | null; regionName?: string | null }>,
): string => {
  if (formCentreInfo) {
    return formatRegionDisplay({
      regionNo: formCentreInfo.regionNo,
      regionName: formCentreInfo.regionName,
      regions,
    })
  }
  return formatRegionDisplay({
    regionNo: formRegionNo ?? null,
    regions,
  })
}
