import { getLocalizedDayjs, Icon, THEME } from '@mtes-mct/monitor-ui'
import { useState } from 'react'
import styled from 'styled-components'

import { LockedActionHelpDialog } from './LockedActionHelpDialog'
import { LockedIcon } from '../../shared/LockedIcon'

type LockedActionTextProps = Readonly<{
  lastLockDatetimeUtc: string | undefined
}>
export function LockedActionText({ lastLockDatetimeUtc }: LockedActionTextProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  const lockDate = lastLockDatetimeUtc ? ` le ${getLocalizedDayjs(lastLockDatetimeUtc).format('DD/MM/YYYY')}` : ''

  return (
    <Wrapper data-cy="action-locked-text">
      <Icons>
        <Icon.Confirm color={THEME.color.mediumSeaGreen} size={20} />
        <StyledLockedIcon />
      </Icons>
      <span>L’unité a clôturé le contrôle{lockDate}, il n’est plus éditable</span>
      <LinkButton onClick={() => setIsDialogOpen(true)} type="button">
        En savoir plus
      </LinkButton>
      {isDialogOpen && <LockedActionHelpDialog onClose={() => setIsDialogOpen(false)} />}
    </Wrapper>
  )
}

const Wrapper = styled.div`
  align-items: center;
  color: ${p => p.theme.color.mediumSeaGreen};
  display: flex;
  font-weight: 500;
  gap: 8px;
  margin-top: 6px;
`

const Icons = styled.div`
  align-items: center;
  display: flex;
`

const StyledLockedIcon = styled(LockedIcon)`
  margin-left: -8px;
`

const LinkButton = styled.button`
  background: none;
  color: ${p => p.theme.color.slateGray};
  padding: 0;
  text-decoration: underline;
`
