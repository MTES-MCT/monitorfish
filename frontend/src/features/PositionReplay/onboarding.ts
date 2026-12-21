import { positionReplayOnboardingActions } from '@features/PositionReplay/onboardingSlice'
import { isCypress } from '@utils/isCypress'

import type { MainAppThunk } from '@store'

const ONBOARDING_DONE_LOCAL_STORAGE_KEY = 'POSITION_REPLAY_ONBOARDING_DONE'

export function markPositionReplayOnboardingAsDone() {
  localStorage.setItem(ONBOARDING_DONE_LOCAL_STORAGE_KEY, 'true')
}

export const startPositionReplayOnboardingIfNeverDone = (): MainAppThunk => dispatch => {
  if (isCypress() || localStorage.getItem(ONBOARDING_DONE_LOCAL_STORAGE_KEY) === 'true') {
    return
  }

  dispatch(positionReplayOnboardingActions.start())
}
