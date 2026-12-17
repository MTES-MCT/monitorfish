import { MissionAction } from '@features/Mission/missionAction.types'
import { describe, expect, it } from '@jest/globals'
import { fireEvent, render, screen } from '@testing-library/react'
import { Formik, useField, useFormikContext } from 'formik'
import { useEffect } from 'react'

import { LockedFormikGuard } from '../LockedFormikGuard'

import type { MissionActionFormValues } from '../../../types'

function Fields() {
  const { setFieldValue, setValues, values } = useFormikContext<MissionActionFormValues>()
  const [, , vesselNameHelpers] = useField<string>('vesselName')

  useEffect(() => {
    setFieldValue('isINNControl', false)
  }, [setFieldValue])

  return (
    <>
      <div data-testid="values">{JSON.stringify(values)}</div>
      <button
        onClick={() => {
          vesselNameHelpers.setValue('CHANGED')
        }}
        type="button"
      >
        useField
      </button>
      <button
        onClick={() => {
          setValues({ ...values, otherComments: 'CHANGED' })
        }}
        type="button"
      >
        setValues
      </button>
    </>
  )
}

function renderAndWrite(isLocked: boolean) {
  const initialValues: MissionActionFormValues = {
    actionDatetimeUtc: '2026-08-26T06:53:00Z',
    actionType: MissionAction.MissionActionType.SEA_CONTROL,
    isLocked,
    isValid: true,
    vesselName: 'SOCRATE'
  }

  render(
    <Formik initialValues={initialValues} onSubmit={() => {}}>
      <LockedFormikGuard>
        <Fields />
      </LockedFormikGuard>
    </Formik>
  )
  fireEvent.click(screen.getByText('useField'))
  fireEvent.click(screen.getByText('setValues'))

  return { initialValues, values: JSON.parse(screen.getByTestId('values').textContent ?? '') }
}

describe('<LockedFormikGuard />', () => {
  it('Should ignore every write When the control is locked', () => {
    const { initialValues, values } = renderAndWrite(true)

    expect(values).toEqual(initialValues)
  })

  it('Should let the writes through When the control is not locked', () => {
    const { values } = renderAndWrite(false)

    expect(values).toMatchObject({ isINNControl: false, otherComments: 'CHANGED', vesselName: 'CHANGED' })
  })
})
