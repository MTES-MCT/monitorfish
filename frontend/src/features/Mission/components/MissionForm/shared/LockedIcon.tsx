import { Icon, THEME } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

type LockedIconProps = Readonly<{
  className?: string
}>
export function LockedIcon({ className }: LockedIconProps) {
  return (
    <Circle className={className}>
      <Icon.Lock color={THEME.color.white} size={12} />
    </Circle>
  )
}

const Circle = styled.span`
  align-items: center;
  background-color: ${p => p.theme.color.mediumSeaGreen};
  border-radius: 50%;
  display: inline-flex;
  flex-shrink: 0;
  height: 18px;
  justify-content: center;
  width: 18px;
`
