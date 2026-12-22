import Countries from 'i18n-iso-countries'
import COUNTRIES_EN from 'i18n-iso-countries/langs/en.json'
import COUNTRIES_FR from 'i18n-iso-countries/langs/fr.json'

import type { Option } from '@mtes-mct/monitor-ui'

Countries.registerLocale(COUNTRIES_FR)
Countries.registerLocale(COUNTRIES_EN)

export const BOOLEAN_AS_OPTIONS: Array<Option<boolean>> = [
  { label: 'Oui', value: true },
  { label: 'Non', value: false }
]

export const HALF_A_SECOND = 500
export const THIRTY_SECONDS = 30 * 1000
export const ONE_MINUTE = 60 * 1000
export const FIVE_MINUTES = 5 * 60 * 1000
export const TWO_MINUTES = 2 * 60 * 1000
export const TWENTY_MINUTES = 20 * 60 * 1000

export const COUNTRIES_AS_ALPHA2_OPTIONS: Option<string>[] = Object.keys(Countries.getAlpha2Codes()).map(code => ({
  label: Countries.getName(code, 'fr') ?? code,
  value: code
}))

export const COUNTRIES_AS_ALPHA3_OPTIONS: Option<string>[] = Object.keys(Countries.getAlpha3Codes()).map(code => ({
  label: Countries.getName(code, 'fr') ?? code,
  value: code
}))

export const UNKNOWN_COUNTRY_CODE = 'UNKNOWN'

/** Metropolitan France and its overseas territories. Kept in sync with `FRENCH_COUNTRY_CODES` in the backend `Constants.kt`. */
export const FRENCH_COUNTRY_CODES = ['FR', 'BL', 'GF', 'GP', 'MF', 'MQ', 'NC', 'PF', 'PM', 'RE', 'TF', 'WF', 'YT']
