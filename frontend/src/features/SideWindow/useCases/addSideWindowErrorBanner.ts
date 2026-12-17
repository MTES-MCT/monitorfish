import { addSideWindowBanner } from '@features/SideWindow/useCases/addSideWindowBanner'
import { Level } from '@mtes-mct/monitor-ui'

/** Add a self-closing error banner to the side window. */
export const addSideWindowErrorBanner = (message: string) =>
  addSideWindowBanner({
    children: message,
    closingDelay: 6000,
    isClosable: true,
    level: Level.ERROR,
    withAutomaticClosing: true
  })
