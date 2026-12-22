import { BLUEFIN_TUNA_EXTENDED_SPECY_CODES, BLUEFIN_TUNA_SPECY_CODE } from '@features/PriorNotification/constants'
import { undefinedize } from '@utils/undefinedize'

import { LogbookMessageType } from './constants'
import { Logbook } from './Logbook.types'

import type { CatchProperty, CatchWithProperties, ProtectedCatchWithProperties } from './components/VesselLogbook/types'
import type { SpeciesInsight, SpeciesToSpeciesInsight, SpeciesToSpeciesInsightList } from './types'
import type { Vessel } from '@features/Vessel/Vessel.types'

function getCatchPropertiesObject(logbookCatch: Logbook.Catch): CatchProperty {
  return {
    conversionFactor: undefinedize(logbookCatch.conversionFactor),
    economicZone: undefinedize(logbookCatch.economicZone),
    effortZone: undefinedize(logbookCatch.effortZone),
    faoZone: undefinedize(logbookCatch.faoZone),
    nbFish: undefinedize(logbookCatch.nbFish),
    packaging: undefinedize(logbookCatch.packaging),
    presentation: undefinedize(logbookCatch.presentation),
    preservationState: undefinedize(logbookCatch.preservationState),
    statisticalRectangle: undefinedize(logbookCatch.statisticalRectangle),
    weight: undefinedize(logbookCatch.weight)
  }
}

export function buildCatchArray(catches: Logbook.Catch[]): CatchWithProperties[] {
  const NOT_FOUND = -1
  const hasCatchesExtendedTunaSpecies =
    catches.find(aCatch => BLUEFIN_TUNA_EXTENDED_SPECY_CODES.includes(aCatch.species)) !== undefined

  return catches
    .reduce((accumulator: CatchWithProperties[], logbookCatch) => {
      const sameSpeciesIndex = accumulator.findIndex(accCatch => accCatch.species === logbookCatch.species)
      const logbookCatchProperties = getCatchPropertiesObject(logbookCatch)

      if (hasCatchesExtendedTunaSpecies && logbookCatch.species === BLUEFIN_TUNA_SPECY_CODE) {
        return accumulator
      }

      if (sameSpeciesIndex === NOT_FOUND) {
        return accumulator.concat({
          nbFish: logbookCatch.nbFish ? logbookCatch.nbFish : 0,
          properties: [logbookCatchProperties],
          species: logbookCatch.species,
          speciesName: undefinedize(logbookCatch.speciesName),
          weight: logbookCatch.weight ? logbookCatch.weight : 0
        })
      }

      const nextCatch = accumulator[sameSpeciesIndex] as CatchWithProperties
      nextCatch.properties = nextCatch.properties.concat(logbookCatchProperties)
      nextCatch.weight += logbookCatch.weight ?? 0
      nextCatch.nbFish += logbookCatch.nbFish ?? 0

      accumulator[sameSpeciesIndex] = nextCatch

      return accumulator
    }, [])
    .sort((catchA, catchB) => catchB.weight - catchA.weight)
}

export function buildProtectedCatchArray(catches: Logbook.ProtectedSpeciesCatch[]): ProtectedCatchWithProperties[] {
  const NOT_FOUND = -1

  return catches
    .reduce((accumulator: ProtectedCatchWithProperties[], logbookCatch) => {
      const sameSpeciesIndex = accumulator.findIndex(accCatch => accCatch.species === logbookCatch.species)

      if (sameSpeciesIndex === NOT_FOUND) {
        return accumulator.concat({
          nbFish: logbookCatch.nbFish ? logbookCatch.nbFish : 0,
          properties: [logbookCatch],
          species: logbookCatch.species,
          speciesName: undefinedize(logbookCatch.speciesName),
          weight: logbookCatch.weight ? logbookCatch.weight : 0
        })
      }

      const nextCatch = accumulator[sameSpeciesIndex] as ProtectedCatchWithProperties
      nextCatch.properties = nextCatch.properties.concat(logbookCatch)
      nextCatch.weight += logbookCatch.weight ?? 0
      nextCatch.nbFish += logbookCatch.nbFish ?? 0

      accumulator[sameSpeciesIndex] = nextCatch

      return accumulator
    }, [])
    .sort((catchA, catchB) => catchB.weight - catchA.weight)
}

