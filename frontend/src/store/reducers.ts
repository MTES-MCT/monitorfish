import { monitorenvApi, monitorfishApi, monitorfishPublicApi } from '@api/api'
import { geoserverApi } from '@api/geoserverApi'
import { alertReducer } from '@features/Alert/components/SideWindowAlerts/slice'
import { controlUnitDialogReducer } from '@features/ControlUnit/components/ControlUnitDialog/slice'
import { controlUnitListDialogPersistedReducer } from '@features/ControlUnit/components/ControlUnitListDialog/slice'
import { customZoneReducer, type CustomZoneState } from '@features/CustomZone/slice'
import { drawReducer } from '@features/Draw/slice'
import { interestPointReducer, type InterestPointState } from '@features/InterestPoint/slice'
import { logbookReducer, type LogbookState } from '@features/Logbook/slice'
import { mainWindowBannerReducer } from '@features/MainWindow/slice'
import { layerReducer, type LayerState } from '@features/Map/layer.slice'
import { backOfficeLayerReducer } from '@features/Map/layer.slice.backoffice'
import { mapReducer } from '@features/Map/slice'
import { measurementReducer, type MeasurementState } from '@features/Measurement/slice'
import { missionFormReducer } from '@features/Mission/components/MissionForm/slice'
import { missionListReducer, type MissionListState } from '@features/Mission/components/MissionList/slice'
import { newFeaturesReducer, type NewFeaturesState } from '@features/NewFeatures/slice'
import { liveVesselConfirmationReducer } from '@features/PositionReplay/liveVesselConfirmationSlice'
import { positionReplayOnboardingReducer } from '@features/PositionReplay/onboardingSlice'
import { positionReplayReducer } from '@features/PositionReplay/slice'
import { priorNotificationReducer, type PriorNotificationState } from '@features/PriorNotification/slice'
import { backofficePriorNotificationReducer } from '@features/PriorNotification/slice.backoffice'
import { backofficeProducerOrganizationMembershipReducer } from '@features/ProducerOrganizationMembership/slice.backoffice'
import { regulatoryLayerSearchReducer } from '@features/Regulation/components/RegulationSearch/slice'
import { regulationReducer, type RegulationState } from '@features/Regulation/slice'
import { reportingTableFiltersReducer } from '@features/Reporting/components/ReportingTable/Filters/slice'
import { reportingReducer, type ReportingState } from '@features/Reporting/slice'
import { semaphoresPersistedReducer } from '@features/Semaphores/slice'
import { sideWindowReducer } from '@features/SideWindow/slice'
import { startupNotificationReducer, type StartupNotificationState } from '@features/StartupNotification/slice'
import { stationReducer } from '@features/Station/slice'
import { vesselListReducer } from '@features/Vessel/components/VesselList/slice'
import { controlReducer } from '@features/Vessel/components/VesselSidebar/control.slice'
import { vesselReducer, type VesselState } from '@features/Vessel/slice'
import {
  vesselGroupListReducer,
  type VesselGroupListState
} from '@features/VesselGroup/components/VesselGroupList/slice'
import { vesselGroupReducer } from '@features/VesselGroup/slice'
import { beaconMalfunctionReducer } from 'domain/shared_slices/BeaconMalfunction'
import { displayedComponentReducer, type DisplayedComponentState } from 'domain/shared_slices/DisplayedComponent'
import { displayedErrorReducer } from 'domain/shared_slices/DisplayedError'
import { gearReducer } from 'domain/shared_slices/Gear'
import { globalSliceReducer } from 'domain/shared_slices/Global'
import { infractionReducer } from 'domain/shared_slices/Infraction'
import { speciesReducer } from 'domain/shared_slices/Species'
import createMigrate from 'redux-persist/es/createMigrate'
import persistReducer from 'redux-persist/es/persistReducer'
import autoMergeLevel2 from 'redux-persist/es/stateReconciler/autoMergeLevel2'
import storage from 'redux-persist/es/storage' // LocalStorage

import {
  MAIN_PERSISTOR_MISSION_MIGRATIONS,
  MAIN_PERSISTOR_STARTUP_NOTIFICATION_MIGRATIONS,
  MAIN_PERSISTOR_VESSEL_GROUP_LIST_MIGRATIONS,
  MAIN_PERSISTOR_VESSEL_GROUPS_MIGRATIONS,
  MAIN_PERSISTOR_VESSEL_MIGRATIONS
} from './migrations'

import type { VesselGroupState } from '@features/VesselGroup/slice'
import type { Reducer } from 'redux'
import type { PersistConfig } from 'redux-persist'

const persistReducerTyped: <S>(config: PersistConfig<S>, baseReducer: Reducer<S>) => Reducer<S> = persistReducer as any

// We do that to "type" the persisted reducer
const getCommonPersistReducerConfig = <S>(key: string, whitelist?: Array<keyof S>): PersistConfig<S> => ({
  key,
  stateReconciler: autoMergeLevel2,
  storage,
  ...(whitelist ? ({ whitelist } as any) : {})
})

const commonReducerList = {
  [geoserverApi.reducerPath]: geoserverApi.reducer,
  [monitorenvApi.reducerPath]: monitorenvApi.reducer,
  [monitorfishApi.reducerPath]: monitorfishApi.reducer,
  [monitorfishPublicApi.reducerPath]: monitorfishPublicApi.reducer,

  displayedError: displayedErrorReducer,
  gear: gearReducer,
  global: globalSliceReducer,
  mainWindowBanner: mainWindowBannerReducer,
  map: mapReducer,
  regulation: persistReducerTyped(
    { ...getCommonPersistReducerConfig<RegulationState>('backofficePersistorRegulation', ['processingRegulation']) },
    regulationReducer
  ),
  species: speciesReducer
}

