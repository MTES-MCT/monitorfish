import { monitorfishApi } from '@api/api'
import { HttpStatusCode, RtkCacheTagType } from '@api/constants'
import { getReplayedVessel } from '@features/PositionReplay/replayedVessel'
import { ReplayedVesselSchema } from '@features/PositionReplay/schemas/ReplayedVesselSchema'
import { VesselReportingsSchema } from '@features/Reporting/schemas/VesselReportingsSchema'
import { ActiveVesselSchema } from '@features/Vessel/schemas/ActiveVesselSchema'
import { AISVesselSchema } from '@features/Vessel/schemas/AISVesselSchema'
import { ContactMethodSchema } from '@features/Vessel/schemas/ContactMethodSchema'
import { ControlledVesselSchema } from '@features/Vessel/schemas/ControlledVesselSchema'
import { VesselSchema } from '@features/Vessel/schemas/VesselSchema'
import { DisplayedErrorKey } from '@libs/DisplayedError/constants'
import { FrontendApiError } from '@libs/FrontendApiError'
import { getUrlOrPathWithQueryParams } from '@utils/getUrlOrPathWithQueryParams'
import { parseOrReturn } from '@utils/parseOrReturn.ts'
import { parseSampleOrReturn } from '@utils/parseSampleOrReturn'
import { displayedErrorActions } from 'domain/shared_slices/DisplayedError'
import { displayOrLogError } from 'domain/use_cases/error/displayOrLogError'

import { getVesselIdentityFromLegacyVesselIdentity, getVesselIdentityPropsAsEmptyStringsWhenUndefined } from './utils'
import { Vessel } from './Vessel.types'

import type { Meta } from '@api/BackendApi.types'
import type { ReplayedVesselData } from '@features/PositionReplay/types'
import type { VesselReportings } from '@features/Reporting/types'
import type { AISVessel } from '@features/Vessel/AISVessel.types'
import type { TrackRequest } from '@features/Vessel/types/types'
import type { VesselLocation } from '@features/Vessel/types/vessel'

const ACTIVE_VESSELS_SAMPLE_SIZE = 100

const GET_AIS_VESSELS_ERROR_MESSAGE = "Nous n'avons pas pu récupérer les positions des navires AIS."
const GET_VESSELS_ERROR_MESSAGE = "Nous n'avons pas pu récupérer les positions des navires."
const GET_VESSEL_ERROR_MESSAGE = "Nous n'avons pas pu récupérer les informations de ce navire."
const GET_VESSEL_REPORTINGS_ERROR_MESSAGE = "Nous n'avons pas pu récupérer les signalements de ce navire."
const SEARCH_VESSELS_ERROR_MESSAGE = "Nous n'avons pas pu récupérer les navires correspondants à cette recherche."
const VESSEL_POSITIONS_ERROR_MESSAGE = "Nous n'avons pas pu récupérer les informations du navire"
const VESSEL_CONTACT_ERROR_MESSAGE = "Nous n'avons pas pu mettre à jour les modalités de contact du navire"