const DISCARD_CATCH_TYPES = new Set([Logbook.CatchType.DISCARDED, Logbook.CatchType.DEMINIMIS])

const getCatchType = (logbookCatch: Logbook.Catch): Logbook.CatchType =>
  logbookCatch.catchType ?? Logbook.CatchType.ONBOARD

const isOnboardCatch = (logbookCatch: Logbook.Catch): boolean =>
  getCatchType(logbookCatch) === Logbook.CatchType.ONBOARD

const isDiscardedCatch = (logbookCatch: Logbook.Catch): boolean => DISCARD_CATCH_TYPES.has(getCatchType(logbookCatch))

export function groupCatchesByCatchType(catches: Logbook.Catch[]): Array<[Logbook.CatchType, Logbook.Catch[]]> {
  return Object.values(Logbook.CatchType)
    .map((catchType): [Logbook.CatchType, Logbook.Catch[]] => [
      catchType,
      catches.filter(aCatch => getCatchType(aCatch) === catchType)
    ])
    .filter(([, catchesOfType]) => catchesOfType.length > 0)
}

export const getFARMessagesWithDiscards = (farMessages: Logbook.FarMessage[]): Logbook.FarMessage[] =>
  farMessages.filter(
    message => isValidMessage()(message) && message.message.hauls.some(haul => haul.catches.some(isDiscardedCatch))
  )

export function getDiscardedCatches(
  disMessages: Logbook.DisMessage[],
  farMessages: Logbook.FarMessage[]
): Logbook.Catch[] {
  const disCatches = disMessages.filter(isValidMessage()).flatMap(message => message.message.catches)
  const farDiscardedCatches = farMessages
    .filter(isValidMessage())
    .flatMap(message => message.message.hauls.flatMap(haul => haul.catches.filter(isDiscardedCatch)))

  return [...disCatches, ...farDiscardedCatches]
}

export const getDEPMessage = (logbookMessages: Logbook.Message[]): Logbook.DepMessage | undefined =>
  logbookMessages.find(message => message.messageType === Logbook.MessageType.DEP)

export const getDISMessages = (logbookMessages: Logbook.Message[]): Logbook.DisMessage[] =>
  logbookMessages.filter(message => message.messageType === Logbook.MessageType.DIS)

export const getCPSMessages = (logbookMessages: Logbook.Message[]): Logbook.CpsMessage[] =>
  logbookMessages.filter(message => message.messageType === Logbook.MessageType.CPS)

/**
 * Get the first valid PNO if found or return the first PNO.
 *
 * An invalidated PNO is only kept as a last resort.
 */
export const getPNOMessage = (logbookMessages: Logbook.Message[]): Logbook.PnoMessage | undefined => {
  const pnoMessages = logbookMessages.filter(message => message.messageType === Logbook.MessageType.PNO)

  const validPNOs = pnoMessages.filter(message => !message.isCorrectedByNewerMessage && !message.isDeleted)
  const notInvalidatedPNOs = validPNOs.filter(message => !message.message.isInvalidated)

  if (notInvalidatedPNOs.length === 1) {
    return notInvalidatedPNOs[0]
  }

  if (validPNOs.length === 1) {
    return validPNOs[0]
  }

  return pnoMessages[0]
}

export const getFARMessages = (logbookMessages: Logbook.Message[]): Logbook.FarMessage[] =>
  logbookMessages.filter(message => message.messageType === Logbook.MessageType.FAR)

/**
 * Get the first valid LAN if found or return the first LAN
 */
export const getLANMessage = (logbookMessages: Logbook.Message[]): Logbook.LanMessage | undefined => {
  const validLANs = logbookMessages.filter(
    message =>
      message.messageType === Logbook.MessageType.LAN && !message.isCorrectedByNewerMessage && !message.isDeleted
  ) as Logbook.LanMessage[]

  if (validLANs.length === 1) {
    return validLANs[0]
  }

  return logbookMessages.find(message => message.messageType === Logbook.MessageType.LAN)
}

