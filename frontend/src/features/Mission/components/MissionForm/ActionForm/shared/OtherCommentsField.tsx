import { FormikTextarea } from '@mtes-mct/monitor-ui'

import { useIsActionLocked } from '../../hooks/useIsActionLocked'
import { FieldsetGroup } from '../../shared/FieldsetGroup'

export function OtherCommentsField() {
  const isLocked = useIsActionLocked()

  return (
    <FieldsetGroup isLight legend="Autres observations">
      <FormikTextarea isLabelHidden label="Autres observations" name="otherComments" readOnly={isLocked} rows={2} />
    </FieldsetGroup>
  )
}
