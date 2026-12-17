import {
  isPortInInnArea,
  isThirdCountryOrFlaglessVessel
} from '@features/Mission/components/MissionForm/ActionForm/shared/utils'
import { useIsActionLocked } from '@features/Mission/components/MissionForm/hooks/useIsActionLocked'
import { MissionAction } from '@features/Mission/missionAction.types'
import { useGetIsInInnAreaQuery } from '@features/Mission/missionActionApi'
import { FormikMultiRadio } from '@mtes-mct/monitor-ui'
import { skipToken } from '@reduxjs/toolkit/query'
import { useFormikContext } from 'formik'
import { useEffect } from 'react'
import styled from 'styled-components'

import { FieldsetGroup } from '../../shared/FieldsetGroup'

import type { MissionActionFormValues } from '../../types'

export function FormikINNRadio() {
  const isLocked = useIsActionLocked()
  const { setFieldValue, values } = useFormikContext<MissionActionFormValues>()

  const isEligibleVessel = isThirdCountryOrFlaglessVessel(values.flagState)
  const isLandControl = values.actionType === MissionAction.MissionActionType.LAND_CONTROL

  const { data, isError } = useGetIsInInnAreaQuery(
    !isLandControl && isEligibleVessel && values.latitude && values.longitude
      ? {
          latitude: values.latitude,
          longitude: values.longitude
        }
      : skipToken
  )

  // `undefined` until a sea or air control area query resolves, hence the explicit `=== false` below
  const isInInnArea = isLandControl ? isPortInInnArea(values.portLocode) : data?.isInInnArea

  useEffect(() => {
    // A failed query never resolves, and an unanswered `isINNControl` blocks the completion for good
    if (!isEligibleVessel || isInInnArea === false || isError) {
      setFieldValue('isINNControl', false)
    }
  }, [isEligibleVessel, isInInnArea, isError, setFieldValue])

  if (!isEligibleVessel || !isInInnArea) {
    return null
  }

  return (
    <StyledFieldsetGroup isLight isRequired legend="Contrôle INN">
      <FormikMultiRadio
        isErrorMessageHidden
        isInline
        isLabelHidden
        isRequired
        label="Contrôle INN"
        name="isINNControl"
        options={[
          { label: 'Oui', value: true },
          { label: 'Non', value: false }
        ]}
        readOnly={isLocked}
      />
      <Helper>
        Un contrôle est considéré comme “INN” s’il est fait sur un navire tiers ou sans pavillon, dans les eaux
        d’outre-mer ou hors ZEE FR.
      </Helper>
    </StyledFieldsetGroup>
  )
}

const Helper = styled.p`
  color: ${p => p.theme.color.slateGray};
  font-style: italic;
  margin-top: 12px;
`

const StyledFieldsetGroup = styled(FieldsetGroup)``
