import { getGearControlMeshMeasurements } from '@features/Mission/components/MissionForm/utils'
import styled from 'styled-components'

import type { MissionAction } from '../../../../../Mission/missionAction.types'

type GearOnboardProps = {
  gearOnboard: MissionAction.GearControl
}
export function GearOnboard({ gearOnboard }: GearOnboardProps) {
  const { controlledMesh, declaredMesh } = getGearControlMeshMeasurements(gearOnboard)

  return (
    <Wrapper>
      <Title>
        {gearOnboard.gearName} ({gearOnboard.gearCode}) – {!!gearOnboard.gearWasControlled || 'non '}contrôlé
      </Title>
      Maillage {declaredMesh ? `déclaré ${declaredMesh} mm, ` : ''}
      {controlledMesh ? `mesuré ${controlledMesh} mm` : 'non mesuré'}
      <br />
      {gearOnboard.comments}
    </Wrapper>
  )
}

const Title = styled.div`
  font-weight: bold;
  white-space: normal;
  width: 100%;
`

const Wrapper = styled.div`
  margin-top: 16px;
  white-space: initial;
  padding-right: 24px;
  box-sizing: border-box;
`
