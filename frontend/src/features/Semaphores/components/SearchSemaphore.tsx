import { useGetSemaphoresQuery } from '@api/semaphore'
import { MapToolBox } from '@features/Map/components/MapButtons/shared/MapToolBox'
import { MapBox } from '@features/Map/constants'
import { fitMapToVesselTrack } from '@features/Map/useCases/animateMap'
import { useMainAppDispatch } from '@hooks/useMainAppDispatch'
import { useMainAppSelector } from '@hooks/useMainAppSelector'
import { Accent, CustomSearch, Icon, MapMenuDialog, OPENLAYERS_PROJECTION, Search, Size } from '@mtes-mct/monitor-ui'
import { setDisplayedComponents } from 'domain/shared_slices/DisplayedComponent'
import { setRightMapBoxDisplayed } from 'domain/use_cases/setRightMapBoxDisplayed'
import { reduce } from 'lodash-es'
import GeoJSON from 'ol/format/GeoJSON'
import { useMemo, useState } from 'react'
import styled from 'styled-components'

import { semaphoresActions } from '../slice'

import type { Semaphore } from '../types'
import type { Feature } from 'ol'

const zoomOnSemaphore = geom => {
  const feature = new GeoJSON({
    featureProjection: OPENLAYERS_PROJECTION
  }).readFeature(geom) as Feature

  const extent = feature?.getGeometry()?.getExtent()
  if (extent) {
    fitMapToVesselTrack(extent)
  }
}

export function SearchSemaphores({ isOpened }: { isOpened: boolean }) {
  const dispatch = useMainAppDispatch()
  const rightMapBoxOpened = useMainAppSelector(state => state.global.rightMapBoxOpened)

  const { data } = useGetSemaphoresQuery()

  const isSemaphoreLayerDisplayed = useMainAppSelector(state => state.displayedComponent.isSemaphoreLayerDisplayed)
  const semaphoresResearchHistory = useMainAppSelector(state => state.semaphores.semaphoresResearchHistory)

  const [isSemaphoresHistoryVisible, setIsSemaphoresHistoryVisible] = useState(semaphoresResearchHistory.length > 0)

  const options = useMemo(
    () =>
      reduce(
        data?.entities,
        (semaphoreOptions, semaphore) => {
          if (semaphore) {
            semaphoreOptions.push({ label: semaphore.unit ?? semaphore.name, value: semaphore })
          }

          return semaphoreOptions
        },
        [] as { label: string; value: Semaphore }[]
      ).sort((a, b) => a.label.localeCompare(b.label)),
    [data?.entities]
  )
  const customSearch = useMemo(
    () =>
      new CustomSearch<{ label: string; value: Semaphore }>(options, ['value.name', 'value.unit'], {
        isStrict: true
      }),
    [options]
  )

  const closeSearchSemaphore = () => {
    dispatch(setRightMapBoxDisplayed(rightMapBoxOpened === MapBox.SEMAPHORES ? undefined : MapBox.SEMAPHORES))
  }

  const setSemaphoreVisibilityOnMap = () => {
    dispatch(setDisplayedComponents({ isSemaphoreLayerDisplayed: !isSemaphoreLayerDisplayed }))
  }

  const handleSelectSemaphore = (selectedSemaphore: Semaphore) => {
    if (selectedSemaphore) {
      dispatch(semaphoresActions.addSemaphore(selectedSemaphore))
      dispatch(semaphoresActions.setSelectedSemaphore(selectedSemaphore.id))
      zoomOnSemaphore(selectedSemaphore.geom)
    }
  }

  const handleQuerySemaphore = () => {
    setIsSemaphoresHistoryVisible(false)
  }
  const onClose = () => {
    setIsSemaphoresHistoryVisible(true)
  }
  const selectRegisteredSemaphore = (selectedRegisteredSemaphore: Semaphore) => {
    dispatch(semaphoresActions.setSelectedSemaphore(selectedRegisteredSemaphore.id))
    zoomOnSemaphore(selectedRegisteredSemaphore.geom)
  }

  return (
    <MapToolBox isOpen={isOpened}>
      <MapMenuDialog.Container style={{ margin: '0' }}>
        <MapMenuDialog.Header>
          <MapMenuDialog.CloseButton Icon={Icon.Close} onClick={closeSearchSemaphore} />
          <MapMenuDialog.Title>Sémaphores</MapMenuDialog.Title>

          <MapMenuDialog.VisibilityButton
            accent={Accent.SECONDARY}
            Icon={isSemaphoreLayerDisplayed ? Icon.Display : Icon.Hide}
            onClick={setSemaphoreVisibilityOnMap}
          />
        </MapMenuDialog.Header>

        <StyledSearch
          customSearch={customSearch}
          isLabelHidden
          isLight
          label="Rechercher un sémaphore"
          name="search-semaphore"
          onChange={handleSelectSemaphore}
          onClose={onClose}
          onQuery={handleQuerySemaphore}
          options={options}
          optionValueKey="name"
          placeholder="Rechercher un sémaphore"
          size={Size.LARGE}
        />

        {isSemaphoresHistoryVisible && (
          <StyledRegisteredSemaphoreList>
            <StyledHistoricTitle>Historique de recherche</StyledHistoricTitle>
            {semaphoresResearchHistory.map(semaphore => (
              <StyledRegisteredSemaphore key={semaphore.id} onClick={() => selectRegisteredSemaphore(semaphore)}>
                {semaphore.unit ?? semaphore.name}
              </StyledRegisteredSemaphore>
            ))}
          </StyledRegisteredSemaphoreList>
        )}
      </MapMenuDialog.Container>
    </MapToolBox>
  )
}

const StyledSearch = styled(Search)`
  .rs-picker-menu {
    width: 100%;
  }
`

const StyledRegisteredSemaphoreList = styled.div`
  display: flex;
  flex-direction: column;
  align-items: start;
  gap: 16px;
  border-top: 1px solid ${p => p.theme.color.lightGray};
`

const StyledHistoricTitle = styled.span`
  color: ${p => p.theme.color.slateGray};
  padding: 16px 16px 0px 16px;
  font-size: 11px;
`

const StyledRegisteredSemaphore = styled.button`
  background-color: ${p => p.theme.color.white};
  color: ${p => p.theme.color.gunMetal};
  font: normal normal medium 13px/18px Marianne;
  padding-left: 16px;
  padding-right: 16px;
  text-align: initial;
  width: 100%;

  &:last-child {
    padding-bottom: 16px;
  }
`
