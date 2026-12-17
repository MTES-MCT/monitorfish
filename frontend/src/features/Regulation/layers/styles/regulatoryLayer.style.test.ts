import { describe, expect, it } from '@jest/globals'
import Feature from 'ol/Feature'
import { MultiPoint, MultiPolygon } from 'ol/geom'
import { fromExtent } from 'ol/geom/Polygon'

import { getSmallZoneMarkerStyle } from './regulatoryLayer.style'

const SMALL_ZONE = fromExtent([0, 0, 200, 200])
const LARGE_ZONE = fromExtent([100_000, 100_000, 200_000, 200_000])

function getMarkerCoordinates(feature: Feature, resolution: number) {
  const style = getSmallZoneMarkerStyle(feature, resolution, '#000000')

  return (style?.getGeometry() as MultiPoint | undefined)?.getCoordinates()
}

describe('getSmallZoneMarkerStyle()', () => {
  it('Should add a marker When the zone is rendered smaller than a few pixels', () => {
    const feature = new Feature(SMALL_ZONE)

    expect(getMarkerCoordinates(feature, 1000)).toEqual([[100, 100]])
  })

  it('Should not add a marker When the zone is large enough to be seen', () => {
    const feature = new Feature(SMALL_ZONE)

    expect(getSmallZoneMarkerStyle(feature, 1, '#000000')).toBeUndefined()
  })

  it('Should only mark the small polygons of a multipolygon', () => {
    const feature = new Feature(new MultiPolygon([SMALL_ZONE.getCoordinates(), LARGE_ZONE.getCoordinates()]))

    expect(getMarkerCoordinates(feature, 1000)).toEqual([[100, 100]])
  })
})
