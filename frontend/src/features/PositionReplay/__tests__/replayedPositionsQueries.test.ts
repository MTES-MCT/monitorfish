import { describe, expect, it } from '@jest/globals'

import { selectIsSelectedVesselWithoutReplayedPosition } from '../replayedPositionsQueries'
import { PositionReplayStatus } from '../slice'

import type { MainRootState } from '@store'

const mockSelectQuery = jest.fn()

jest.mock('@features/Vessel/vesselApi', () => ({
  vesselApi: { endpoints: { getVesselsAtDateTime: { select: () => () => mockSelectQuery() } } }
}))
jest.mock('@features/Vessel/hooks/useDisplayedAISVessels', () => ({ selectAreAISVesselsFetched: () => false }))

const SELECTED_VESSEL_IDENTITY = {
  externalReferenceNumber: 'EXTIMM132',
  internalReferenceNumber: 'ABC010511983',
  ircs: 'IRCS132'
}
const SELECTED_VESSEL = { vesselFeatureId: 'VESSELS_POINTS:ABC010511983/IRCS132/EXTIMM132' }
const OTHER_VESSEL = { vesselFeatureId: 'VESSELS_POINTS:ABC011871989/IRCS133/EXTIMM133' }

const getState = (
  selectedVesselIdentity: object | undefined = SELECTED_VESSEL_IDENTITY,
  status: PositionReplayStatus = PositionReplayStatus.REPLAYING
) =>
  ({
    positionReplay: { dateTime: '2026-11-20T02:00:00.000Z', status },
    vessel: { selectedVesselIdentity }
  }) as unknown as MainRootState

describe('PositionReplay/selectIsSelectedVesselWithoutReplayedPosition()', () => {
  it('Should be true When the selected vessel is not replayed', () => {
    mockSelectQuery.mockReturnValue({ data: [OTHER_VESSEL], isSuccess: true })

    expect(selectIsSelectedVesselWithoutReplayedPosition(getState())).toBe(true)
  })

  it('Should be false When the selected vessel is replayed', () => {
    mockSelectQuery.mockReturnValue({ data: [OTHER_VESSEL, SELECTED_VESSEL], isSuccess: true })

    expect(selectIsSelectedVesselWithoutReplayedPosition(getState())).toBe(false)
  })

  it('Should be false While the positions are loading', () => {
    mockSelectQuery.mockReturnValue({ data: undefined, isSuccess: false })

    expect(selectIsSelectedVesselWithoutReplayedPosition(getState())).toBe(false)
  })

  it('Should be false When no vessel is selected or the replay is off', () => {
    mockSelectQuery.mockReturnValue({ data: [OTHER_VESSEL], isSuccess: true })

    expect(
      selectIsSelectedVesselWithoutReplayedPosition({
        ...getState(),
        vessel: { selectedVesselIdentity: undefined }
      } as unknown as MainRootState)
    ).toBe(false)
    expect(
      selectIsSelectedVesselWithoutReplayedPosition(getState(SELECTED_VESSEL_IDENTITY, PositionReplayStatus.OFF))
    ).toBe(false)
  })
})
