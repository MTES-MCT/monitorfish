import { useIsActionLocked } from '@features/Mission/components/MissionForm/hooks/useIsActionLocked'
import { MissionAction } from '@features/Mission/missionAction.types'
import { FormikMultiRadio } from '@mtes-mct/monitor-ui'
import { useFormikContext } from 'formik'
import { useEffect } from 'react'
import styled from 'styled-components'

import {
  GOODS_DESTINATION_AS_OPTIONS,
  WEIGHING_DEROGATION_TYPE_AS_OPTIONS,
  YES_NO_CONTROL_CHECK_AS_OPTIONS
} from './constants'
import { ControlCheckTable } from './ControlCheckTable'

import type { MissionActionFormValues } from '../../types'

export function WeighingDerogationField() {
  const isLocked = useIsActionLocked()
  const { setFieldValue, values } = useFormikContext<MissionActionFormValues>()

  const hasWeighingDerogation = values.weighingDerogation === MissionAction.ControlCheck.YES
  const derogationType = hasWeighingDerogation ? values.weighingDerogationType : undefined

  useEffect(() => {
    if (!hasWeighingDerogation && values.weighingDerogationType !== undefined) {
      setFieldValue('weighingDerogationType', undefined)
    }
    if (
      derogationType !== MissionAction.WeighingDerogationType.ONBOARD_WEIGHING &&
      values.weighingCertificateAndSystemsValid !== undefined
    ) {
      setFieldValue('weighingCertificateAndSystemsValid', undefined)
    }
    if (derogationType !== MissionAction.WeighingDerogationType.WEIGHING_AFTER_TRANSPORT) {
      if (values.weighingDerogationValid !== undefined) {
        setFieldValue('weighingDerogationValid', undefined)
      }
      if (values.goodsDestination !== undefined) {
        setFieldValue('goodsDestination', undefined)
      }
    }
  }, [
    derogationType,
    hasWeighingDerogation,
    setFieldValue,
    values.goodsDestination,
    values.weighingCertificateAndSystemsValid,
    values.weighingDerogationType,
    values.weighingDerogationValid
  ])

  return (
    <>
      <ControlCheckTable
        isHeaderHidden
        rows={[{ isRequired: true, label: 'Navire dérogatoire à la pesée', name: 'weighingDerogation' }]}
      />
      {hasWeighingDerogation && (
        <SubFields>
          <FormikMultiRadio
            isErrorMessageHidden
            isRequired
            label="Type de dérogation"
            name="weighingDerogationType"
            options={WEIGHING_DEROGATION_TYPE_AS_OPTIONS}
            readOnly={isLocked}
            renderMenuItem={renderDerogationTypeLabel}
          />
          {derogationType === MissionAction.WeighingDerogationType.ONBOARD_WEIGHING && (
            <BranchFields>
              <FormikMultiRadio
                isErrorMessageHidden
                isInline
                isRequired
                label="Certificat de pesée présent et systèmes de pesée à bord valides"
                name="weighingCertificateAndSystemsValid"
                options={YES_NO_CONTROL_CHECK_AS_OPTIONS}
                readOnly={isLocked}
              />
            </BranchFields>
          )}
          {derogationType === MissionAction.WeighingDerogationType.WEIGHING_AFTER_TRANSPORT && (
            <BranchFields>
              <FormikMultiRadio
                isErrorMessageHidden
                isInline
                isRequired
                label="Dérogation valide"
                name="weighingDerogationValid"
                options={YES_NO_CONTROL_CHECK_AS_OPTIONS}
                readOnly={isLocked}
              />
              <FormikMultiRadio
                isErrorMessageHidden
                isInline
                isRequired
                label="Destination de la marchandise"
                name="goodsDestination"
                options={GOODS_DESTINATION_AS_OPTIONS}
                readOnly={isLocked}
              />
            </BranchFields>
          )}
        </SubFields>
      )}
    </>
  )
}

const UNDERLINED_LABEL_PART = 'pour ce débarquement'

function renderDerogationTypeLabel(label: string) {
  if (!label.endsWith(UNDERLINED_LABEL_PART)) {
    return label
  }

  return (
    <>
      {label.slice(0, -UNDERLINED_LABEL_PART.length)}
      <u>{UNDERLINED_LABEL_PART}</u>
    </>
  )
}

const SubFields = styled.div`
  border-top: 1px solid ${p => p.theme.color.lightGray};
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 8px;
  padding: 12px 0 0 8px;

  .Element-Legend {
    margin-bottom: 8px;
  }

  .Field-Radio {
    margin-bottom: 4px;
  }
`

const BranchFields = styled.div`
  border-top: 1px solid ${p => p.theme.color.lightGray};
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding-top: 12px;
  margin-top: 4px;
`