export const vesselApi = monitorfishApi.injectEndpoints({
  endpoints: builder => ({
    createVesselContactMethod: builder.mutation<void, Vessel.ContactMethod>({
      query: data => ({
        body: data,
        method: 'POST',
        url: `/vessels/contact_method`
      }),
      transformErrorResponse: response => new FrontendApiError(VESSEL_CONTACT_ERROR_MESSAGE, response)
    }),

    getActiveVessels: builder.query<Vessel.ActiveVessel[], void>({
      providesTags: () => [{ type: RtkCacheTagType.ActiveVessels }],
      query: () => `/vessels`,
      transformErrorResponse: response => new FrontendApiError(GET_VESSELS_ERROR_MESSAGE, response),
      /**
       * Thousands of vessels, to be processed without freezing the page on slow computers:
       * - only a sample is validated
       * - they are frozen, as Immer skips frozen objects instead of deeply walking them
       */
      transformResponse: (baseQueryReturnValue: Vessel.ActiveVessel[]) =>
        parseSampleOrReturn<Vessel.ActiveVessel>(
          baseQueryReturnValue,
          ActiveVesselSchema,
          ACTIVE_VESSELS_SAMPLE_SIZE
        ).map(vessel => Object.freeze(vessel))
    }),

    getAISVessels: builder.query<AISVessel.AISVessel[], VesselLocation | undefined>({
      query: vesselLocation => getUrlOrPathWithQueryParams('/vessels/ais', { vesselLocation }),
      transformErrorResponse: response => new FrontendApiError(GET_AIS_VESSELS_ERROR_MESSAGE, response),
      transformResponse: (baseQueryReturnValue: AISVessel.AISVessel[]) =>
        parseOrReturn<AISVessel.AISVessel>(baseQueryReturnValue, AISVesselSchema, true)
    }),

    getAISVesselsAtDateTime: builder.query<AISVessel.AISVessel[], string>({
      query: dateTime => getUrlOrPathWithQueryParams('/vessels/ais/replay', { dateTime }),
      transformErrorResponse: response => new FrontendApiError(GET_AIS_VESSELS_ERROR_MESSAGE, response),
      transformResponse: (baseQueryReturnValue: AISVessel.AISVessel[]) =>
        parseOrReturn<AISVessel.AISVessel>(baseQueryReturnValue, AISVesselSchema, true)
    }),

    getVessel: builder.query<Vessel.ControlledVessel, number>({
      providesTags: () => [{ type: RtkCacheTagType.Vessel }],
      query: id => `/vessels/${id}`,
      transformErrorResponse: response => new FrontendApiError(GET_VESSEL_ERROR_MESSAGE, response),
      transformResponse: (baseQueryReturnValue: Vessel.ControlledVessel) =>
        parseOrReturn<Vessel.ControlledVessel>(baseQueryReturnValue, ControlledVesselSchema, false)
    }),

    getVesselAISPositions: builder.query<Vessel.VesselPosition[], { mmsi: number; trackRequest: TrackRequest }>({
      query: ({ mmsi, trackRequest }) => {
        const trackDepth = trackRequest.trackDepth ?? ''
        const afterDateTime = trackRequest.afterDateTime?.toISOString() ?? ''
        const beforeDateTime = trackRequest.beforeDateTime?.toISOString() ?? ''

        return {
          method: 'GET',
          params: {
            afterDateTime,
            beforeDateTime,
            mmsi,
            trackDepth
          },

          url: `/vessels/ais/positions`
        }
      },
      transformErrorResponse: response => new FrontendApiError(VESSEL_POSITIONS_ERROR_MESSAGE, response)
    }),

    /**
     * Get enriched selected vessel and positions.
     *
     * Transforms the response by reading the JSON body and setting
     * `isTrackDepthModified` based on the response status.
     */
    getVesselAndPositions: builder.query<
      { isTrackDepthModified: boolean; vesselAndPositions: Vessel.VesselAndPositions },
      { trackRequest: TrackRequest; vesselIdentity: Vessel.VesselIdentity }
    >({
      providesTags: () => [{ type: RtkCacheTagType.SelectedVessel }],
      query: ({ trackRequest, vesselIdentity }) => {
        const { externalReferenceNumber, internalReferenceNumber, ircs, vesselId, vesselIdentifier } =
          getVesselIdentityPropsAsEmptyStringsWhenUndefined(getVesselIdentityFromLegacyVesselIdentity(vesselIdentity))
        const trackDepth = trackRequest.trackDepth ?? ''
        const afterDateTime = trackRequest.afterDateTime?.toISOString() ?? ''
        const beforeDateTime = trackRequest.beforeDateTime?.toISOString() ?? ''

        return {
          method: 'GET',
          params: {
            afterDateTime,
            beforeDateTime,
            externalReferenceNumber,
            internalReferenceNumber,
            IRCS: ircs,
            trackDepth,
            vesselId,
            vesselIdentifier
          },
          url: `/vessels/find`
        }
      },
      transformErrorResponse: response => new FrontendApiError(VESSEL_POSITIONS_ERROR_MESSAGE, response),
      transformResponse: async (baseQueryReturnValue: Vessel.VesselAndPositions, meta: Meta) => {
        // TODO We nee to also check the `positions` type
        if (baseQueryReturnValue.vessel) {
          parseOrReturn<Vessel.SelectedVessel>(baseQueryReturnValue.vessel, VesselSchema, false)
        }

        return {
          isTrackDepthModified: meta?.response?.status === HttpStatusCode.ACCEPTED,
          vesselAndPositions: baseQueryReturnValue
        }
      }
    }),

    getVesselContactToUpdate: builder.query<Vessel.ContactMethod | undefined, number>({
      query: id => `/vessels/contact_method/${id}`,
      transformResponse: (baseQueryReturnValue: Vessel.ContactMethod | undefined) => {
        if (!baseQueryReturnValue) {
          return undefined
        }

        return parseOrReturn<Vessel.ContactMethod>(baseQueryReturnValue, ContactMethodSchema, false)
      }
    }),

    /**
     * Get vessel VMS and AIS positions.
     *
     * Transforms the response by reading the JSON body and setting
     * `isTrackDepthModified` based on the response status.
     */
    getVesselPositions: builder.query<
      { isTrackDepthModified: boolean; positions: Vessel.VesselPosition[] },
      { trackRequest: TrackRequest; vesselIdentity: Vessel.VesselIdentity }
    >({
      query: ({ trackRequest, vesselIdentity }) => {
        const { externalReferenceNumber, internalReferenceNumber, ircs, vesselIdentifier } =
          getVesselIdentityPropsAsEmptyStringsWhenUndefined(getVesselIdentityFromLegacyVesselIdentity(vesselIdentity))
        const trackDepth = trackRequest.trackDepth ?? ''
        const afterDateTime = trackRequest.afterDateTime?.toISOString() ?? ''
        const beforeDateTime = trackRequest.beforeDateTime?.toISOString() ?? ''

        return {
          method: 'GET',
          params: {
            afterDateTime,
            beforeDateTime,
            externalReferenceNumber,
            internalReferenceNumber,
            IRCS: ircs,
            trackDepth,
            vesselIdentifier
          },

          url: `/vessels/positions`
        }
      },
      transformErrorResponse: response => new FrontendApiError(VESSEL_POSITIONS_ERROR_MESSAGE, response),
      transformResponse: async (baseQueryReturnValue: Vessel.VesselPosition[], meta: Meta) => ({
        isTrackDepthModified: meta?.response?.status === HttpStatusCode.ACCEPTED,
        positions: baseQueryReturnValue
      })
    }),

    getVesselReportingsByVesselIdentity: builder.query<
      VesselReportings,
      { fromDate: string; vesselIdentity: Vessel.VesselIdentity }
    >({
      // TODO Create a common generic handler since this pattern could be used with a few other RTK query hooks.
      onQueryStarted: async (_args, { dispatch, queryFulfilled }) => {
        try {
          await queryFulfilled
        } catch (err) {
          dispatch(
            displayOrLogError(
              (
                err as {
                  error: FrontendApiError
                }
              ).error, // `err.error` can only be a `FrontendApiError` that's what `transformErrorResponse()` always returns
              () => () => {
                // TODO Maybe `displayOrLogError()` should automatically unset the error boundary in the retryable use case?
                dispatch(displayedErrorActions.unset(DisplayedErrorKey.VESSEL_SIDEBAR_ERROR))
                dispatch(vesselApi.util.invalidateTags([RtkCacheTagType.Reportings]))
              },
              true,
              DisplayedErrorKey.VESSEL_SIDEBAR_ERROR
            )
          )
        }
      },
      providesTags: () => [{ type: RtkCacheTagType.Reportings }],
      query: ({ fromDate, vesselIdentity }) =>
        getUrlOrPathWithQueryParams('/vessels/reportings', {
          ...getVesselIdentityPropsAsEmptyStringsWhenUndefined(vesselIdentity),
          fromDate
        }),
      transformErrorResponse: response => new FrontendApiError(GET_VESSEL_REPORTINGS_ERROR_MESSAGE, response),
      transformResponse: (baseQueryReturnValue: VesselReportings) =>
        parseOrReturn<VesselReportings>(baseQueryReturnValue, VesselReportingsSchema, false)
    }),

    getVesselsAtDateTime: builder.query<Vessel.ReplayedVessel[], string>({
      query: dateTime => getUrlOrPathWithQueryParams('/vessels/replay', { dateTime }),
      transformErrorResponse: response => new FrontendApiError(GET_VESSELS_ERROR_MESSAGE, response),
      transformResponse: (baseQueryReturnValue: ReplayedVesselData[]) =>
        parseSampleOrReturn<ReplayedVesselData>(
          baseQueryReturnValue,
          ReplayedVesselSchema,
          ACTIVE_VESSELS_SAMPLE_SIZE
        ).map(replayedVesselData => Object.freeze(getReplayedVessel(replayedVesselData)))
    }),

    searchVessels: builder.query<Vessel.VesselIdentity[], Vessel.ApiSearchFilter>({
      query: filter => getUrlOrPathWithQueryParams('/vessels/search', filter),
      transformErrorResponse: response => new FrontendApiError(SEARCH_VESSELS_ERROR_MESSAGE, response)
    }),

    updateVesselContactMethod: builder.mutation<void, Vessel.ContactMethod>({
      query: data => ({
        body: data,
        method: 'PUT',
        url: `/vessels/contact_method`
      }),
      transformErrorResponse: response => new FrontendApiError(VESSEL_CONTACT_ERROR_MESSAGE, response)
    })
  })
})

export const {
  useCreateVesselContactMethodMutation,
  useGetActiveVesselsQuery,
  useGetAISVesselsAtDateTimeQuery,
  useGetAISVesselsQuery,
  useGetVesselContactToUpdateQuery,
  useGetVesselQuery,
  useGetVesselReportingsByVesselIdentityQuery,
  useGetVesselsAtDateTimeQuery,
  useUpdateVesselContactMethodMutation
} = vesselApi
