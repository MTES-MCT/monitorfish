import { LayerProperties } from '@features/Map/constants'
import { MonitorFishMap } from '@features/Map/Map.types'
import { FeatureWithCodeAndEntityId } from '@libs/FeatureWithCodeAndEntityId'
import { OPENLAYERS_PROJECTION, WSG84_PROJECTION } from '@mtes-mct/monitor-ui'
import { reduce } from 'lodash-es'
import { GeoJSON } from 'ol/format'
import { Icon, Style } from 'ol/style'

import type { Semaphore } from '../types'
import type { EntityState } from '@reduxjs/toolkit'
import type { Geometry } from 'ol/geom'

export const getSemaphoreZoneFeature = (semaphore: Semaphore) => {
  const geoJSON = new GeoJSON()
  const geometry = geoJSON.readGeometry(semaphore.geom, {
    dataProjection: WSG84_PROJECTION,
    featureProjection: OPENLAYERS_PROJECTION
  })

  if (!geometry) {
    return undefined
  }

  const feature = new FeatureWithCodeAndEntityId({
    code: MonitorFishMap.MonitorFishLayer.SEMAPHORE,
    entityId: semaphore.id,
    geometry
  })
  feature.setId(`${LayerProperties.SEMAPHORE.code}:${semaphore.id}`)
  feature.setProperties({
    base: semaphore.base,
    email: semaphore.email,
    id: semaphore.id,
    isHighlighted: false,
    isSelected: false,
    name: semaphore.name,
    overlayCoordinates: undefined,
    phoneNumber: semaphore.phoneNumber,
    unit: semaphore.unit,
    url: semaphore.url
  })

  return feature
}

export function getSemaphoresPoint(
  semaphores: EntityState<Semaphore, number> | undefined
): FeatureWithCodeAndEntityId<Geometry>[] {
  return reduce(
    semaphores?.entities,
    (features, semaphore) => {
      if (semaphore && semaphore.geom) {
        const semaphoreFeature = getSemaphoreZoneFeature(semaphore)
        if (!semaphoreFeature) {
          return features
        }
        features.push(semaphoreFeature)
      }

      return features
    },
    [] as FeatureWithCodeAndEntityId<Geometry>[]
  )
}

export const getSemaphoreStyle = feature => {
  const isSemaphoreHighlighted = feature.get('isHighlighted')
  const semaphoreStyle = new Style({
    image: new Icon({
      src: `map-icons/semaphore_border${isSemaphoreHighlighted ? '_highlighted' : ''}.svg`
    })
  })

  return [semaphoreStyle]
}
