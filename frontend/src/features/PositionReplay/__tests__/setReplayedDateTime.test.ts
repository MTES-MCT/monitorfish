import { beforeEach, describe, expect, it } from '@jest/globals'

import { PositionReplayStatus } from '../slice'
import { setReplayedDateTime } from '../useCases/setReplayedDateTime'

const mockSelectQuery = jest.fn()
const UPDATE_VESSEL_TRACKS = { type: 'TEST/updateVesselTracks' }

jest.mock('@features/Vessel/vesselApi', () => ({
  vesselApi: { endpoints: { getVesselsAtDateTime: { select: () => () => mockSelectQuery() } } }
}))
jest.mock('@features/Vessel/useCases/updateVesselTracks', () => ({
  updateVesselTracks: () => ({ type: 'TEST/updateVesselTracks' })
}))
jest.mock('@features/Logbook/useCases/getVesselLogbookAtDateTime', () => ({ getVesselLogbookAtDateTime: jest.fn() }))
jest.mock('@features/Logbook/useCases/displayedLogbookOverlays/displayLogbookMessageOverlays', () => ({
  displayLogbookMessageOverlays: jest.fn()
}))

const DATE_TIME = '2026-11-20T02:00:00.000Z'

const getState = () => ({
  positionReplay: { dateTime: DATE_TIME, status: PositionReplayStatus.REPLAYING },
  vessel: { selectedVesselIdentity: undefined }
})

describe('PositionReplay/useCases/setReplayedDateTime()', () => {
  const dispatch = jest.fn()

  beforeEach(() => {
    dispatch.mockClear()
  })

  it('Should update the vessel tracks When the positions of the date are cached', async () => {
    mockSelectQuery.mockReturnValue({ isSuccess: true })

    await setReplayedDateTime(DATE_TIME)(dispatch as any, getState as any, undefined)

    expect(dispatch).toHaveBeenCalledWith(UPDATE_VESSEL_TRACKS)
  })

  it('Should let the fetch update the vessel tracks When the positions of the date are not cached', async () => {
    mockSelectQuery.mockReturnValue({ isSuccess: false })

    await setReplayedDateTime(DATE_TIME)(dispatch as any, getState as any, undefined)

    expect(dispatch).not.toHaveBeenCalledWith(UPDATE_VESSEL_TRACKS)
  })
})
