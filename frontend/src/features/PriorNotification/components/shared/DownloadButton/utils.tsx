import { getAlpha2CodeFromAlpha2or3Code } from '@components/CountryFlag/utils'
import { buildCatchArray } from '@features/Logbook/utils'
import { PRIOR_NOTIFICATION_ZERO_TYPE_NAME } from '@features/PriorNotification/constants'
import { PriorNotification } from '@features/PriorNotification/PriorNotification.types'
import { customDayjs } from '@mtes-mct/monitor-ui'

import { generateHTML } from './template'

import type { TemplateData } from './types'
import type { Logbook } from '@features/Logbook/Logbook.types'

export function getHtmlContent(
  pno: Logbook.PnoMessage | undefined,
  gearsWithName: Array<Logbook.Gear & { gearName: string | undefined }>
): string {
  if (!pno) {
    return ''
  }

  const catches = pno.message.catchOnboard ? buildCatchArray(pno.message.catchOnboard) : []

  const gearDetails = gearsWithName
    .map(gear => {
      const mesh = gear.mesh ? `- Maillage ${gear.mesh} mm` : ''

      return gear.gearName ? `${gear.gearName} (${gear.gear}) ${mesh}` : `${gear.gear} ${mesh}`
    })
    .join(', ')

  const catchDetails = catches
    .map(
      aCatch =>
        `<tr>
          <td>${aCatch.speciesName} - (${aCatch.species})</td>
          <td>${aCatch.properties
            .map(property => {
              const statisticalRectangle = property.statisticalRectangle ? `(${property.statisticalRectangle})` : ''

              return `${property.faoZone} ${statisticalRectangle}`
            })
            .join(', ')}</td>
          <td>${aCatch.weight ?? ''}</td>
          <td>${aCatch.nbFish ?? ''}</td>
        </tr>`
    )
    .join('')

  const isLanding = pno.message.purpose === PriorNotification.PurposeCode.LAN
  const hasAuthorization =
    !!pno.message.hasPortEntranceAuthorization || (isLanding && !!pno.message.hasPortLandingAuthorization)

  const data = {
    catchDetails,
    externalReferenceNumber: pno.externalReferenceNumber ?? 'Aucun',
    flagStateFilePath: getAlpha2CodeFromAlpha2or3Code(pno.flagState)
      ? `flags/${getAlpha2CodeFromAlpha2or3Code(pno.flagState)?.toLowerCase()}.png`
      : 'flags/unknown.png',
    gearDetails,
    hasAuthorization,
    imo: pno.imo ?? 'Aucun',
    internalReferenceNumber: pno.internalReferenceNumber ?? 'Aucun',
    ircs: pno.ircs ?? 'Aucun',
    isLanding,
    isZero: !!pno.message.pnoTypes?.some(({ pnoTypeName }) => pnoTypeName === PRIOR_NOTIFICATION_ZERO_TYPE_NAME),
    port: pno.message.port,
    portEntranceAuthorization: pno.message.hasPortEntranceAuthorization
      ? `<strong class="authorized">Autorisation donnée d'entrer au port<br/></strong>`
      : `<strong class="unauthorized">Interdiction donnée d'entrer au port<br/></strong>`,
    portLandingAuthorization: pno.message.hasPortLandingAuthorization
      ? `<strong class="authorized">Autorisation donnée de débarquer<br/></strong>`
      : `<strong class="unauthorized">Interdiction donnée de débarquer<br/></strong>`,
    portName: pno.message.portName,
    predictedArrivalDatetimeUtc: pno.message.predictedArrivalDatetimeUtc
      ? customDayjs(pno.message.predictedArrivalDatetimeUtc).utc().format('le DD/MM/YYYY à HH[h]mm UTC')
      : '-',
    predictedLandingDatetimeUtc: pno.message.predictedLandingDatetimeUtc
      ? customDayjs(pno.message.predictedLandingDatetimeUtc).utc().format('le DD/MM/YYYY à HH[h]mm UTC')
      : '-',
    purpose: pno.message.purpose ? PriorNotification.PURPOSE_LABEL[pno.message.purpose] : '',
    reportDateTime: customDayjs(pno.reportDateTime).utc().format('le DD/MM/YYYY à HH[h]mm UTC'),
    vesselName: pno.vesselName
  } satisfies TemplateData

  return generateHTML(data)
}

// FK = Port-aux-Français
const DISTRICT_LOCODE_WITH_LANDING_REQUESTED = 'FK'

export function getHasAuthorizedLandingDownload(
  flagState: string | undefined,
  externalReferenceNumber: string | null | undefined
) {
  return flagState !== 'FR' || !!externalReferenceNumber?.includes(DISTRICT_LOCODE_WITH_LANDING_REQUESTED)
}
