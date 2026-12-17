import { LayerProperties } from '@features/Map/constants'
import VectorImageLayer from 'ol/layer/VectorImage'

import { getRegulatoryVectorSource } from './getRegulatoryVectorSource'
import { getRegulatoryLayerStyles } from '../layers/styles/regulatoryLayer.style'

import type { MonitorFishMap } from '@features/Map/Map.types'
import type { HybridAppThunk } from '@store/types'
import type { Feature } from 'ol'
import type { Geometry } from 'ol/geom'
import type VectorSource from 'ol/source/Vector'

export const getVectorOLLayer =
  (
    nextVisibleLayer: MonitorFishMap.ShowedLayer,
    zonesFetchedTogether: MonitorFishMap.ShowedLayer[]
  ): HybridAppThunk<VectorImageLayer<VectorSource<Feature<Geometry>>>> =>
  dispatch => {
    const name = `${LayerProperties.REGULATORY.code}:${nextVisibleLayer.topic}:${nextVisibleLayer.zone}`
    const source = dispatch(getRegulatoryVectorSource(nextVisibleLayer, zonesFetchedTogether))

    const newLayer = new VectorImageLayer({
      className: 'regulatory',
      source,
      style: (feature, resolution) => getRegulatoryLayerStyles(feature, resolution, nextVisibleLayer)
    })

    newLayer.setProperties({ code: name, isClickable: true, isHoverable: true })

    return newLayer
  }
