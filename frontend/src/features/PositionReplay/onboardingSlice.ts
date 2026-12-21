import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type PositionReplayOnboardingState = {
  isRunning: boolean
  stepIndex: number
}
const INITIAL_STATE: PositionReplayOnboardingState = {
  isRunning: false,
  stepIndex: 0
}

const positionReplayOnboardingSlice = createSlice({
  initialState: INITIAL_STATE,
  name: 'positionReplayOnboarding',
  reducers: {
    setStepIndex(state, action: PayloadAction<number>) {
      if (!state.isRunning) {
        return state
      }

      return { ...state, stepIndex: action.payload }
    },

    start() {
      return { isRunning: true, stepIndex: 0 }
    },

    stop() {
      return INITIAL_STATE
    }
  }
})

export const positionReplayOnboardingActions = positionReplayOnboardingSlice.actions
export const positionReplayOnboardingReducer = positionReplayOnboardingSlice.reducer
