import { getLocalizedDayjs } from '@mtes-mct/monitor-ui'
import { useFormikContext } from 'formik'

import { DatePickerField } from './DatePickerField'
import { LockedFieldText } from './LockedFieldText'
import { useIsActionLocked } from '../../hooks/useIsActionLocked'

import type { MissionActionFormValues } from '../../types'

export function ActionDateField() {
  const isLocked = useIsActionLocked()

  return isLocked ? <LockedDate /> : <DatePickerField />
}

function LockedDate() {
  const { values } = useFormikContext<MissionActionFormValues>()

  return (
    <LockedFieldText
      label="Date et heure du contrôle"
      value={getLocalizedDayjs(values.actionDatetimeUtc).format('DD/MM/YYYY\u00A0\u00A0\u00A0HH:mm')}
    />
  )
}
