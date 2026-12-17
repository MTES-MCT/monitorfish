import { type EntityState, createEntityAdapter } from '@reduxjs/toolkit'

import { monitorenvApi } from './api'

import type { Semaphore } from '@features/Semaphores/types'

const SemaphoreAdapter = createEntityAdapter<Semaphore>()
const initialState = SemaphoreAdapter.getInitialState()

export const semaphoreAPI = monitorenvApi.injectEndpoints({
  endpoints: build => ({
    getSemaphores: build.query<EntityState<Semaphore, number>, void>({
      query: () => '/v1/semaphores',
      transformResponse: (response: Semaphore[]) => SemaphoreAdapter.setAll(initialState, response)
    })
  })
})

export const { useGetSemaphoresQuery } = semaphoreAPI
