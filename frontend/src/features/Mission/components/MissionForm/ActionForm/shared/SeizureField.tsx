import { FormikCheckbox } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { FormikSpeciesQuantitySeized } from './FormikSpeciesQuantitySeized'
import { useIsActionLocked } from '../../hooks/useIsActionLocked'
import { FieldsetGroup } from '../../shared/FieldsetGroup'

type SeizureFieldProps = Readonly<{
  legend: string
  vesselSeizureLabel: string
}>
export function SeizureField({ legend, vesselSeizureLabel }: SeizureFieldProps) {
  const isLocked = useIsActionLocked()

  return (
    <Wrapper isLight legend={legend}>
      <FormikCheckbox label="Appréhension d’engin(s)" name="hasSomeGearsSeized" readOnly={isLocked} />
      <FormikCheckbox label="Appréhension d’espèce(s)" name="hasSomeSpeciesSeized" readOnly={isLocked} />
      <FormikSpeciesQuantitySeized />
      <FormikCheckbox label={vesselSeizureLabel} name="seizureAndDiversion" readOnly={isLocked} />
    </Wrapper>
  )
}

const Wrapper = styled(FieldsetGroup)`
  > div {
    > .Field-Checkbox:not(:first-child) {
      margin-top: 16px;
    }
  }
`
