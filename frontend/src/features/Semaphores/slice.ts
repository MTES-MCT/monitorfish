import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { persistReducer } from 'redux-persist'
import storage from 'redux-persist/es/storage'

import type { Semaphore } from './types'

const persistConfig = {
  blacklist: ['selectedSemaphoreId', 'isSemaphoreHighlighted'],
  key: 'semaphores',
  storage
}

type SemaphoresState = {
  isSemaphoreHighlighted: boolean
  selectedSemaphoreId: number | undefined
  semaphoresResearchHistory: Semaphore[]
}

const INITIAL_STATE: SemaphoresState = {
  isSemaphoreHighlighted: false,
  selectedSemaphoreId: undefined,
  semaphoresResearchHistory: []
}

const semaphoresSlice = createSlice({
  initialState: INITIAL_STATE,
  name: 'semaphoresSlice',
  reducers: {
    addSemaphore(state, action: PayloadAction<Semaphore>) {
      if (state.semaphoresResearchHistory.length === 5) {
        state.semaphoresResearchHistory.shift()
      }
      if (!state.semaphoresResearchHistory.find(registeredSemaphore => registeredSemaphore.id === action.payload.id)) {
        state.semaphoresResearchHistory.push(action.payload)
      }
    },
    resetSelectedSemaphore(state) {
      state.selectedSemaphoreId = undefined
    },
    setIsSemaphoreHighlighted(state, action: PayloadAction<boolean>) {
      state.isSemaphoreHighlighted = action.payload
    },
    setSelectedSemaphore(state, action: PayloadAction<number | undefined>) {
      state.selectedSemaphoreId = action.payload
    }
  }
})

export const semaphoresActions = semaphoresSlice.actions

export const semaphoresPersistedReducer = persistReducer(persistConfig, semaphoresSlice.reducer)
