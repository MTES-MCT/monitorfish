import { describe, expect, it } from '@jest/globals'

import { positionReplayOnboardingActions, positionReplayOnboardingReducer } from '../onboardingSlice'

describe('PositionReplay/onboardingSlice', () => {
  it('should start the onboarding at the first step', () => {
    const state = positionReplayOnboardingReducer(
      { isRunning: false, stepIndex: 3 },
      positionReplayOnboardingActions.start()
    )

    expect(state).toEqual({ isRunning: true, stepIndex: 0 })
  })

  it('should not move to another step when the onboarding is not running', () => {
    const state = positionReplayOnboardingReducer(
      { isRunning: false, stepIndex: 0 },
      positionReplayOnboardingActions.setStepIndex(2)
    )

    expect(state).toEqual({ isRunning: false, stepIndex: 0 })
  })

  it('should move to another step when the onboarding is running', () => {
    const state = positionReplayOnboardingReducer(
      { isRunning: true, stepIndex: 0 },
      positionReplayOnboardingActions.setStepIndex(2)
    )

    expect(state).toEqual({ isRunning: true, stepIndex: 2 })
  })
})
