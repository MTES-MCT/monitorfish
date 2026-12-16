import { Label } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

type LockedFieldTextProps = Readonly<{
  label: string
  value: string
}>
export function LockedFieldText({ label, value }: LockedFieldTextProps) {
  return (
    <div>
      <Label $isRequired>{label}</Label>
      <Value>{value}</Value>
    </div>
  )
}

const Value = styled.p`
  color: ${p => p.theme.color.gunMetal};
  font-weight: 500;
`
