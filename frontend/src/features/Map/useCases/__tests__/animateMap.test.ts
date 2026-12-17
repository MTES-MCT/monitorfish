import { beforeEach, describe, expect, it } from '@jest/globals'
import { WORLD_WIDTH } from '@utils/worldCopy'

import { animateToVesselCoordinates, fitMapToExtent, fitMapToVesselTrack, keepVesselInView } from '../animateMap'

const mockAnimate = jest.fn()
const mockFit = jest.fn()
const mockGetCenter = jest.fn()
const mockGetPixelFromCoordinate = jest.fn()

jest.mock('@features/Map/monitorfishMap', () => ({
  monitorfishMap: {
    getPixelFromCoordinate: (coordinates: number[]) => mockGetPixelFromCoordinate(coordinates),
    getSize: () => [1600, 900],
    getView: () => ({
      animate: mockAnimate,
      fit: mockFit,
      getCenter: mockGetCenter,
      getResolution: () => 1,
      getResolutionForZoom: () => 1,
      getZoom: () => 9
    })
  }
}))

describe('features/Map/useCases/animateMap', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    // The user panned once around the globe
    mockGetCenter.mockReturnValue([WORLD_WIDTH + 1000, 5000])
  })

  it('animateToVesselCoordinates() Should animate to the vessel copy of the world copy displayed by the map', () => {
    animateToVesselCoordinates([2000, 6000], false)

    expect(mockAnimate).toHaveBeenCalledWith({ center: [2000 + WORLD_WIDTH, 6000], duration: 500 })
  })

  it('fitMapToExtent() Should fit the extent copy of the world copy displayed by the map', () => {
    fitMapToExtent([2000, 6000, 3000, 7000])

    expect(mockFit).toHaveBeenCalledWith([2000 + WORLD_WIDTH, 6000, 3000 + WORLD_WIDTH, 7000], expect.anything())
  })

  it('fitMapToVesselTrack() Should fit the track copy of the world copy displayed by the map', () => {
    fitMapToVesselTrack([2000, 6000, 3000, 7000])

    expect(mockFit).toHaveBeenCalledWith([2000 + WORLD_WIDTH, 6000, 3000 + WORLD_WIDTH, 7000], expect.anything())
  })

  it('animateToVesselCoordinates() Should not move the view across the world When it displays the main world', () => {
    mockGetCenter.mockReturnValue([1000, 5000])

    animateToVesselCoordinates([2000, 6000], false)

    expect(mockAnimate).toHaveBeenCalledWith({ center: [2000, 6000], duration: 500 })
  })

  it.each([
    ['in the visible area', [500, 400]],
    ['at the edge of the sidebar', [1060, 400]]
  ])('keepVesselInView() Should not move the map When the vessel is %s', (_, pixel) => {
    mockGetPixelFromCoordinate.mockReturnValue(pixel)

    keepVesselInView([2000, 6000], 58)

    expect(mockAnimate).not.toHaveBeenCalled()
  })

  it.each([
    ['out of the screen', [-200, 400]],
    ['under the vessel sidebar', [1300, 400]],
    ['under the replay banner', [500, 60]],
    ['below the screen', [500, 950]]
  ])('keepVesselInView() Should center the map without zooming When the vessel is %s', (_, pixel) => {
    mockGetPixelFromCoordinate.mockReturnValue(pixel)

    keepVesselInView([2000, 6000], 58)

    expect(mockGetPixelFromCoordinate).toHaveBeenCalledWith([2000 + WORLD_WIDTH, 6000])
    expect(mockAnimate).toHaveBeenCalledTimes(1)
    expect(mockAnimate).toHaveBeenCalledWith({ center: [2000 + WORLD_WIDTH + 200, 6000], duration: 500 })
  })
})
