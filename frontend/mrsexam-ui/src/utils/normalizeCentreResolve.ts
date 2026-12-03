/** Accept camelCase or PascalCase centre-resolve payloads. */
export const normalizeCentreResolve = <T extends Record<string, unknown>>(raw: T) => {
  const pick = <V,>(camel: string, pascal: string): V | undefined =>
    (raw[camel] as V | undefined) ?? (raw[pascal] as V | undefined)

  return {
    ...raw,
    centreNo: String(pick<string>('centreNo', 'CentreNo') ?? ''),
    centreName: pick<string | null>('centreName', 'CentreName') ?? null,
    city: pick<string | null>('city', 'City') ?? null,
    display: pick<string | null>('display', 'Display') ?? null,
    districtName: pick<string | null>('districtName', 'DistrictName') ?? null,
    regionNo: pick<number | null>('regionNo', 'RegionNo') ?? null,
    regionName: pick<string | null>('regionName', 'RegionName') ?? null,
    isClosed: Boolean(pick<boolean>('isClosed', 'IsClosed')),
  }
}

type RegionBits = {
  regionNo?: number | null
  regionName?: string | null
}

/** Prefer API region; keep local district→region if API omitted it. */
export const mergeCentreRegion = <T extends RegionBits>(resolved: T, local: RegionBits | null | undefined): T => ({
  ...resolved,
  regionNo: resolved.regionNo ?? local?.regionNo ?? null,
  regionName: resolved.regionName?.trim() || local?.regionName || null,
})
