import { HIDDEN_ERROR } from '@features/Mission/components/MissionForm/constants'
import { useIsActionLocked } from '@features/Mission/components/MissionForm/hooks/useIsActionLocked'
import { FieldError, FormikTextInput } from '@mtes-mct/monitor-ui'
import { useFormikContext } from 'formik'
import styled from 'styled-components'

import type { MissionActionFormValues } from '../../types'

export function FormikAuthor() {
  const isLocked = useIsActionLocked()
  const { errors } = useFormikContext<MissionActionFormValues>()

  const error = errors.userTrigram ?? errors.completedBy

  return (
    <Wrapper>
      <div>
        <FormikTextInput
          isErrorMessageHidden
          isLight
          isRequired
          label="Saisi par"
          name="userTrigram"
          readOnly={isLocked}
        />
        <FormikTextInput
          isErrorMessageHidden
          isLight
          isRequired
          label="Complété par"
          name="completedBy"
          readOnly={isLocked}
        />
      </div>
      {error && error !== HIDDEN_ERROR && <FieldError>{error}</FieldError>}
    </Wrapper>
  )
}

const Wrapper = styled.div`
  > div {
    display: flex;

    > .Field-TextInput {
      width: 120px;

      &:not(:first-child) {
        margin-left: 24px;
      }
    }
  }
`
