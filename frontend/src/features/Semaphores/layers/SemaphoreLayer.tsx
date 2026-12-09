import { useGetSemaphoresQuery } from '@api/semaphore'
import { LayerProperties } from '@features/Map/constants'
import { MonitorFishMap } from '@features/Map/Map.types'
import { monitorfishMap } from '@features/Map/monitorfishMap'
import { useMainAppSelector } from '@hooks/useMainAppSelector'
import { VectorLayerWithCode } from '@libs/VectorLayerWithCode'
import VectorSource from 'ol/source/Vector'
import { memo, useEffect, useMemo, useState } from 'react'

import { getSemaphoresPoint, getSemaphoreStyle } from './utils'

import type { VectorSourceForFeatureWithCodeAndEntityId } from '@features/Map/types'

function UnmemoizedSemaphoreLayer() {
  const [vectorSource] = useState(() => new VectorSource() as VectorSourceForFeatureWithCodeAndEntityId)
  const [vectorLayer] = useState(
    () =>
      new VectorLayerWithCode({
        className: MonitorFishMap.MonitorFishLayer.SEMAPHORE,
        code: MonitorFishMap.MonitorFishLayer.SEMAPHORE,
        isClickable: true,
        isHoverable: true,
        source: vectorSource,
        style: getSemaphoreStyle,
        zIndex: LayerProperties.SEMAPHORE.zIndex
      })
  )

  const isSemaphoreLayerDisplayed = useMainAppSelector(state => state.displayedComponent.isSemaphoreLayerDisplayed)
  const selectedSemaphoreFeatureId = useMainAppSelector(state => state.semaphores.selectedSemaphoreId)
  const isHighlightedSemaphore = useMainAppSelector(state => state.semaphores.isSemaphoreHighlighted)

  const { data } = useGetSemaphoresQuery()

  const semaphoresAsFeatures = useMemo(
    () => (isSemaphoreLayerDisplayed ? getSemaphoresPoint(data) : []),
    [isSemaphoreLayerDisplayed, data]
  )

  useEffect(() => {
    const fetureCode = MonitorFishMap.MonitorFishLayer.SEMAPHORE
    vectorSource.forEachFeature(feature => {
      feature.setState({
        isHighlighted:
          feature.code === fetureCode && feature.entityId === selectedSemaphoreFeatureId && isHighlightedSemaphore,
        isSelected: feature.code === fetureCode && feature.entityId === selectedSemaphoreFeatureId
      })
    })
  }, [vectorSource, selectedSemaphoreFeatureId, isHighlightedSemaphore])

  useEffect(() => {
    vectorSource.clear()
    vectorSource.addFeatures(semaphoresAsFeatures)
  }, [vectorSource, semaphoresAsFeatures])

  useEffect(() => {
    monitorfishMap.getLayers().push(vectorLayer)

    return () => {
      monitorfishMap.removeLayer(vectorLayer)
    }
  }, [vectorLayer])

  return null
}

export const SemaphoreLayer = memo(UnmemoizedSemaphoreLayer)
SemaphoreLayer.displayName = 'SemaphoreLayer'
