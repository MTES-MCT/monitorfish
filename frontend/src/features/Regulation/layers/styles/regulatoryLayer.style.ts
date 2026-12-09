import { getColorWithAlpha, getHashDigitsFromString, getStyle } from '@features/Map/layers/styles/utils'
import { THEME, customDayjs } from '@mtes-mct/monitor-ui'
import { getHeight, getWidth } from 'ol/extent'
import { MultiPoint, MultiPolygon, Polygon } from 'ol/geom'
import { Circle, Fill, Stroke, Style } from 'ol/style'

import { isForbiddenPeriod } from './utils/isForbiddenPeriod'

import type { BaseRegulatoryZone } from '../../types'
import type { MonitorFishMap } from '@features/Map/Map.types'
import type { FeatureLike } from 'ol/Feature'

/** Below this rendered size, a zone is too small to be seen and is shown with a marker. */
export const SMALL_ZONE_MIN_PIXEL_SIZE = 8

const SMALL_ZONE_MARKER_RADIUS = 5
const ZONE_FILL_ALPHA = 0.4

type Regulation = BaseRegulatoryZone | MonitorFishMap.ShowedLayer | null

export function getRegulatoryLayerStyle(feature: FeatureLike | undefined, regulation: Regulation): Style {
  const metadataIsShowed = feature?.get('metadataIsShowed')
  const color = getRegulatoryZoneColor(feature, regulation)

  return getStyle(getColorWithAlpha(color, ZONE_FILL_ALPHA), metadataIsShowed)
}

export function getRegulatoryLayerStyles(feature: FeatureLike, resolution: number, regulation: Regulation): Style[] {
  const zoneStyle = getRegulatoryLayerStyle(feature, regulation)
  const markerStyle = getSmallZoneMarkerStyle(feature, resolution, getRegulatoryZoneColor(feature, regulation))

  return markerStyle ? [zoneStyle, markerStyle] : [zoneStyle]
}

export function getSmallZoneMarkerStyle(feature: FeatureLike, resolution: number, color: string): Style | undefined {
  const smallPolygons = getPolygons(feature).filter(polygon => {
    const extent = polygon.getExtent()

    return Math.max(getWidth(extent), getHeight(extent)) / resolution < SMALL_ZONE_MIN_PIXEL_SIZE
  })
  if (!smallPolygons.length) {
    return undefined
  }

  return new Style({
    geometry: new MultiPoint(smallPolygons.map(polygon => polygon.getInteriorPoint().getCoordinates().slice(0, 2))),
    image: new Circle({
      fill: new Fill({ color: getColorWithAlpha(color, ZONE_FILL_ALPHA) }),
      radius: SMALL_ZONE_MARKER_RADIUS,
      stroke: new Stroke({ color, width: 1 })
    })
  })
}

function getPolygons(feature: FeatureLike): Polygon[] {
  const geometry = feature.getGeometry()
  if (geometry instanceof Polygon) {
    return [geometry]
  }
  if (geometry instanceof MultiPolygon) {
    return geometry.getPolygons()
  }

  return []
}

const DIGIT_TO_LAYER_COLOR_MAP = new Map<number, string>([
  [0, THEME.color.yaleBlue],
  [1, THEME.color.queenBlue],
  [2, THEME.color.glaucous],
  [3, THEME.color.blueNcs],
  [4, THEME.color.iceberg],
  [5, THEME.color.lightSteelBlue],
  [6, THEME.color.lightPeriwinkle],
  [7, THEME.color.aliceBlue],
  [8, THEME.color.lightBlue],
  [9, THEME.color.skyBlue],
  [10, THEME.color.frenchBlue],
  [11, THEME.color.prussianBlue]
])

function getRegulatoryZoneColor(feature: FeatureLike | undefined, regulation: Regulation): string {
  if (isForbiddenPeriod(feature, customDayjs().utc())) {
    return THEME.color.lightCoral
  }

  const randomDigits = getHashDigitsFromString(`${regulation?.topic}:${regulation?.zone}`)

  if (randomDigits === undefined) {
    return THEME.color.yaleBlue
  }

  return DIGIT_TO_LAYER_COLOR_MAP.get(randomDigits) ?? THEME.color.yaleBlue
}
