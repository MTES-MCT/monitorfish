import { LockedActionText } from '@features/Mission/components/MissionForm/ActionForm/shared/LockedActionText'
import { MissingFieldsText } from '@features/Mission/components/MissionForm/ActionForm/shared/MissingFieldsText'
import { FormHead } from '@features/Mission/components/MissionForm/shared/FormHead'
import { useFormikContext } from 'formik'
import styled from 'styled-components'

import type { MissionActionFormValues } from '@features/Mission/components/MissionForm/types'

export function ActionFormHeader({ children }) {
  const { values } = useFormikContext<MissionActionFormValues>()

  return (
    <Wrapper>
      <FormHead isAction>
        <h2>{children}</h2>
      </FormHead>
      {values.isLocked ? <LockedActionText lastLockDatetimeUtc={values.lastLockDatetimeUtc} /> : <MissingFieldsText />}
    </Wrapper>
  )
}

const Wrapper = styled.div`
  margin: 24px 40px 26px 40px;
`