export const mainReducer = {
  ...commonReducerList,

  alert: alertReducer,
  beaconMalfunction: beaconMalfunctionReducer,

  //  TODO Pass that to singular.
  controls: controlReducer,

  controlUnitDialog: controlUnitDialogReducer,
  controlUnitListDialog: controlUnitListDialogPersistedReducer,
  customZone: persistReducerTyped(
    { ...getCommonPersistReducerConfig<CustomZoneState>('mainPersistorCustomZone', ['zones']) },
    customZoneReducer
  ),
  displayedComponent: persistReducerTyped(
    {
      ...getCommonPersistReducerConfig<DisplayedComponentState>('mainPersistorDisplayedComponent', [
        'isMissionsLayerDisplayed',
        'isReportingLayerDisplayed',
        'areAISVesselsDisplayed'
      ])
    },
    displayedComponentReducer
  ),
  draw: drawReducer,
  fishingActivities: persistReducerTyped(
    { ...getCommonPersistReducerConfig<LogbookState>('mainPersistorLogbook', ['areFishingActivitiesShowedOnMap']) },
    logbookReducer
  ),
  infraction: infractionReducer,
  interestPoint: persistReducerTyped(
    { ...getCommonPersistReducerConfig<InterestPointState>('mainPersistorInterestPoint', ['interestPoints']) },
    interestPointReducer
  ),
  layer: persistReducerTyped(
    { ...getCommonPersistReducerConfig<LayerState>('mainPersistorLayer', ['isBaseMapCachedLocally']) },
    layerReducer
  ),
  liveVesselConfirmation: liveVesselConfirmationReducer,
  measurement: persistReducerTyped(
    { ...getCommonPersistReducerConfig<MeasurementState>('mainPersistorMeasurement', ['measurementsDrawed']) },
    measurementReducer
  ),
  missionForm: missionFormReducer,
  missionList: persistReducerTyped(
    {
      ...getCommonPersistReducerConfig<MissionListState>('mainPersistorMission', [
        'listFilterValues',
        'listSeafrontGroup'
      ]),
      migrate: createMigrate(MAIN_PERSISTOR_MISSION_MIGRATIONS),
      version: 0
    },
    missionListReducer
  ),
  newFeatures: persistReducerTyped(
    { ...getCommonPersistReducerConfig<NewFeaturesState>('mainPersistorNewFeatures', ['checkedFeatures']) },
    newFeaturesReducer
  ),
  positionReplay: positionReplayReducer,
  positionReplayOnboarding: positionReplayOnboardingReducer,
  priorNotification: persistReducerTyped(
    {
      ...getCommonPersistReducerConfig<PriorNotificationState>('mainPersistorPriorNotification', ['listFilterValues'])
    },
    priorNotificationReducer
  ),
  regulatoryLayerSearch: regulatoryLayerSearchReducer,
  reporting: persistReducerTyped(
    {
      ...getCommonPersistReducerConfig<ReportingState>('mainPersistorReporting', ['filters'])
    },
    reportingReducer
  ),
  reportingTableFilters: reportingTableFiltersReducer,
  semaphores: semaphoresPersistedReducer,
  sideWindow: sideWindowReducer,
  startupNotification: persistReducerTyped(
    {
      ...getCommonPersistReducerConfig<StartupNotificationState>('mainPersistorStartupNotification', ['dismissedIds']),
      migrate: createMigrate(MAIN_PERSISTOR_STARTUP_NOTIFICATION_MIGRATIONS),
      version: 0
    },
    startupNotificationReducer
  ),
  station: stationReducer,
  vessel: persistReducerTyped(
    {
      ...getCommonPersistReducerConfig<VesselState>('mainPersistorVessel', ['listFilterValues']),
      migrate: createMigrate(MAIN_PERSISTOR_VESSEL_MIGRATIONS),
      version: 0
    },
    vesselReducer
  ),
  vesselGroup: persistReducerTyped(
    {
      ...getCommonPersistReducerConfig<VesselGroupState>('mainPersistorVesselGroup', [
        'vesselGroupsIdsDisplayed',
        'areVesselsNotInVesselGroupsHidden',
        'filteredGroupType',
        'filteredSharing'
      ]),
      migrate: createMigrate(MAIN_PERSISTOR_VESSEL_GROUPS_MIGRATIONS),
      version: 1
    },
    vesselGroupReducer
  ),
  vesselGroupList: persistReducerTyped(
    {
      ...getCommonPersistReducerConfig<VesselGroupListState>('mainPersistorVesselGroupList', [
        'filteredExpired',
        'searchQuery'
      ]),
      migrate: createMigrate(MAIN_PERSISTOR_VESSEL_GROUP_LIST_MIGRATIONS),
      version: 1
    },
    vesselGroupListReducer
  ),
  vesselList: vesselListReducer
}

export const backofficeReducer = {
  ...commonReducerList,
  layer: backOfficeLayerReducer,
  priorNotification: backofficePriorNotificationReducer,
  producerOrganizationMembership: backofficeProducerOrganizationMembershipReducer
}
