import { getGearControlMeshMeasurements } from '@features/Mission/components/MissionForm/utils'
import { GearControlType } from 'domain/types/GearControlType'
import styled from 'styled-components'

import type { MissionAction } from '../../../../../Mission/missionAction.types'

type GearOnboardProps = {
  gearOnboard: MissionAction.GearControl
}

function MeshLine({
  label,
  measurements
}: {
  label?: string
  measurements: {
    controlledMesh: number | undefined
    declaredMesh: number | undefined
  }
}) {
  const { controlledMesh, declaredMesh } = measurements

  return (
    <div>
      Maillage {label ? `${label} ` : ''}
      {declaredMesh ? `déclaré ${declaredMesh} mm, ` : ''}
      {controlledMesh ? `mesuré ${controlledMesh} mm` : 'non mesuré'}
    </div>
  )
}

export function GearOnboard({ gearOnboard }: GearOnboardProps) {
  return (
    <Wrapper>
      <Title>
        {gearOnboard.gearName} ({gearOnboard.gearCode}) – {!!gearOnboard.gearWasControlled || 'non '}contrôlé
      </Title>
      {gearOnboard.control.type === GearControlType.OTT ? (
        <>
          <MeshLine
            label="bâbord"
            measurements={{
              controlledMesh: gearOnboard.control.port.controlledMeshMillimeters,
              declaredMesh: gearOnboard.control.port.declaredMeshMillimeters
            }}
          />
          <MeshLine
            label="tribord"
            measurements={{
              controlledMesh: gearOnboard.control.starboard.controlledMeshMillimeters,
              declaredMesh: gearOnboard.control.starboard.declaredMeshMillimeters
            }}
          />
        </>
      ) : (
        <MeshLine measurements={getGearControlMeshMeasurements(gearOnboard)} />
      )}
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
