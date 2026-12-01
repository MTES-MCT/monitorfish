import { mainWindowBannerActions } from '../slice'

import type { HybridAppThunk } from '@store/types'
import type { BannerStackItem, BannerStackItemProps } from 'types'

// IDs must never be reused: deriving them from the stack size gives an already used ID when a banner other than the
// last one has been removed, and the new banner is then silently dropped by the entity adapter.
let lastBannerId = 0

/**
 * Add a banner to the main window.
 *
 * @param props Component props of the `<Banner />` to add.
 * @returns ID of the added banner (used to remove it if needed).
 */
export const addMainWindowBanner =
  (props: BannerStackItemProps): HybridAppThunk<number> =>
  dispatch => {
    lastBannerId += 1
    const nextId = lastBannerId
    const bannerStackItem: BannerStackItem = { id: nextId, props }

    dispatch(mainWindowBannerActions.addBanner(bannerStackItem))

    return nextId
  }