function isValidMessage() {
  return message => !message.isCorrectedByNewerMessage && !message.isDeleted && !!message.acknowledgment?.isSuccess
}

/**
 * The DIS and FAR messages weight are LIVE, so we must NOT apply the conversion factor
 */
export const getTotalDISWeight = (discardedCatches: Logbook.Catch[]): number => getSumOfCatches(discardedCatches, false)

/**
 * Notes :
 * - Only uncorrected and undeleted messages are taken
 */
export const getCPSNumberOfDistinctSpecies = (logbookMessages: Logbook.CpsMessage[]): number => {
  const species: string[] = logbookMessages
    .filter(isValidMessage())
    .reduce(
      (accumulator: string[], logbookMessage) =>
        accumulator.concat(logbookMessage.message.catches.map(specyCatch => specyCatch.species)),
      []
    )

  return new Set(species).size
}

export const areAllMessagesNotAcknowledged = (logbookMessages: Logbook.Message[]) =>
  logbookMessages.length === logbookMessages.filter(logbookMessage => !logbookMessage?.acknowledgment?.isSuccess).length

/**
 * Notes :
 * - The FAR message weight are LIVE, so we must NOT apply the conversion factor
 * - Only uncorrected and undeleted messages are taken
 * - A FAR message contain an array of `Haul` which then contains an array of `Catch`
 */
export const getTotalFARWeight = (logbookMessages: Logbook.FarMessage[]): number => {
  if (!logbookMessages.length) {
    return 0
  }

  const weight = logbookMessages
    .filter(isValidMessage())
    .reduce((accumulator, logbookMessage) => {
      const sumOfCatches = logbookMessage.message.hauls.reduce(
        (subAccumulator, haul) => subAccumulator + getSumOfCatches(haul.catches.filter(isOnboardCatch), false),
        0
      )

      return accumulator + sumOfCatches
    }, 0)
    .toFixed(1)

  return parseFloat(weight)
}

/**
 * The DEP message weight are LIVE, so we must NOT apply the conversion factor
 */
export const getTotalDEPWeight = (logbookMessage: Logbook.DepMessage | undefined): number =>
  logbookMessage ? getSumOfCatches(logbookMessage.message.speciesOnboard, false) : 0

/**
 * The LAN message weight are NET, so we must apply the conversion factor to get LIVE weights
 */
export const getTotalLANWeight = (logbookMessage: Logbook.LanMessage | undefined): number =>
  logbookMessage ? getSumOfCatches(logbookMessage.message.catchLanded, true) : 0

/**
 * The PNO message weight are LIVE, so we must NOT apply the conversion factor
 */
export const getTotalPNOWeight = (logbookMessageValue: Logbook.PnoMessageValue | undefined): number => {
  if (logbookMessageValue) {
    const catchOnboardWithoutExtendedTunaSpecies = logbookMessageValue?.catchOnboard?.filter(
      aCatch => !BLUEFIN_TUNA_EXTENDED_SPECY_CODES.includes(aCatch.species)
    )

    return getSumOfCatches(catchOnboardWithoutExtendedTunaSpecies ?? [], false)
  }

  return 0
}

function getSumOfCatches(arrayOfCatches: Logbook.Catch[], hasConversionFactorApplied = false): number {
  const sum = arrayOfCatches.reduce((subAccumulator, speciesCatch) => {
    const conversionFactor =
      hasConversionFactorApplied && speciesCatch.conversionFactor ? speciesCatch.conversionFactor : 1
    const weight = speciesCatch.weight ?? 0

    return subAccumulator + (weight * conversionFactor || 0)
  }, 0)

  return parseFloat(sum.toFixed(1))
}

function setSpeciesToWeightObject(
  speciesToWeightObject: SpeciesToSpeciesInsight,
  speciesCatch,
  totalWeight: number | undefined,
  hasConversionFactorApplied: boolean
) {
  const conversionFactor =
    hasConversionFactorApplied && speciesCatch.conversionFactor ? speciesCatch.conversionFactor : 1
  const existingSpeciesInsight = speciesToWeightObject[speciesCatch.species]
  const nextWeight = multiplyByConversionFactorIfNeeded(speciesCatch.weight, conversionFactor)

  if (!existingSpeciesInsight) {
    // eslint-disable-next-line no-param-reassign
    speciesToWeightObject[speciesCatch.species] = {
      species: speciesCatch.species,
      speciesName: speciesCatch.speciesName,
      totalWeight,
      weight: nextWeight
    }

    return
  }

  const nextSummedWeight = existingSpeciesInsight.weight + nextWeight
  // @ts-ignore
  // eslint-disable-next-line no-param-reassign
  speciesToWeightObject[speciesCatch.species].weight = parseFloat(nextSummedWeight.toFixed(1))
}

