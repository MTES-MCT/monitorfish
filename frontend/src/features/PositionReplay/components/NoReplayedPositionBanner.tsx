import { selectIsSelectedVesselWithoutReplayedPosition } from '@features/PositionReplay/replayedPositionsQueries'
import { selectPositionsDateTime } from '@features/PositionReplay/selectors'
import { useMainAppSelector } from '@hooks/useMainAppSelector'
import { Banner, customDayjs, Level } from '@mtes-mct/monitor-ui'
import styled from 'styled-components'

export function NoReplayedPositionBanner() {
  const positionsDateTime = useMainAppSelector(selectPositionsDateTime)
  const isDisplayed = useMainAppSelector(selectIsSelectedVesselWithoutReplayedPosition)

  if (!positionsDateTime || !isDisplayed) {
    return null
  }

  return (
    <Wrapper>
      {/* Displayed again for another date, even after the previous one was closed */}
      <StyledBanner key={positionsDateTime} isClosable level={Level.WARNING} top="0">
        {/* `Banner` doesn't forward `data-cy` */}
        <span data-cy="no-replayed-position-banner">
          Aucune position VMS/AIS pour ce navire le{' '}
          {customDayjs.utc(positionsDateTime).format('DD/MM/YYYY à HH[h]mm [UTC]')}.
        </span>
      </StyledBanner>
    </Wrapper>
  )
}

/** `Banner` is absolutely positioned: it opens over the top of the sidebar body. */
const Wrapper = styled.div`
  position: relative;
  z-index: 1;
`

const StyledBanner = styled(Banner)`
  > div:first-child {
    font-size: 13px;
    padding-left: 12px;
  }

  > .banner-button {
    padding-right: 12px;
  }
`
