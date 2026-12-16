import { FormikINNRadio } from '@features/Mission/components/MissionForm/ActionForm/shared/FormikINNRadio'
import { StampEISRModeEffect } from '@features/Mission/components/MissionForm/ActionForm/shared/StampEISRModeEffect'
import { UpdateMissionActionCompletionEffect } from '@features/Mission/components/MissionForm/ActionForm/shared/UpdateMissionActionCompletionEffect'
import { useIsEISREnabled } from '@features/Mission/components/MissionForm/hooks/useIsEISREnabled'
import { useIsMissionEnded } from '@features/Mission/components/MissionForm/hooks/useIsMissionEnded'
import { FormikEffect, Icon } from '@mtes-mct/monitor-ui'
import { Formik } from 'formik'
import { noop } from 'lodash-es'

import { getLandControlFormCompletionSchema, LandControlFormLiveSchema } from './schemas'
import { ActionDateField } from './shared/ActionDateField'
import { ActionFormHeader } from './shared/ActionFormHeader'
import { ControlQualityField } from './shared/ControlQualityField'
import { FormikAuthor } from './shared/FormikAuthor'
import { FormikMultiInfractionPicker } from './shared/FormikMultiInfractionPicker'
import { FormikOtherControlsCheckboxes } from './shared/FormikOtherControlsCheckboxes'
import { FormikPortSelect } from './shared/FormikPortSelect'
import { FormikRevalidationEffect } from './shared/FormikRevalidationEffect'
import { GearsField } from './shared/GearsField'
import { LicencesAndLogbookField } from './shared/LicencesAndLogbookField'
import { LockedFormikGuard } from './shared/LockedFormikGuard'
import { OtherCommentsField } from './shared/OtherCommentsField'
import { SeizureField } from './shared/SeizureField'
import { SpeciesField } from './shared/SpeciesField'
import { VesselField } from './shared/VesselField'
import { VesselFleetSegmentsField } from './shared/VesselFleetSegmentsField'
import { getVesselName, validateBeforeOnChange } from './utils'
import { FormBody } from '../shared/FormBody'

import type { MissionActionFormValues } from '../types'
import type { Promisable } from 'type-fest'

type LandControlFormProps = Readonly<{
  initialValues: MissionActionFormValues
  onChange: (nextValues: MissionActionFormValues) => Promisable<void>
}>
export function LandControlForm({ initialValues, onChange }: LandControlFormProps) {
  const isMissionEnded = useIsMissionEnded()
  const isEISREnabled = useIsEISREnabled(initialValues.actionDatetimeUtc, initialValues.isEISR)
  const validationSchema = isMissionEnded
    ? getLandControlFormCompletionSchema(isEISREnabled)
    : LandControlFormLiveSchema

  return (
    <Formik initialValues={initialValues} onSubmit={noop} validationSchema={validationSchema}>
      {({ validateForm, values }) => (
        <LockedFormikGuard>
          <FormikEffect onChange={validateBeforeOnChange(initialValues, validateForm, onChange)} />
          <FormikRevalidationEffect />
          <StampEISRModeEffect />
          <UpdateMissionActionCompletionEffect />

          <ActionFormHeader>
            <Icon.Anchor />
            Contrôle à la débarque {values.vesselName && `– ${getVesselName(values.vesselName)}`}
          </ActionFormHeader>

          <FormBody>
            <VesselField />

            <ActionDateField />

            <FormikPortSelect />

            <LicencesAndLogbookField />

            <GearsField />

            <SpeciesField />

            <SeizureField legend="Appréhensions" vesselSeizureLabel="Appréhension du navire" />

            <FormikMultiInfractionPicker addButtonLabel="Ajouter une infraction" label="Infractions" />

            <OtherCommentsField />

            <hr />

            <VesselFleetSegmentsField label="Segment de flotte" />

            <FormikINNRadio />

            <ControlQualityField withLastHaul />

            <FormikOtherControlsCheckboxes />

            <FormikAuthor />
          </FormBody>
        </LockedFormikGuard>
      )}
    </Formik>
  )
}
