import { Logbook } from '@features/Logbook/Logbook.types'
import { useMemo } from 'react'

import { CatchDetails } from './common/CatchDetails'
import { SpecyCatch } from './common/SpecyCatch'
import { getDateTime } from '../../../../../../utils'
import { CATCH_TYPE_LABELS } from '../../../../constants'
import { buildCatchArray, groupDisCatches } from '../../../../utils'
import { WeightType } from '../constants'
import { CatchTypeTitle, SpeciesList, Table, TableBody, TableKey, TableRow, TableValue, Zone } from '../styles'

type DISMessageProps = Readonly<{
  messageValue: Logbook.DisMessageValue
}>
export function DISMessage({ messageValue }: DISMessageProps) {
  const catchGroups = useMemo(() => {
    if (!messageValue?.catches) {
      return []
    }

    return groupDisCatches(messageValue.catches).map(([catchType, catches]) => ({
      catchesWithProperties: buildCatchArray(catches),
      catchType
    }))
  }, [messageValue])
  // Only title the groups when the message mixes de minimis and other discarded catches
  const hasManyCatchGroups = catchGroups.length > 1

  return (
    <>
      {messageValue && (
        <>
          <Zone>
            <Table>
              <TableBody>
                <TableRow>
                  <TableKey>Date opération</TableKey>
                  <TableValue>{getDateTime(messageValue.discardDatetimeUtc)}</TableValue>
                </TableRow>
              </TableBody>
            </Table>
          </Zone>
          {catchGroups.map(({ catchesWithProperties, catchType }) => (
            <SpeciesList key={catchType} $hasCatches={!!catchesWithProperties.length}>
              {hasManyCatchGroups && (
                <CatchTypeTitle data-cy={`logbook-catch-type-${catchType}`}>
                  {CATCH_TYPE_LABELS[catchType]}
                </CatchTypeTitle>
              )}
              {catchesWithProperties.map((speciesCatch, index) => (
                <SpecyCatch
                  // eslint-disable-next-line react/no-array-index-key
                  key={index}
                  specyCatch={speciesCatch}
                  weightType={WeightType.LIVE}
                >
                  {speciesCatch.properties.map((specyCatch, specyIndex) => (
                    // eslint-disable-next-line react/no-array-index-key
                    <CatchDetails key={specyIndex} specyCatch={specyCatch} weightType={WeightType.LIVE} />
                  ))}
                </SpecyCatch>
              ))}
            </SpeciesList>
          ))}
        </>
      )}
    </>
  )
}
