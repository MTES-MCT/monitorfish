import { farMessagesWithCorrections } from '@features/Logbook/__tests__/__mocks__/logbookMessageWithCorrections'
import { Logbook } from '@features/Logbook/Logbook.types'
import { expect } from '@jest/globals'

import {
  buildCatchArray,
  getCPSNumberOfDistinctSpecies,
  getDEPMessage,
  getDiscardedCatches,
  getDISMessages,
  getDISSpeciesInsightRecord,
  getFARMessages,
  getFARMessagesWithDiscards,
  getFARSpeciesInsightRecord,
  getLANMessage,
  getLogbookMessageType,
  getPNOMessage,
  getTotalDEPWeight,
  getTotalDISWeight,
  getTotalFARWeight,
  getTotalLANWeight,
  getTotalPNOWeight,
  groupCatchesByCatchType,
  groupDisCatches
} from '../utils'
import {
  correctedLANMessage,
  correctedPNOMessage,
  dummyCpsMessage,
  dummyLogbookMessages,
  dummyLanMessageWithLVRCPresentationSpecies
} from './__mocks__/logbookMessages'

describe('Logbook/utils.ts', () => {
  it('getPNOMessage Should get the first valid PNO message', () => {
    const pnosWithAnotherCorrectedMessage = dummyLogbookMessages.concat(correctedPNOMessage)

    // When (we reverse the array to have the corrected message first)
    const pno = getPNOMessage(pnosWithAnotherCorrectedMessage.reverse())

    // Then
    expect(pno?.internalReferenceNumber).toEqual('FAK000999999')
    expect(pno?.messageType).toEqual('PNO')
    expect(pno?.isCorrectedByNewerMessage).toBeFalsy()
    expect(pno?.isDeleted).toBeFalsy()
  })

  it('getPNOMessage Should get the manual PNO message when the logbook PNO is invalidated', () => {
    const invalidatedPNOMessage: Logbook.PnoMessage = {
      ...correctedPNOMessage,
      isCorrectedByNewerMessage: false,
      message: { ...correctedPNOMessage.message, isInvalidated: true },
      reportId: 'INVALIDATED_PNO'
    }
    const manualPNOMessage: Logbook.PnoMessage = {
      ...correctedPNOMessage,
      isCorrectedByNewerMessage: false,
      reportId: 'MANUAL_PNO'
    }

    // When (the invalidated PNO comes first, as it was reported before the manual one)
    const pno = getPNOMessage([invalidatedPNOMessage, manualPNOMessage])

    // Then
    expect(pno?.reportId).toEqual('MANUAL_PNO')
  })

  it('getPNOMessage Should get the invalidated PNO message when there is no other PNO', () => {
    const invalidatedPNOMessage: Logbook.PnoMessage = {
      ...correctedPNOMessage,
      isCorrectedByNewerMessage: false,
      message: { ...correctedPNOMessage.message, isInvalidated: true },
      reportId: 'INVALIDATED_PNO'
    }

    // When
    const pno = getPNOMessage([invalidatedPNOMessage])

    // Then
    expect(pno?.reportId).toEqual('INVALIDATED_PNO')
  })

  it('getLANMessage Should get the first valid LAN message', () => {
    const lansWithAnotherCorrectedMessage = dummyLogbookMessages.concat(correctedLANMessage)

    // When (we reverse the array to have the corrected message first)
    const lan = getLANMessage(lansWithAnotherCorrectedMessage.reverse())

    // Then
    expect(lan?.internalReferenceNumber).toEqual('FAK000999999')
    expect(lan?.messageType).toEqual('LAN')
    expect(lan?.isCorrectedByNewerMessage).toBeFalsy()
    expect(lan?.isDeleted).toBeFalsy()
  })

  it('getTotalFARWeight Should get the total weight of FAR messages', () => {
    // Given there is two FAR messages but one is corrected (so not taken into account in the total)
    const farMessages = getFARMessages(dummyLogbookMessages)

    // When
    const weight = getTotalFARWeight(farMessages)

    // Then
    expect(weight).toEqual(2256)
  })

  it('getTotalDISWeight Should get the total weight of DIS messages', () => {
    // Given there is no DIS message acknowledged
    const disMessages = getDISMessages(dummyLogbookMessages)

    // When
    const weight = getTotalDISWeight(getDiscardedCatches(disMessages, []))

    // Then
    expect(weight).toEqual(0)
  })

  it('FAR discarded catches Should be counted as discards and not as catches', () => {
    const farMessage = {
      acknowledgment: { isSuccess: true },
      isCorrectedByNewerMessage: false,
      isDeleted: false,
      message: {
        hauls: [
          {
            catches: [
              { catchType: 'ONBOARD', species: 'HOM', weight: 100 },
              { species: 'HOM', weight: 50 },
              { catchType: 'DISCARDED', species: 'SCL', weight: 35 },
              { catchType: 'DEMINIMIS', species: 'SOL', weight: 5 },
              { catchType: 'RELEASED', species: 'RJU', weight: 10 }
            ]
          }
        ]
      },
      messageType: 'FAR'
    } as unknown as Logbook.FarMessage

    const discardedCatches = getDiscardedCatches([], [farMessage])

    expect(getTotalFARWeight([farMessage])).toEqual(150)
    expect(getTotalDISWeight(discardedCatches)).toEqual(40)
    expect(Object.keys(getFARSpeciesInsightRecord([farMessage], 150) ?? {})).toEqual(['HOM'])
    expect(Object.keys(getDISSpeciesInsightRecord(discardedCatches, 40) ?? {})).toEqual(['SCL', 'SOL'])
    expect(getFARMessagesWithDiscards([farMessage])).toHaveLength(1)
  })

  describe('DIS messages with de minimis catches', () => {
    const makeDisMessage = (catches: Array<Partial<Logbook.Catch>>) =>
      ({ message: { catches }, messageType: Logbook.MessageType.DIS }) as unknown as Logbook.Message

    it('getLogbookMessageType Should return DIM when all catches are de minimis (DIM presentation or DEMINIMIS type)', () => {
      expect(getLogbookMessageType(makeDisMessage([{ presentation: 'DIM', species: 'HKE' }]))).toEqual('DIM')
      expect(
        getLogbookMessageType(makeDisMessage([{ catchType: Logbook.CatchType.DEMINIMIS, species: 'HKE' }]))
      ).toEqual('DIM')
    })

    it('getLogbookMessageType Should return DIS when the message mixes de minimis and other catches', () => {
      expect(
        getLogbookMessageType(
          makeDisMessage([
            { presentation: 'DIM', species: 'HKE' },
            { presentation: 'OTH', species: 'SOL' }
          ])
        )
      ).toEqual('DIS')
      expect(
        getLogbookMessageType(
          makeDisMessage([
            { catchType: Logbook.CatchType.DEMINIMIS, species: 'HKE' },
            { catchType: Logbook.CatchType.DISCARDED, species: 'SOL' }
          ])
        )
      ).toEqual('DIS')
    })

    it('getLogbookMessageType Should return DIS for regular discards and for a message without catches', () => {
      expect(
        getLogbookMessageType(makeDisMessage([{ catchType: Logbook.CatchType.DISCARDED, species: 'HKE' }]))
      ).toEqual('DIS')
      expect(getLogbookMessageType(makeDisMessage([]))).toEqual('DIS')
    })

    it('groupDisCatches Should split de minimis catches from the other discards and omit empty groups', () => {
      const dim = { presentation: 'DIM', species: 'HKE' } as Logbook.Catch
      const flux = { catchType: Logbook.CatchType.DEMINIMIS, species: 'COD' } as Logbook.Catch
      const other = { presentation: 'OTH', species: 'SOL' } as Logbook.Catch

      expect(groupDisCatches([dim, other, flux])).toEqual([
        [Logbook.CatchType.DISCARDED, [other]],
        [Logbook.CatchType.DEMINIMIS, [dim, flux]]
      ])
      expect(groupDisCatches([dim])).toEqual([[Logbook.CatchType.DEMINIMIS, [dim]]])
      expect(groupDisCatches([])).toEqual([])
    })
  })

  it('groupCatchesByCatchType Should group catches with ONBOARD first and assume ONBOARD when omitted', () => {
    const catches = [
      { catchType: 'DISCARDED', species: 'HOM' },
      { species: 'SCL' },
      { catchType: 'ONBOARD', species: 'RJU' }
    ] as Logbook.Catch[]

    const groups = groupCatchesByCatchType(catches)

    expect(groups.map(([catchType, group]) => [catchType, group.map(c => c.species)])).toEqual([
      ['ONBOARD', ['SCL', 'RJU']],
      ['DISCARDED', ['HOM']]
    ])
  })

  it('getTotalDEPWeight Should get the total weight of DEP message', () => {
    // Given
    const depMessage = getDEPMessage(dummyLogbookMessages)

    // When
    const weight = getTotalDEPWeight(depMessage)

    // Then
    expect(weight).toEqual(579)
  })

  it('getTotalLANWeight Should get the total weight of LAN message', () => {
    // Given
    const lanMessage = getLANMessage(dummyLogbookMessages)

    // When
    const weight = getTotalLANWeight(lanMessage)

    // Then
    // A conversion factor of 1.2 is applied to the species "LANGOUSTE DU SUD" of 10kg
    expect(weight).toEqual(1918)
  })

  it('getTotalPNOWeight Should get the total weight of PNO message', () => {
    // Given
    const pnoMessage = getPNOMessage(dummyLogbookMessages)

    // When
    const weight = getTotalPNOWeight(pnoMessage?.message)

    // Then
    expect(weight).toEqual(1675)
  })

  it('getTotalPNOWeight Should return 0 when logbookMessageValue is undefined', () => {
    // When
    const weight = getTotalPNOWeight(undefined)

    // Then
    expect(weight).toEqual(0)
  })

  it('getTotalPNOWeight Should return 0 when catchOnboard is empty', () => {
    // Given
    const pnoMessageValue = {
      catchOnboard: [],
      catchToLand: []
    }

    // When
    const weight = getTotalPNOWeight(pnoMessageValue as unknown as Logbook.PnoMessageValue)

    // Then
    expect(weight).toEqual(0)
  })

  it('getTotalPNOWeight Should exclude bluefin tuna extended species codes', () => {
    // Given
    const pnoMessageValue = {
      catchOnboard: [
        {
          species: 'BON',
          weight: 100
        },
        {
          species: 'BF1', // Should be excluded
          weight: 50
        },
        {
          species: 'BF2', // Should be excluded
          weight: 75
        },
        {
          species: 'BF3', // Should be excluded
          weight: 25
        },
        {
          species: 'SOL',
          weight: 200
        }
      ],
      catchToLand: []
    }

    // When
    const weight = getTotalPNOWeight(pnoMessageValue as unknown as Logbook.PnoMessageValue)

    // Then
    // Should only include BON (100) + SOL (200) = 300, excluding BF1, BF2, BF3
    expect(weight).toEqual(300)
  })

  it('getTotalPNOWeight Should handle catches with undefined weight', () => {
    // Given
    const pnoMessageValue = {
      catchOnboard: [
        {
          species: 'BON',
          weight: 100
        },
        {
          species: 'SOL',
          weight: undefined
        },
        {
          species: 'HKE',
          weight: 50
        }
      ],
      catchToLand: []
    }

    // When
    const weight = getTotalPNOWeight(pnoMessageValue as unknown as Logbook.PnoMessageValue)

    // Then
    // Should handle undefined weight as 0: BON (100) + SOL (0) + HKE (50) = 150
    expect(weight).toEqual(150)
  })

  it('getTotalCPSDistinctSpecies Should get the total number of distinct CPS species', () => {
    // When
    const total = getCPSNumberOfDistinctSpecies([dummyCpsMessage])

    // Then
    expect(total).toEqual(2)
  })

  it('buildCatchArray Should get the an array of catches', () => {
    // When
    const catches = buildCatchArray(dummyLanMessageWithLVRCPresentationSpecies.message.catchLanded)

    // Then
    expect(catches).toHaveLength(30)

    const ANFSpecy = catches.find(specyCatch => specyCatch.species === 'ANF')
    expect(ANFSpecy).toEqual({
      nbFish: 0,
      properties: [
        {
          conversionFactor: 1.22,
          economicZone: 'GBR',
          effortZone: 'A',
          faoZone: '27.6.a',
          nbFish: undefined,
          packaging: 'BOX',
          presentation: 'GUT',
          preservationState: 'FRE',
          statisticalRectangle: '49E5',
          weight: 8385.87
        },
        {
          conversionFactor: 1.22,
          economicZone: 'IRL',
          effortZone: 'A',
          faoZone: '27.6.a',
          nbFish: undefined,
          packaging: 'BOX',
          presentation: 'GUT',
          preservationState: 'FRE',
          statisticalRectangle: '41E0',
          weight: 2060.35
        },
        {
          conversionFactor: 0,
          economicZone: 'GBR',
          effortZone: 'A',
          faoZone: '27.6.a',
          nbFish: undefined,
          packaging: 'BOX',
          presentation: 'LVR-C',
          preservationState: 'FRE',
          statisticalRectangle: '47E2',
          weight: 385.11
        },
        {
          conversionFactor: 0,
          economicZone: 'IRL',
          effortZone: 'A',
          faoZone: '27.6.a',
          nbFish: undefined,
          packaging: 'BOX',
          presentation: 'LVR-C',
          preservationState: 'FRE',
          statisticalRectangle: '41E0',
          weight: 145.89
        }
      ],
      species: 'ANF',
      speciesName: 'Baudroies, etc. nca',
      weight: 10977.220000000001
    })
  })

  it('buildCatchArray Should return empty array for empty input', () => {
    // When
    const catches = buildCatchArray([])

    // Then
    expect(catches).toEqual([])
  })

  it('buildCatchArray Should aggregate catches of the same species', () => {
    // Given
    const inputCatches: Logbook.Catch[] = [
      {
        conversionFactor: 1.1,
        economicZone: 'FRA',
        nbFish: 5,
        species: 'COD',
        speciesName: 'Atlantic Cod',
        weight: 100
      } as unknown as Logbook.Catch,
      {
        conversionFactor: 1.2,
        economicZone: 'GBR',
        nbFish: 10,
        species: 'COD',
        speciesName: 'Atlantic Cod',
        weight: 200
      } as unknown as Logbook.Catch,
      {
        nbFish: 8,
        species: 'HAD',
        speciesName: 'Haddock',
        weight: 150
      } as unknown as Logbook.Catch
    ]

    // When
    const catches = buildCatchArray(inputCatches)

    // Then
    expect(catches).toHaveLength(2)

    const codCatch = catches.find(c => c.species === 'COD')
    expect(codCatch?.weight).toEqual(300) // 100 + 200
    expect(codCatch?.nbFish).toEqual(15) // 5 + 10
    expect(codCatch?.properties).toHaveLength(2)

    const hadCatch = catches.find(c => c.species === 'HAD')
    expect(hadCatch?.weight).toEqual(150)
    expect(hadCatch?.nbFish).toEqual(8)
    expect(hadCatch?.properties).toHaveLength(1)
  })

  it('buildCatchArray Should sort catches by weight in descending order', () => {
    // Given
    const inputCatches: Logbook.Catch[] = [
      {
        species: 'COD',
        weight: 100
      } as unknown as Logbook.Catch,
      {
        species: 'HAD',
        weight: 300
      } as unknown as Logbook.Catch,
      {
        species: 'SOL',
        weight: 200
      } as unknown as Logbook.Catch
    ]

    // When
    const catches = buildCatchArray(inputCatches)

    // Then
    expect(catches).toHaveLength(3)
    expect(catches[0]?.species).toEqual('HAD') // 300
    expect(catches[1]?.species).toEqual('SOL') // 200
    expect(catches[2]?.species).toEqual('COD') // 100
  })

  it('buildCatchArray Should handle undefined weight and nbFish', () => {
    // Given
    const inputCatches: Logbook.Catch[] = [
      {
        nbFish: undefined,
        species: 'COD',
        weight: undefined
      } as unknown as Logbook.Catch,
      {
        nbFish: 5,
        species: 'HAD',
        weight: 100
      } as unknown as Logbook.Catch
    ]

    // When
    const catches = buildCatchArray(inputCatches)

    // Then
    expect(catches).toHaveLength(2)

    const codCatch = catches.find(c => c.species === 'COD')
    expect(codCatch?.weight).toEqual(0)
    expect(codCatch?.nbFish).toEqual(0)

    const hadCatch = catches.find(c => c.species === 'HAD')
    expect(hadCatch?.weight).toEqual(100)
    expect(hadCatch?.nbFish).toEqual(5)
  })

  it('buildCatchArray Should exclude BFT when extended tuna species are present', () => {
    // Given
    const inputCatches: Logbook.Catch[] = [
      {
        species: 'BF1', // Extended tuna species
        speciesName: 'Bluefin Tuna Size 1',
        weight: 100
      } as unknown as Logbook.Catch,
      {
        species: 'BFT', // Regular bluefin tuna - should be excluded
        speciesName: 'Bluefin Tuna',
        weight: 200
      } as unknown as Logbook.Catch,
      {
        species: 'COD',
        speciesName: 'Atlantic Cod',
        weight: 150
      } as unknown as Logbook.Catch
    ]

    // When
    const catches = buildCatchArray(inputCatches)

    // Then
    expect(catches).toHaveLength(2) // BFT should be excluded
    expect(catches.find(c => c.species === 'BF1')).toBeDefined()
    expect(catches.find(c => c.species === 'COD')).toBeDefined()
    expect(catches.find(c => c.species === 'BFT')).toBeUndefined() // Should be excluded
  })

  it('buildCatchArray Should include BFT when no extended tuna species are present', () => {
    // Given
    const inputCatches: Logbook.Catch[] = [
      {
        species: 'BFT',
        speciesName: 'Bluefin Tuna',
        weight: 200
      } as unknown as Logbook.Catch,
      {
        species: 'COD',
        speciesName: 'Atlantic Cod',
        weight: 150
      } as unknown as Logbook.Catch
    ]

    // When
    const catches = buildCatchArray(inputCatches)

    // Then
    expect(catches).toHaveLength(2)
    expect(catches.find(c => c.species === 'BFT')).toBeDefined() // Should be included
    expect(catches.find(c => c.species === 'COD')).toBeDefined()
  })

  it('getFARSpeciesInsightRecord Should compute insight of species', () => {
    // Given
    const dummyTotalWeight = 6000000

    // When
    const catches = getFARSpeciesInsightRecord(farMessagesWithCorrections, dummyTotalWeight)
    expect(catches).toBeDefined()

    // Then
    expect(catches!.BET?.weight).toEqual(28000)
    expect(catches!.YFT?.weight).toEqual(174000)
    expect(catches!.SKJ?.weight).toEqual(98000)
  })
})
