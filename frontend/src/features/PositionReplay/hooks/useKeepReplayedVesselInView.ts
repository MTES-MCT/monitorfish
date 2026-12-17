import { OPENLAYERS_PROJECTION, WSG84_PROJECTION } from '@features/Map/constants'
import { keepVesselInView } from '@features/Map/useCases/animateMap'
import { selectIsPositionReplayActive } from '@features/PositionReplay/selectors'
import { selectSelectedVesselMarkerPosition } from '@features/Vessel/selectors/selectedVesselMarkerPosition'
import { VesselFeature } from '@features/Vessel/types/vessel'
import { useGetTopOffset } from '@hooks/useGetTopOffset'
import { useMainAppSelector } from '@hooks/useMainAppSelector'
import { transform } from 'ol/proj'
import { useEffect, useRef } from 'react'

/** Follows the selected vessel from one replayed date to another. */
export function useKeepReplayedVesselInView() {
  const isPositionReplayActive = useMainAppSelector(selectIsPositionReplayActive)
  const markerPosition = useMainAppSelector(selectSelectedVesselMarkerPosition)
  const selectedVesselFeatureId = useMainAppSelector(state =>
    state.vessel.selectedVesselIdentity
      ? VesselFeature.getVesselFeatureId(state.vessel.selectedVesselIdentity)
      : undefined
  )
  const topOffset = useGetTopOffset()

  const followedVesselFeatureIdRef = useRef<string | undefined>(undefined)
  const topOffsetRef = useRef(topOffset)

  // A banner opening must not move the map
  useEffect(() => {
    topOffsetRef.current = topOffset
  }, [topOffset])

  useEffect(() => {
    const isSameVessel = followedVesselFeatureIdRef.current === selectedVesselFeatureId
    followedVesselFeatureIdRef.current = selectedVesselFeatureId

    // The map is already centered on a vessel when it is opened
    if (!isPositionReplayActive || !isSameVessel || !markerPosition) {
      return
    }

    keepVesselInView(
      transform([markerPosition.longitude, markerPosition.latitude], WSG84_PROJECTION, OPENLAYERS_PROJECTION) as [
        number,
        number
      ],
      topOffsetRef.current
    )
  }, [isPositionReplayActive, markerPosition, selectedVesselFeatureId])
}
