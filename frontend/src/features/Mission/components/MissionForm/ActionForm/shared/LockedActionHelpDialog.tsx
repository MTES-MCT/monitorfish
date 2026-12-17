import { Dialog } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

type LockedActionHelpDialogProps = Readonly<{
  onClose: () => void
}>
export function LockedActionHelpDialog({ onClose }: LockedActionHelpDialogProps) {
  return (
    <StyledDialog data-cy="locked-action-help-dialog">
      <Dialog.Title onClose={onClose}>Modification d’un contrôle clôturé</Dialog.Title>
      <StyledBody>
        <p>L’unité de contrôle a clôturé le rapport, il n’est donc plus éditable.</p>
        <p>
          Si vous devez apporter des modifications au contenu du contrôle, veuillez contacter directement l’unité par
          téléphone ou mail. Celle-ci pourra procéder à la réouverture du contrôle pour modification.
        </p>
      </StyledBody>
    </StyledDialog>
  )
}

const StyledDialog = styled(Dialog)`
  > div:nth-child(2) {
    width: 596px;
  }
`

const StyledBody = styled(Dialog.Body)`
  padding-bottom: 32px;
  text-align: left;

  > p {
    color: ${p => p.theme.color.charcoal};
    font-size: 16px;
  }

  > p:not(:first-child) {
    margin-top: 16px;
  }
`
