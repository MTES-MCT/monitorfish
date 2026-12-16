import { Bold } from '@components/style'
import { Button, Dialog } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

import { MISSION_WITH_LOCKED_ACTION_MESSAGE } from '../constants'

type MissionDeletionBlockedDialogProps = Readonly<{
  onClose: () => void
}>
export function MissionDeletionBlockedDialog({ onClose }: MissionDeletionBlockedDialogProps) {
  return (
    <Dialog data-cy="mission-deletion-blocked-dialog" isAbsolute>
      <Dialog.Title onClose={onClose}>Suppression impossible</Dialog.Title>
      <Dialog.Body>
        <p>{MISSION_WITH_LOCKED_ACTION_MESSAGE}</p>
        <p>
          <RedText>
            Si vous souhaitez tout de même la supprimer, veuillez contacter l’unité pour qu’elle rouvre d’abord le
            contrôle.
          </RedText>
        </p>
      </Dialog.Body>

      <Dialog.Action>
        <Button onClick={onClose}>Fermer</Button>
      </Dialog.Action>
    </Dialog>
  )
}

const RedText = styled(Bold)`
  color: ${p => p.theme.color.maximumRed} !important;
`