function multiplyByConversionFactorIfNeeded(weight, conversionFactor = 1) {
  if (!weight) {
    return 0
  }

  const weightWithConversionFactor = weight * conversionFactor

  return parseFloat(weightWithConversionFactor.toFixed(1))
}

function getSpeciesInsight(speciesCatch): SpeciesInsight {
  return {
    presentation: speciesCatch.presentation,
    species: speciesCatch.species,
    speciesName: speciesCatch.speciesName,
    weight: speciesCatch.weight ? parseFloat(speciesCatch.weight.toFixed(1)) : 0
  }
}

/**
 * /!\ This function is not pure and works with side-effect: it modifies the speciesToWeightObject parameter
 *     and hences has no return value.
 */
function getSpeciesAndPresentationToWeightObject(
  speciesToWeightObject: SpeciesToSpeciesInsightList,
  speciesCatch: Logbook.Catch
) {
  if (!speciesCatch.species) {
    return
  }

  const specyWeights = speciesToWeightObject[speciesCatch.species]

  if (!!specyWeights && specyWeights.length > 0) {
    if (specyWeights.find(species => species.presentation === speciesCatch.presentation)) {
      // eslint-disable-next-line no-param-reassign
      speciesToWeightObject[speciesCatch.species] =
        specyWeights.map(speciesAndPresentation => {
          if (speciesAndPresentation.presentation === speciesCatch.presentation) {
            // eslint-disable-next-line no-param-reassign
            speciesAndPresentation.weight = parseFloat(
              (speciesAndPresentation.weight + (speciesCatch.weight ?? 0)).toFixed(1)
            )
          }

          return speciesAndPresentation
        }) || []

      return
    }

    // eslint-disable-next-line no-param-reassign
    // @ts-ignore
    speciesToWeightObject[speciesCatch.species].push(getSpeciesInsight(speciesCatch))

    return
  }

  // eslint-disable-next-line no-param-reassign
  speciesToWeightObject[speciesCatch.species] = [getSpeciesInsight(speciesCatch)]
}

export const getFARSpeciesInsightRecord = (
  messages: Logbook.FarMessage[],
  totalWeight: number
): SpeciesToSpeciesInsight | undefined => {
  const speciesToWeightObject: SpeciesToSpeciesInsight = {}

  messages.filter(isValidMessage()).forEach(message => {
    message.message.hauls.forEach(haul => {
      haul.catches
        .filter(isOnboardCatch)
        .forEach(speciesCatch => setSpeciesToWeightObject(speciesToWeightObject, speciesCatch, totalWeight, false))
    })
  })

  return speciesToWeightObject
}

export const getDISSpeciesInsightRecord = (
  discardedCatches: Logbook.Catch[],
  totalWeight: number
): SpeciesToSpeciesInsight | undefined => {
  const speciesToWeightObject: SpeciesToSpeciesInsight = {}

  discardedCatches.forEach(speciesCatch => {
    setSpeciesToWeightObject(speciesToWeightObject, speciesCatch, totalWeight, false)
  })

  return speciesToWeightObject
}

export const getFARSpeciesInsightListRecord = (
  farMessages: Logbook.FarMessage[]
): SpeciesToSpeciesInsightList | undefined => {
  if (!farMessages.length) {
    return undefined
  }

  const speciesAndPresentationToWeightFARObject = {}

  farMessages.filter(isValidMessage()).forEach(message => {
    message.message.hauls.forEach(haul => {
      haul.catches.filter(isOnboardCatch).forEach(speciesCatch => {
        getSpeciesAndPresentationToWeightObject(speciesAndPresentationToWeightFARObject, speciesCatch)
      })
    })
  })

  return speciesAndPresentationToWeightFARObject
}

