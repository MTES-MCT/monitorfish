import { useFormikContext } from 'formik'

import type { MissionActionFormValues } from '../types'

/** Whether the control unit has closed the edited control, which makes its form read-only. */
export function useIsActionLocked(): boolean {
  const { values } = useFormikContext<MissionActionFormValues>()

  return !!values.isLocked
}
