import { EnvironmentBox } from '@components/EnvironmentBox'
import { BannerStack } from '@features/MainWindow/components/BannerStack'
import { useMainWindowDataLoading } from '@features/MainWindow/hooks/useMainWindowDataLoading'
import { MainMap } from '@features/Map/components/MainMap'
import { PositionReplayBanner } from '@features/PositionReplay/components/PositionReplayBanner'
import { PositionReplayOnboarding } from '@features/PositionReplay/components/PositionReplayOnboarding'
import { useReplayedDateTimeInUrl } from '@features/PositionReplay/hooks/useReplayedDateTimeInUrl'
import { IUUReportingMapForm } from '@features/Reporting/components/IUUReportingMapForm'
import { SideWindowStatus } from '@features/SideWindow/constants'
import { StartupNotification } from '@features/StartupNotification/components'
import { useSaveUserLayersOnChange } from '@features/UserLayers/hooks/useSaveUserLayersOnChange'
import { OpenVesselPhotoSubmissionNotification } from '@features/Vessel/components/OpenVesselPhotoSubmissionNotification'
import { VesselFiltersHeadband } from '@features/Vessel/components/VesselFiltersHeadband'
import { VesselGroupMainWindowEdition } from '@features/VesselGroup/components/VesselGroupMainWindowEdition'
import { trackEvent } from '@hooks/useTracking'
import { getEnvironmentBorderStyle } from '@utils/getEnvironmentBorderStyle'
import { getEnvironmentData } from '@utils/getEnvironmentData'
import { useCallback, useEffect } from 'react'
import { useBeforeUnload } from 'react-router-dom'
import styled from 'styled-components'
import { LegacyRsuiteComponentsWrapper } from 'ui/LegacyRsuiteComponentsWrapper'

import { PreviewFilteredVessels } from './components/PreviewFilteredVessels'
import { useIsSuperUser } from '../../auth/hooks/useIsSuperUser'
import { useMainAppSelector } from '../../hooks/useMainAppSelector'
import { ControlUnitDialog } from '../ControlUnit/components/ControlUnitDialog'
import { DrawLayerModal } from '../Draw/components/DrawModal'
import { HealthcheckHeadband } from '../Healthcheck/components/HealthcheckHeadband'
import { MapButtons } from '../Map/components/MapButtons'
import { SideWindowLauncher } from '../SideWindow/SideWindowLauncher'

const { isEnvironmentBoxVisible } = getEnvironmentData()

export function MainWindow() {
  const isControlUnitDialogDisplayed = useMainAppSelector(
    state => state.displayedComponent.isControlUnitDialogDisplayed
  )
  const isSuperUser = useIsSuperUser()
  const isDrawLayerModalDisplayed = useMainAppSelector(state => state.displayedComponent.isDrawLayerModalDisplayed)
  const isDraftDirty = useMainAppSelector(state => state.missionForm.isDraftDirty)
  const status = useMainAppSelector(state => state.sideWindow.status)

  useEffect(() => {
    trackEvent({
      action: `Visite`,
      category: 'VISIT',
      name: isSuperUser ? 'CNSP' : 'EXT'
    })
  }, [isSuperUser])

  const warnOnUnload = useCallback(
    event => {
      if (status !== SideWindowStatus.CLOSED && isDraftDirty) {
        event.preventDefault()

        // https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeunload_event#examples
        // eslint-disable-next-line no-param-reassign
        event.returnValue = ''
      }
    },
    [isDraftDirty, status]
  )

  useBeforeUnload(warnOnUnload)
  useSaveUserLayersOnChange()
  useMainWindowDataLoading()
  useReplayedDateTimeInUrl()

  return (
    <>
      <HealthcheckHeadband />

      <PreviewFilteredVessels />

      <Wrapper $isEnvironmentBoxVisible={isEnvironmentBoxVisible} id="mainWindowWrapper">
        <EnvironmentBox />
        <BannerStack />
        <StartupNotification />
        <OpenVesselPhotoSubmissionNotification />

        <VesselFiltersHeadband />
        <PositionReplayBanner />
        <PositionReplayOnboarding />

        <LegacyRsuiteComponentsWrapper>
          <MapButtons />
        </LegacyRsuiteComponentsWrapper>

        <MainMap />

        {isControlUnitDialogDisplayed && <ControlUnitDialog />}

        <IUUReportingMapForm />
        {status !== SideWindowStatus.CLOSED && <SideWindowLauncher />}
        {isDrawLayerModalDisplayed && <DrawLayerModal />}
        <VesselGroupMainWindowEdition />
      </Wrapper>
    </>
  )
}

const Wrapper = styled.div<{
  $isEnvironmentBoxVisible: boolean
}>`
  ${p => getEnvironmentBorderStyle(p.$isEnvironmentBoxVisible)}
  font-size: 13px;
  overflow: hidden;
  width: ${p => (p.$isEnvironmentBoxVisible ? 'calc(100% - 8px)' : '100%')};
  height: ${p => (p.$isEnvironmentBoxVisible ? 'calc(100% - 10px)' : '100%')};
`
