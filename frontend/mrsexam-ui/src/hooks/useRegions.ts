import { useCallback, useEffect, useState } from 'react'

import {
  DistrictsService,
  RegionsService,
  type District,
  type Region,
} from '../api/generatedClient'

const toList = <T,>(payload: unknown): T[] => {
  if (Array.isArray(payload)) return payload as T[]
  if (payload && typeof payload === 'object') {
    const data = (payload as Record<string, unknown>).data
    if (Array.isArray(data)) return data as T[]
  }
  return []
}

export type RegionLookup = {
  regionNo: number | null
  regionName: string | null
}

/** Shared region (+ district) master for Form Entry region auto-fill. */
export const useRegions = (): {
  regions: Region[]
  /** Resolve region immediately from centre.districtName (no API wait). */
  regionFromDistrictName: (districtName?: string | null) => RegionLookup
} => {
  const [regions, setRegions] = useState<Region[]>([])
  const [districts, setDistricts] = useState<District[]>([])

  useEffect(() => {
    let cancelled = false
    void Promise.all([
      RegionsService.getApiRegions(),
      DistrictsService.getApiDistricts(),
    ])
      .then(([regionsPayload, districtsPayload]) => {
        if (cancelled) return
        setRegions(toList<Region>(regionsPayload))
        setDistricts(toList<District>(districtsPayload))
      })
      .catch(() => {
        if (cancelled) return
        setRegions([])
        setDistricts([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  const regionFromDistrictName = useCallback((districtName?: string | null): RegionLookup => {
    const needle = districtName?.trim().toLowerCase()
    if (!needle) return { regionNo: null, regionName: null }
    const district = districts.find(
      (d) => (d.districtName ?? '').trim().toLowerCase() === needle,
    )
    const regionNo = district?.regionNo ?? null
    if (regionNo == null) return { regionNo: null, regionName: null }
    const regionName = regions.find((r) => Number(r.regionNo) === Number(regionNo))?.regionName?.trim()
      || null
    return { regionNo, regionName }
  }, [districts, regions])

  return { regions, regionFromDistrictName }
}
