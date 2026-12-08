import { useGetSemaphoresQuery } from '@api/semaphore'
import { useMapOverlay } from '@features/Map/components/Overlay/hooks/useMapOverlay'
import { LayerProperties } from '@features/Map/constants'
import { MonitorFishMap } from '@features/Map/Map.types'
import { getSemaphoreZoneFeature } from '@features/Semaphores/layers/utils'
import { useMainAppSelector } from '@hooks/useMainAppSelector'
import { FeatureWithCodeAndEntityId } from '@libs/FeatureWithCodeAndEntityId'
import { Feature } from 'ol'
import Point from 'ol/geom/Point'
import { useMemo, useRef } from 'react'
import styled from 'styled-components'

import { SemaphoreCard } from './SemaphoreCard'

const MARGINS = {
  xLeft: 50,
  xMiddle: 30,
  xRight: -55,
  yBottom: 50,
  yMiddle: 100,
  yTop: -50
}

export type SemaphoreOverlayProps = {
  feature: Feature | FeatureWithCodeAndEntityId | undefined
  isSelected?: boolean
  onDrag?: (anchorCoordinates: number[], nextCoordinates: number[], offset: number[]) => void
  zoomHasChanged?: number | undefined
}
export function SemaphoreOverlay({ feature, onDrag, zoomHasChanged }: SemaphoreOverlayProps) {
  const reportingCardRef = useRef<HTMLDivElement | null>(null)
  const { data } = useGetSemaphoresQuery()

  const isSemaphoreLayerDisplayed = useMainAppSelector(state => state.displayedComponent.isSemaphoreLayerDisplayed)
  const selectedSemaphoreId = useMainAppSelector(state => state.semaphores.selectedSemaphoreId)

  const selectedSemaphore = useMemo(
    () => (selectedSemaphoreId ? data?.entities?.[selectedSemaphoreId] : undefined),
    [data?.entities, selectedSemaphoreId]
  )

  const selectedSemaphoreFeature = useMemo(
    () => (selectedSemaphoreId && selectedSemaphore ? getSemaphoreZoneFeature(selectedSemaphore) : undefined),
    [selectedSemaphore, selectedSemaphoreId]
  )
  const isHoveringSemaphore = !!feature?.getId()?.toString().includes(MonitorFishMap.MonitorFishLayer.SEMAPHORE)

  const semaphoreFeature = isHoveringSemaphore ? feature : selectedSemaphoreFeature

  const isVisible = !!semaphoreFeature && isSemaphoreLayerDisplayed

  const olCoordinates = useMemo(() => {
    const geom = semaphoreFeature?.getGeometry()

    return geom instanceof Point ? geom.getCoordinates() : undefined
  }, [semaphoreFeature])

  const { overlayElementRef } = useMapOverlay({
    coordinates: olCoordinates,
    initialOffset: [0, 0],
    margins: MARGINS,
    onDrag,
    overlayHeight: 0,
    zIndex: LayerProperties[MonitorFishMap.MonitorFishLayer.SEMAPHORE].zIndex,
    zoomHasChanged
  })

  return (
    <WrapperToBeKeptForDOMManagement>
      <Overlay ref={overlayElementRef}>
        {isVisible && (
          <SemaphoreCard
            ref={reportingCardRef}
            feature={semaphoreFeature}
            isSelected={semaphoreFeature?.get('id') === selectedSemaphoreId}
          />
        )}
      </Overlay>
    </WrapperToBeKeptForDOMManagement>
  )
}

const Overlay = styled.div``

/** Stays in the React DOM tree so React can cleanly unmount it. OL manages the inner div instead. */
const WrapperToBeKeptForDOMManagement = styled.div``
