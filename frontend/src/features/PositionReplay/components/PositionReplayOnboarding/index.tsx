import { markPositionReplayOnboardingAsDone } from '@features/PositionReplay/onboarding'
import { positionReplayOnboardingActions } from '@features/PositionReplay/onboardingSlice'
import { VesselSidebarTab } from '@features/Vessel/types/vessel'
import { openVesselSidebarTab } from '@features/Vessel/useCases/openVesselSidebarTab'
import { useMainAppDispatch } from '@hooks/useMainAppDispatch'
import { useMainAppSelector } from '@hooks/useMainAppSelector'
import { THEME } from '@mtes-mct/monitor-ui'
import { useCallback, useEffect, useMemo } from 'react'
import { ACTIONS, EVENTS, Joyride, STATUS } from 'react-joyride'

import { OnboardingTooltip } from './OnboardingTooltip'
import { getSteps, VESSEL_CLICK_STEP_INDEX } from './steps'

import type { EventData } from 'react-joyride'

/** Over the position replay banner and the vessel sidebar. */
const ONBOARDING_Z_INDEX = 10000

export function PositionReplayOnboarding() {
  const dispatch = useMainAppDispatch()
  const isRunning = useMainAppSelector(state => state.positionReplayOnboarding.isRunning)
  const stepIndex = useMainAppSelector(state => state.positionReplayOnboarding.stepIndex)
  const isVesselSelected = useMainAppSelector(state => !!state.vessel.selectedVesselIdentity)

  const steps = useMemo(
    () =>
      getSteps(async () => {
        await dispatch(openVesselSidebarTab(VesselSidebarTab.VOYAGES))
      }),
    [dispatch]
  )

  useEffect(() => {
    if (isRunning && stepIndex === VESSEL_CLICK_STEP_INDEX && isVesselSelected) {
      dispatch(positionReplayOnboardingActions.setStepIndex(VESSEL_CLICK_STEP_INDEX + 1))
    }
  }, [dispatch, isRunning, isVesselSelected, stepIndex])

  const handleEvent = useCallback(
    ({ action, index, status, type }: EventData) => {
      if (status === STATUS.FINISHED || status === STATUS.SKIPPED) {
        markPositionReplayOnboardingAsDone()
        dispatch(positionReplayOnboardingActions.stop())

        return
      }

      if (type !== EVENTS.STEP_AFTER && type !== EVENTS.TARGET_NOT_FOUND) {
        return
      }

      const direction = action === ACTIONS.PREV ? -1 : 1
      const nextIndex = index + direction
      // The vessel click step would be passed right away
      const isVesselClickStepPassed = nextIndex === VESSEL_CLICK_STEP_INDEX && isVesselSelected

      dispatch(
        positionReplayOnboardingActions.setStepIndex(isVesselClickStepPassed ? nextIndex + direction : nextIndex)
      )
    },
    [dispatch, isVesselSelected]
  )

  return (
    <Joyride
      continuous
      onEvent={handleEvent}
      options={{
        closeButtonAction: 'skip',
        dismissKeyAction: false,
        overlayClickAction: false,
        primaryColor: THEME.color.charcoal,
        skipBeacon: true,
        spotlightRadius: 2,
        textColor: THEME.color.gunMetal,
        zIndex: ONBOARDING_Z_INDEX
      }}
      run={isRunning}
      stepIndex={stepIndex}
      steps={steps}
      tooltipComponent={OnboardingTooltip}
    />
  )
}
