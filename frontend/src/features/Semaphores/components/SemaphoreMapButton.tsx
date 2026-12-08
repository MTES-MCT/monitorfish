import { MapToolButton } from '@features/Map/components/MapButtons/shared/MapToolButton'
import { MapBox } from '@features/Map/constants'
import { useDisplayMapBox } from '@hooks/useDisplayMapBox'
import { useMainAppDispatch } from '@hooks/useMainAppDispatch'
import { useMainAppSelector } from '@hooks/useMainAppSelector'
import { Icon } from '@mtes-mct/monitor-ui'
import { displayedComponentActions } from 'domain/shared_slices/DisplayedComponent'
import { setRightMapBoxDisplayed } from 'domain/use_cases/setRightMapBoxDisplayed'

import { SearchSemaphores } from './SearchSemaphore'

export function SemaphoreMapButton() {
  const dispatch = useMainAppDispatch()
  const rightMapBoxOpened = useMainAppSelector(state => state.global.rightMapBoxOpened)
  const { isOpened, isRendered } = useDisplayMapBox(rightMapBoxOpened === MapBox.SEMAPHORES)

  const isSemaphoreResearchHistoryDisplayed = useMainAppSelector(
    state => state.displayedComponent.isSemaphoreResearchHistoryDisplayed
  )

  const toggle = () => {
    dispatch(setRightMapBoxDisplayed(rightMapBoxOpened === MapBox.SEMAPHORES ? undefined : MapBox.SEMAPHORES))

    dispatch(
      displayedComponentActions.setDisplayedComponents({
        isSemaphoreResearchHistoryDisplayed: !isSemaphoreResearchHistoryDisplayed
      })
    )
  }

  return (
    <>
      <MapToolButton Icon={Icon.Semaphore} isActive={isOpened} onClick={toggle} title="Chercher un sémaphore" />
      {isRendered && <SearchSemaphores isOpened={isOpened} />}
    </>
  )
}
