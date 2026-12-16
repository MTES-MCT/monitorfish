import { FormikProvider, useFormikContext } from 'formik'
import { noop } from 'lodash-es'
import { useMemo } from 'react'

import { useIsActionLocked } from '../../hooks/useIsActionLocked'

import type { MissionActionFormValues } from '../../types'
import type { ReactNode } from 'react'

const ignoreWrite = () => Promise.resolve()

type LockedFormikGuardProps = Readonly<{
  children: ReactNode
}>

/**
 * Ignores every write made to the form of a locked control.
 *
 * Many fields normalize their value from an effect as soon as they are mounted: without this guard, merely
 * opening a locked control could alter the values entered by the control unit.
 */
export function LockedFormikGuard({ children }: LockedFormikGuardProps) {
  const formik = useFormikContext<MissionActionFormValues>()
  const isLocked = useIsActionLocked()

  const guardedFormik = useMemo(
    () =>
      isLocked
        ? {
            ...formik,
            getFieldHelpers: () => ({ setError: noop, setTouched: ignoreWrite, setValue: ignoreWrite }),
            handleChange: noop,
            setFieldValue: ignoreWrite,
            setValues: ignoreWrite
          }
        : formik,
    [formik, isLocked]
  )

  return <FormikProvider value={guardedFormik}>{children}</FormikProvider>
}
