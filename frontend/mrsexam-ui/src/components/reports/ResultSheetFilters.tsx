import { useEffect, useMemo } from 'react'
import {
  Alert,
  Box,
  FormControl,
  FormControlLabel,
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material'

import type { Center, District, Region } from '../../api/generatedClient'
import { CentreSearchField } from '../CentreSearchField'
import { filterCentresByRegion } from '../../utils/filterCentresByRegion'
import { normalizeCentreCode } from '../../utils/marathiTransliterate'

export type ResultSheetRegionScope = 'all' | 'selected'
export type ResultSheetCentreScope = 'all' | 'selected'
export type ResultSheetMode = 'named' | 'noname'

type Props = {
  examLabel: string
  sessionText: string
  regions: Region[]
  centres: Center[]
  districts?: District[]
  regionScope: ResultSheetRegionScope
  regionNo: number | ''
  onRegionScopeChange: (scope: ResultSheetRegionScope) => void
  onRegionNoChange: (regionNo: number | '') => void
  centreScope: ResultSheetCentreScope
  centreNo: string
  onCentreScopeChange: (scope: ResultSheetCentreScope) => void
  onCentreNoChange: (centreNo: string) => void
  resultDate: string
  onResultDateChange: (value: string) => void
  mode: ResultSheetMode
  onModeChange: (mode: ResultSheetMode) => void
  error?: string | null
}

const fieldsetSx = {
  border: '1px solid',
  borderColor: 'divider',
  borderRadius: 1.5,
  px: 2,
  pt: 1,
  pb: 1.5,
  m: 0,
} as const

export const ResultSheetFilters = ({
  examLabel: _examLabel,
  sessionText: _sessionText,
  regions,
  centres,
  districts = [],
  regionScope,
  regionNo,
  onRegionScopeChange,
  onRegionNoChange,
  centreScope,
  centreNo,
  onCentreScopeChange,
  onCentreNoChange,
  resultDate,
  onResultDateChange,
  mode,
  onModeChange,
  error,
}: Props) => {
  const needsRegionPick = regionScope === 'selected' && regionNo === ''

  const centresForPicker = useMemo(() => {
    // All regions → every centre. Selected region → only centres in that region.
    if (regionScope === 'all' || regionNo === '') {
      return regionScope === 'all' ? centres : []
    }
    return filterCentresByRegion(centres, districts, regionNo)
  }, [centres, districts, regionNo, regionScope])

  // Drop centre selection if it is no longer in the filtered list.
  useEffect(() => {
    if (!centreNo.trim()) return
    const code = normalizeCentreCode(centreNo)
    const stillValid = centresForPicker.some(
      (centre) => normalizeCentreCode(centre.centreNo ?? '') === code,
    )
    if (!stillValid) onCentreNoChange('')
  }, [centreNo, centresForPicker, onCentreNoChange])

  const centreDisabled = centreScope !== 'selected' || needsRegionPick

  return (
    <Stack spacing={2}>
      {/* 1) Region first — exam/session already shown in page title */}
      <Box component="fieldset" sx={fieldsetSx}>
        <Typography component="legend" variant="subtitle2" fontWeight={700} sx={{ px: 0.5 }}>
          Select region
        </Typography>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={1.5}
          alignItems={{ xs: 'stretch', md: 'center' }}
          useFlexGap
          flexWrap="wrap"
        >
          <RadioGroup
            row
            value={regionScope}
            onChange={(e) => {
              const next = e.target.value as ResultSheetRegionScope
              onRegionScopeChange(next)
              onCentreNoChange('')
              if (next === 'all') onRegionNoChange('')
            }}
          >
            <FormControlLabel value="all" control={<Radio size="small" />} label="All regions" />
            <FormControlLabel value="selected" control={<Radio size="small" />} label="For selected region" />
          </RadioGroup>
          <FormControl size="small" sx={{ minWidth: { xs: '100%', md: 280 } }} disabled={regionScope !== 'selected'}>
            <InputLabel id="result-sheet-region-label">Region</InputLabel>
            <Select
              labelId="result-sheet-region-label"
              label="Region"
              value={regionScope === 'selected' ? regionNo : ''}
              onChange={(e) => {
                const next = e.target.value as number | ''
                onRegionNoChange(next === '' ? '' : Number(next))
                onCentreNoChange('')
              }}
            >
              <MenuItem value="" disabled>Select region</MenuItem>
              {regions.map((region) => (
                <MenuItem key={region.regionNo} value={region.regionNo}>
                  {region.regionName?.trim() || region.regionNo}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      </Box>

      {/* 2) Centre second — list depends on region choice */}
      <Box component="fieldset" sx={fieldsetSx}>
        <Typography component="legend" variant="subtitle2" fontWeight={700} sx={{ px: 0.5 }}>
          Select centre for printing
        </Typography>
        <Stack spacing={1.5}>
          <Stack
            direction={{ xs: 'column', md: 'row' }}
            spacing={1.5}
            alignItems={{ xs: 'stretch', md: 'center' }}
            useFlexGap
            flexWrap="wrap"
          >
            <RadioGroup
              row
              value={centreScope}
              onChange={(e) => {
                const next = e.target.value as ResultSheetCentreScope
                onCentreScopeChange(next)
                if (next === 'all') onCentreNoChange('')
              }}
            >
              <FormControlLabel value="all" control={<Radio size="small" />} label="All centres" />
              <FormControlLabel value="selected" control={<Radio size="small" />} label="For selected centre" />
            </RadioGroup>
            <Box sx={{ flex: 1, minWidth: { xs: '100%', md: 280 } }}>
              <CentreSearchField
                label="Exam centre"
                centres={centresForPicker}
                value={centreScope === 'selected' ? centreNo : ''}
                disabled={centreDisabled}
                allowEmpty
                helperText={
                  needsRegionPick
                    ? 'Select a region first — centre list is filtered by region'
                    : centreScope !== 'selected'
                      ? regionScope === 'all'
                        ? `All centres (${centresForPicker.length}) — one print page per centre`
                        : `All centres in selected region (${centresForPicker.length})`
                      : centresForPicker.length === 0
                        ? 'No centres found for this region'
                        : `${centresForPicker.length} centre(s) in filter — search by code, name, or city`
                }
                onChange={onCentreNoChange}
              />
            </Box>
          </Stack>

          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={2}
            alignItems={{ xs: 'stretch', sm: 'center' }}
          >
            <TextField
              size="small"
              label="Date of result"
              type="date"
              value={resultDate}
              onChange={(e) => onResultDateChange(e.target.value)}
              InputLabelProps={{ shrink: true }}
              sx={{ width: { xs: '100%', sm: 220 } }}
            />
            <FormControl size="small" sx={{ width: { xs: '100%', sm: 220 } }}>
              <InputLabel id="result-sheet-mode-label">Layout</InputLabel>
              <Select
                labelId="result-sheet-mode-label"
                label="Layout"
                value={mode}
                onChange={(e) => onModeChange(e.target.value as ResultSheetMode)}
              >
                <MenuItem value="named">With names</MenuItem>
                <MenuItem value="noname">Without names</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </Stack>
      </Box>

      {error ? <Alert severity="error">{error}</Alert> : null}
    </Stack>
  )
}

export const formatResultSheetSessionText = (
  month?: string | null,
  year?: string | null,
  sessionNo?: number | null,
): string => {
  const monthText = (month ?? '').trim()
  const yearRaw = (year ?? '').trim() || (sessionNo != null ? String(sessionNo).slice(0, 4) : '')
  const yearText = yearRaw.replace(/\d/g, (d) => '०१२३४५६७८९'[Number(d)] ?? d)
  if (monthText && yearText) return `${monthText} - ${yearText}`
  if (monthText) return monthText
  if (yearText) return yearText
  if (sessionNo != null) return String(sessionNo)
  return ''
}
