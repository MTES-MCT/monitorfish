import { useMainAppSelector } from '@hooks/useMainAppSelector'
import { getCoordinates, WSG84_PROJECTION } from '@mtes-mct/monitor-ui'
import { useFormikContext } from 'formik'

import { FormikCoordinatesPicker } from './FormikCoordinatesPicker'
import { LockedFieldText } from './LockedFieldText'
import { useIsActionLocked } from '../../hooks/useIsActionLocked'

import type { MissionActionFormValues } from '../../types'

export function ActionLocationField() {
  const isLocked = useIsActionLocked()

  return isLocked ? <LockedLocation /> : <FormikCoordinatesPicker />
}

function LockedLocation() {
  const coordinatesFormat = useMainAppSelector(state => state.map.coordinatesFormat)
  const {
    values: { latitude, longitude }
  } = useFormikContext<MissionActionFormValues>()

  const hasLocation = longitude !== undefined && latitude !== undefined
  const location = hasLocation
    ? getCoordinates([longitude, latitude], WSG84_PROJECTION, coordinatesFormat).join(' – ')
    : '-'

  return <LockedFieldText label="Lieu du contrôle" value={location} />
}
