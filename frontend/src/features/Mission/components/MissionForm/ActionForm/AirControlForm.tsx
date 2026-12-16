import { FormikINNRadio } from '@features/Mission/components/MissionForm/ActionForm/shared/FormikINNRadio'
import { UpdateMissionActionCompletionEffect } from '@features/Mission/components/MissionForm/ActionForm/shared/UpdateMissionActionCompletionEffect'
import { useIsMissionEnded } from '@features/Mission/components/MissionForm/hooks/useIsMissionEnded'
import { FormikEffect, Icon } from '@mtes-mct/monitor-ui'
import { Formik } from 'formik'
import { noop } from 'lodash-es'

import { AirControlFormCompletionSchema, AirControlFormLiveSchema } from './schemas'
import { ActionDateField } from './shared/ActionDateField'
import { ActionFormHeader } from './shared/ActionFormHeader'
import { ActionLocationField } from './shared/ActionLocationField'
import { FormikAuthor } from './shared/FormikAuthor'
import { FormikMultiInfractionPicker } from './shared/FormikMultiInfractionPicker'
import { FormikOtherControlsCheckboxes } from './shared/FormikOtherControlsCheckboxes'
import { FormikRevalidationEffect } from './shared/FormikRevalidationEffect'
import { LockedFormikGuard } from './shared/LockedFormikGuard'
import { OtherCommentsField } from './shared/OtherCommentsField'
import { VesselField } from './shared/VesselField'
import { getVesselName, validateBeforeOnChange } from './utils'
import { FormBody } from '../shared/FormBody'

import type { MissionActionFormValues } from '../types'
import type { Promisable } from 'type-fest'

type AirControlFormProps = Readonly<{
  initialValues: MissionActionFormValues
  onChange: (nextValues: MissionActionFormValues) => Promisable<void>
}>
export function AirControlForm({ initialValues, onChange }: AirControlFormProps) {
  const isMissionEnded = useIsMissionEnded()
  const validationSchema = isMissionEnded ? AirControlFormCompletionSchema : AirControlFormLiveSchema

  return (
    <Formik initialValues={initialValues} onSubmit={noop} validationSchema={validationSchema}>
      {({ validateForm, values }) => (
        <LockedFormikGuard>
          <FormikEffect onChange={validateBeforeOnChange(initialValues, validateForm, onChange)} />
          <FormikRevalidationEffect />
          <UpdateMissionActionCompletionEffect />

          <ActionFormHeader>
            <Icon.Plane />
            Contrôle aérien {values.vesselName && `– ${getVesselName(values.vesselName)}`}
          </ActionFormHeader>

          <FormBody>
            <VesselField />

            <ActionDateField />

            <ActionLocationField />

            <FormikMultiInfractionPicker addButtonLabel="Ajouter une infraction" label="Infractions" />

            <OtherCommentsField />

            <FormikOtherControlsCheckboxes />

            <FormikINNRadio />

            <FormikAuthor />
          </FormBody>
        </LockedFormikGuard>
      )}
    </Formik>
  )
}
