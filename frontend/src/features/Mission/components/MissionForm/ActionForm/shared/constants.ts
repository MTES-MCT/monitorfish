import { DISCARD_REASON_LABEL } from '@features/Mission/constants'
import { MissionAction } from '@features/Mission/missionAction.types'
import { getOptionsFromLabelledEnum, type Option } from '@mtes-mct/monitor-ui'

export const FLIGHT_GOALS_AS_OPTIONS = getOptionsFromLabelledEnum(MissionAction.FLIGHT_GOAL_LABEL)
export const INFRACTION_TYPES_AS_OPTIONS = getOptionsFromLabelledEnum(MissionAction.INFRACTION_TYPE_LABEL)

export const CONTROL_CHECK_AS_OPTIONS = [
  { label: 'Oui', value: MissionAction.ControlCheck.YES },
  { label: 'Non', value: MissionAction.ControlCheck.NO },
  { label: 'N/A', value: MissionAction.ControlCheck.NOT_APPLICABLE }
] as const

export const YES_NO_CONTROL_CHECK_AS_OPTIONS = CONTROL_CHECK_AS_OPTIONS.filter(
  option => option.value !== MissionAction.ControlCheck.NOT_APPLICABLE
)

export const WEIGHT_CONTROL_METHOD_AS_OPTIONS = getOptionsFromLabelledEnum(MissionAction.WEIGHT_CONTROL_METHOD_LABEL)

export const WEIGHING_DEROGATION_TYPE_AS_OPTIONS: Array<Option<MissionAction.WeighingDerogationType>> = [
  { label: 'Dérogation à la pesée à bord', value: MissionAction.WeighingDerogationType.ONBOARD_WEIGHING },
  {
    label: 'Dérogation à la pesée après transport pour ce débarquement',
    value: MissionAction.WeighingDerogationType.WEIGHING_AFTER_TRANSPORT
  }
]

export const GOODS_DESTINATION_AS_OPTIONS = getOptionsFromLabelledEnum(MissionAction.GOODS_DESTINATION_LABEL)

export const DISCARD_REASON_AS_OPTIONS: Array<Option<string>> = Object.entries(DISCARD_REASON_LABEL).map(
  ([code, label]) => ({
    label: `${code} - ${label}`,
    value: code
  })
)