export const getLANSpeciesInsightRecord = (
  lanMessage: Logbook.LanMessage | undefined
): SpeciesToSpeciesInsight | undefined => {
  if (!lanMessage) {
    return undefined
  }

  const speciesToWeightLANObject = {}

  lanMessage.message.catchLanded.forEach(speciesCatch => {
    setSpeciesToWeightObject(speciesToWeightLANObject, speciesCatch, undefined, true)
  })

  return speciesToWeightLANObject
}

export const getPNOSpeciesInsightRecord = (
  pnoMessage: Logbook.PnoMessage | undefined,
  totalFARAndDEPWeight
): SpeciesToSpeciesInsight | undefined => {
  if (!pnoMessage) {
    return undefined
  }

  const speciesToWeightPNOObject = {}

  pnoMessage.message.catchOnboard?.forEach(speciesCatch => {
    setSpeciesToWeightObject(speciesToWeightPNOObject, speciesCatch, totalFARAndDEPWeight, false)
  })

  return speciesToWeightPNOObject
}

/**
 * Get the effective datetime from logbook message
 */
export const getActivityDateTimeFromMessage = (message: Logbook.Message): string => {
  switch (message.messageType) {
    case 'PNO': {
      if (message.activityDateTime) {
        return message.reportDateTime < message.activityDateTime ? message.reportDateTime : message.activityDateTime
      }

      return message.reportDateTime
    }
    default:
      return message.activityDateTime ?? message.reportDateTime
  }
}

/**
 * A DIS catch is de minimis when it is flagged with the "DIM" presentation (ERS) or the DEMINIMIS catch type (FLUX).
 */
export const isDeMinimisCatch = (logbookCatch: Logbook.Catch): boolean =>
  logbookCatch.presentation === Logbook.MessageType.DIM || logbookCatch.catchType === Logbook.CatchType.DEMINIMIS

/**
 * Split the catches of a DIS message into regular discards (DISCARDED) and de minimis discards (DEMINIMIS).
 * Empty groups are omitted.
 */
export function groupDisCatches(catches: Logbook.Catch[]): Array<[Logbook.CatchType, Logbook.Catch[]]> {
  const deMinimisCatches = catches.filter(isDeMinimisCatch)
  const otherCatches = catches.filter(aCatch => !isDeMinimisCatch(aCatch))

  return (
    [
      [Logbook.CatchType.DISCARDED, otherCatches],
      [Logbook.CatchType.DEMINIMIS, deMinimisCatches]
    ] as Array<[Logbook.CatchType, Logbook.Catch[]]>
  ).filter(([, catchesOfType]) => catchesOfType.length > 0)
}

/**
 * Get the logbook message type - used to handle the specific DIM message type case.
 * A DIS message is displayed as DIM only when ALL its catches are de minimis: a DIS message can mix DIM and
 * other discarded catches, in which case it stays a DIS message.
 */
export const getLogbookMessageType = (message: Logbook.Message): string => {
  if (
    message.messageType === Logbook.MessageType.DIS &&
    message.message.catches.length > 0 &&
    message.message.catches.every(isDeMinimisCatch)
  ) {
    return Logbook.MessageType.DIM
  }

  return LogbookMessageType[message.messageType].displayCode
}

const NOT_FOUND = -1

export function getSummedSpeciesOnBoard(speciesOnBoard: Vessel.DeclaredLogbookSpecies[]) {
  return speciesOnBoard.reduce((accumulator: Vessel.DeclaredLogbookSpecies[], specy: Vessel.DeclaredLogbookSpecies) => {
    const previousSpecyIndex = accumulator.findIndex(existingSpecy => existingSpecy.species === specy.species)

    if (previousSpecyIndex !== NOT_FOUND && accumulator[previousSpecyIndex]) {
      const nextSpecy = { ...accumulator[previousSpecyIndex] }
      // @ts-ignore
      nextSpecy.weight = (nextSpecy.weight ?? 0) + specy.weight
      accumulator[previousSpecyIndex] = nextSpecy

      return accumulator
    }

    return accumulator.concat(specy)
  }, [])
}
