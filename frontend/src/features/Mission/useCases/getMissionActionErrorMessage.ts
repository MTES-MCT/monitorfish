import { BackendApi } from '@api/BackendApi.types'

import type { CustomResponseError } from '@api/types'

const LOCKED_ACTION_ERROR_MESSAGE = 'L’unité a clôturé ce contrôle, il n’est plus modifiable.'

/** The control unit may lock a control while its form is already open: the API then refuses to alter it. */
export function getMissionActionErrorMessage(error: unknown, defaultMessage: string): string {
  const code = (error as Partial<CustomResponseError> | undefined)?.responseData?.code

  return code === BackendApi.ErrorCode.MISSION_ACTION_LOCKED ? LOCKED_ACTION_ERROR_MESSAGE : defaultMessage
}
