import { getColorWithAlpha, getHashDigitsFromString } from '@features/Map/layers/styles/utils'
import { Circle, Style } from 'ol/style'
import Fill from 'ol/style/Fill'
import Stroke from 'ol/style/Stroke'
import Text from 'ol/style/Text'

import { DEFAULT_ZONE_BORDER, DEFAULT_ZONE_COLOR, DIGIT_TO_LAYER_COLOR_MAP } from '../constants'

const LABEL_HALO = new Stroke({ color: 'rgba(255,255,255,0.9)', width: 3 })

export function computeCustomZoneStyle(uuid: string, name: string): [Style] {
  return [getCustomZoneStyle(getColorWithAlpha(getZoneColor(uuid), 0.4), name)]
}

export function computeCustomZonePointStyle(uuid: string, name: string | undefined): Style[] {
  // Markers are never decluttered so that every point stays visible, only overlapping labels are hidden
  const markerStyle = new Style({
    image: new Circle({
      declutterMode: 'none',
      fill: new Fill({ color: getZoneColor(uuid) }),
      radius: 4,
      stroke: new Stroke({ color: DEFAULT_ZONE_BORDER, width: 1.5 })
    })
  })
  if (!name) {
    return [markerStyle]
  }

  const labelStyle = new Style({
    text: new Text({
      fill: new Fill({ color: DEFAULT_ZONE_BORDER }),
      font: '12px Marianne',
      offsetX: 9,
      stroke: LABEL_HALO,
      text: name,
      textAlign: 'left'
    })
  })

  return [markerStyle, labelStyle]
}

function getZoneColor(uuid: string): string {
  const randomDigits = getHashDigitsFromString(uuid)
  if (!randomDigits) {
    return DEFAULT_ZONE_COLOR
  }

  return DIGIT_TO_LAYER_COLOR_MAP.get(randomDigits) ?? DEFAULT_ZONE_COLOR
}

function getCustomZoneStyle(color: string | undefined, name: string | undefined) {
  const fill = new Fill({
    color
  })

  const stroke = new Stroke({
    color: DEFAULT_ZONE_BORDER,
    width: 1
  })

  return new Style({
    fill,
    stroke,
    text: new Text({
      fill: new Fill({ color: DEFAULT_ZONE_BORDER }),
      font: '12px Marianne',
      stroke: LABEL_HALO,
      text: name
    })
  })
}
