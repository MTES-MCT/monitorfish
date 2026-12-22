import { GearControlType } from 'domain/types/GearControlType'
import styled from 'styled-components'

import type { MissionAction } from '../../../../../Mission/missionAction.types'

type GearOnboardProps = {
  gearOnboard: MissionAction.GearControl
}

type GearControl = MissionAction.GearControl['control']
type TrawlControlFields = Extract<GearControl, { type: GearControlType.OTT }>['port']

const WIRE_TYPE_LABELS: Partial<Record<string, string>> = {
  MANY: 'Multiple',
  SINGLE: 'Simple'
}

const CONTROL_CHECK_LABELS: Partial<Record<string, string>> = {
  NO: 'Non',
  NOT_APPLICABLE: 'N/A',
  YES: 'Oui'
}

function FieldLine({ label, unit, value }: { label: string; unit?: string; value: number | string | undefined }) {
  if (value === undefined || value === null || value === '') {
    return null
  }

  return (
    <div>
      {label} : {value}
      {unit ? ` ${unit}` : ''}
    </div>
  )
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
  const declaredPart = declaredMesh !== undefined && declaredMesh !== null ? `déclaré ${declaredMesh} mm, ` : ''
  const controlledPart =
    controlledMesh !== undefined && controlledMesh !== null ? `mesuré ${controlledMesh} mm` : 'non mesuré'

  return (
    <div>
      Maillage {label ? `${label} ` : ''}
      {declaredPart}
      {controlledPart}
    </div>
  )
}

function TrawlControlFields({ control, side }: { control: TrawlControlFields; side?: string }) {
  const sideSuffix = side ? ` ${side}` : ''
  const wireTypeLabel = control.declaredWireType
    ? (WIRE_TYPE_LABELS[control.declaredWireType] ?? control.declaredWireType)
    : undefined

  return (
    <>
      <FieldLine
        label={`Maillage déclaré PMC${sideSuffix}`}
        unit="mm"
        value={control.declaredMeshSquareMeshPanelMillimeters}
      />
      <FieldLine
        label={`Maillage mesuré PMC${sideSuffix}`}
        unit="mm"
        value={control.controlledMeshSquareMeshPanelMillimeters}
      />
      <FieldLine
        label={`Épaisseur moyenne de fil${sideSuffix}`}
        unit="mm"
        value={control.declaredAverageWireThicknessMillimeters}
      />
      <FieldLine label={`Type de fil${sideSuffix}`} value={wireTypeLabel} />
    </>
  )
}

function renderControlFields(control: GearControl) {
  switch (control.type) {
    case GearControlType.TRAWL:
      return (
        <>
          <MeshLine
            measurements={{
              controlledMesh: control.controlledMeshMillimeters,
              declaredMesh: control.declaredMeshMillimeters
            }}
          />
          <TrawlControlFields control={control} />
        </>
      )

    case GearControlType.OTT:
      return (
        <>
          <MeshLine
            label="bâbord"
            measurements={{
              controlledMesh: control.port.controlledMeshMillimeters,
              declaredMesh: control.port.declaredMeshMillimeters
            }}
          />
          <TrawlControlFields control={control.port} side="bâbord" />
          <MeshLine
            label="tribord"
            measurements={{
              controlledMesh: control.starboard.controlledMeshMillimeters,
              declaredMesh: control.starboard.declaredMeshMillimeters
            }}
          />
          <TrawlControlFields control={control.starboard} side="tribord" />
        </>
      )

    case GearControlType.NET:
      return (
        <>
          <MeshLine
            measurements={{
              controlledMesh: control.controlledMeshMillimeters,
              declaredMesh: control.declaredMeshMillimeters
            }}
          />
          <FieldLine label="Longueur déclarée" unit="m" value={control.declaredLengthMeters} />
          <FieldLine label="Longueur mesurée" unit="m" value={control.controlledLengthMeters} />
          <FieldLine label="Hauteur de chute déclarée" unit="m" value={control.declaredDropHeightMeters} />
          <FieldLine label="Hauteur de chute mesurée" unit="m" value={control.controlledDropHeightMeters} />
        </>
      )

    case GearControlType.LINE:
      return (
        <>
          <FieldLine label="Longueur déclarée" unit="m" value={control.declaredLengthMeters} />
          <FieldLine label="Longueur mesurée" unit="m" value={control.controlledLengthMeters} />
          <FieldLine label="Nombre d'hameçons" value={control.declaredHooksCount} />
        </>
      )

    case GearControlType.TRAP:
      return (
        <>
          <FieldLine label="Nombre de casiers déclarés" value={control.declaredTrapsCount} />
          <FieldLine label="Nombre de casiers contrôlés" value={control.controlledTrapsCount} />
        </>
      )

    case GearControlType.DREDGE:
      return (
        <>
          <FieldLine label="Diamètre des anneaux déclaré" unit="mm" value={control.declaredRingsDiameterMillimeters} />
          <FieldLine label="Diamètre des anneaux mesuré" unit="mm" value={control.controlledRingsDiameterMillimeters} />
          <FieldLine label="Écartement des dents déclaré" unit="cm" value={control.declaredTeethSpacingCentimeters} />
          <FieldLine label="Écartement des dents mesuré" unit="cm" value={control.controlledTeethSpacingCentimeters} />
          <FieldLine label="Nombre de bâtons" value={control.declaredBarsCount} />
          <FieldLine label="Nombre de dragues" value={control.declaredDredgesCount} />
        </>
      )

    default:
      return null
  }
}

export function GearOnboard({ gearOnboard }: GearOnboardProps) {
  return (
    <Wrapper>
      <Title>
        {gearOnboard.gearName} ({gearOnboard.gearCode}) – {!!gearOnboard.gearWasControlled || 'non '}contrôlé
      </Title>
      <FieldLine label="Engin à l'eau" value={gearOnboard.gearInWater ? 'Oui' : 'Non'} />
      <FieldLine
        label="Marquage de l'engin conforme"
        value={
          gearOnboard.gearMarkingIsCompliant
            ? (CONTROL_CHECK_LABELS[gearOnboard.gearMarkingIsCompliant] ?? gearOnboard.gearMarkingIsCompliant)
            : undefined
        }
      />
      {renderControlFields(gearOnboard.control)}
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
