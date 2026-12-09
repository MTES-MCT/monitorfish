import { missionFormActions } from '@features/Mission/components/MissionForm/slice'
import { showRegulatoryZoneMetadata } from '@features/Regulation/useCases/showRegulatoryZoneMetadata'
import { reportingActions } from '@features/Reporting/slice'
import { semaphoresActions } from '@features/Semaphores/slice'
import { stationActions } from '@features/Station/slice'
import { showVessel } from '@features/Vessel/useCases/showVessel'
import { showVesselTrack } from '@features/Vessel/useCases/showVesselTrack'
import { FeatureWithCodeAndEntityId } from '@libs/FeatureWithCodeAndEntityId'
import { isControl } from 'domain/entities/controls'
import GeoJSON from 'ol/format/GeoJSON'

import { showAISVesselTrack } from '../../Vessel/useCases/showAISVesselTrack'
import { LayerProperties, OPENLAYERS_PROJECTION } from '../constants'
import { MonitorFishMap } from '../Map.types'

import type { AISVessel } from '@features/Vessel/AISVessel.types'
import type { Vessel } from '@features/Vessel/Vessel.types'
import type { MainAppDispatch } from '@store'
import type { HybridAppThunk } from '@store/types'
import type { Feature as GeoJSONFeature, Point } from 'geojson'
import type { Feature } from 'ol'
import type { FeatureLike } from 'ol/Feature'
import type { Geometry } from 'ol/geom'

const geoJSONParser = new GeoJSON()

const toGeoJSONPoint = (feature: FeatureLike): GeoJSONFeature<Point> =>
  geoJSONParser.writeFeatureObject(feature as Feature<Geometry>, {
    featureProjection: OPENLAYERS_PROJECTION
  }) as GeoJSONFeature<Point>

export const clickOnMapFeature =
  (mapClick: MonitorFishMap.MapClick): HybridAppThunk =>
  (dispatch, getState) => {
    const { ctrlKeyPressed, feature } = mapClick
    const featureId = feature?.getId()?.toString()
    if (!feature || !featureId) {
      return
    }

    if (feature instanceof FeatureWithCodeAndEntityId) {
      switch (feature.code) {
        case MonitorFishMap.MonitorFishLayer.STATION:
          dispatch(stationActions.selectStationId(feature.entityId))

          return

        case MonitorFishMap.MonitorFishLayer.SEMAPHORE:
          dispatch(semaphoresActions.setSelectedSemaphore(feature.entityId))

          return

        default:
          break
      }
    }

    if (featureId.includes(LayerProperties.REGULATORY.code)) {
      const { topic, zone } = feature.getProperties()
      dispatch(showRegulatoryZoneMetadata({ topic, zone }, false))

      return
    }

    if (featureId.includes(MonitorFishMap.MonitorFishLayer.MISSION_PIN_POINT)) {
      dispatch(missionFormActions.setSelectedMissionGeoJSON(toGeoJSONPoint(feature)))

      return
    }

    if (featureId.includes(LayerProperties.REPORTING.code)) {
      dispatch(reportingActions.toggleSelectedReportingFeatureId(featureId))

      return
    }

    if (
      featureId.includes(MonitorFishMap.MonitorFishLayer.MISSION_ACTION_SELECTED) &&
      isControl(feature.get('actionType'))
    ) {
      dispatch(missionFormActions.setSelectedMissionActionGeoJSON(toGeoJSONPoint(feature)))

      return
    }

    if (getState().global.previewFilteredVesselsMode) {
      return
    }

    // Vessel dispatches can only be called from the main app (map)
    const mainAppDispatch = dispatch as MainAppDispatch

    if (featureId.startsWith(MonitorFishMap.MonitorFishLayer.VESSELS)) {
      const vessel = (feature as Vessel.VesselLastPositionFeature).getProperties() as Vessel.VesselIdentity
      mainAppDispatch(ctrlKeyPressed ? showVesselTrack(vessel, null) : showVessel(vessel, false))

      return
    }

    if (featureId.startsWith(MonitorFishMap.MonitorFishLayer.AIS_VESSELS)) {
      const aisVessel = (feature as AISVessel.AISVesselLastPositionFeature).getProperties() as AISVessel.AISVessel
      mainAppDispatch(showAISVesselTrack(aisVessel))
    }
  }
