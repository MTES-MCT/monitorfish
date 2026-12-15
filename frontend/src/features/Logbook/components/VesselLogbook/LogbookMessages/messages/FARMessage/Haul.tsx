import { Logbook } from '@features/Logbook/Logbook.types'
import styled from 'styled-components'

import { CATCH_TYPE_LABELS } from '../../../../../constants'
import { buildCatchArray, groupCatchesByCatchType } from '../../../../../utils'
import { WeightType } from '../../constants'
import { SpeciesList } from '../../styles'
import { CatchDetails } from '../common/CatchDetails'
import { CatchMessageZone } from '../common/CatchMessageZone'
import { SpecyCatch } from '../common/SpecyCatch'

export function Haul({ hasManyHauls, haul, haulNumber }) {
  // Catches are displayed in a separated group of rows for each `catchType`
  const catchGroups = (haul?.catches ? groupCatchesByCatchType(haul.catches) : []).map(([catchType, catches]) => ({
    catchesWithProperties: buildCatchArray(catches),
    catchType
  }))
  // The group titles are only needed when the haul declares something else than catches onboard
  const hasOnlyOnboardCatches = catchGroups.every(({ catchType }) => catchType === Logbook.CatchType.ONBOARD)

  return (
    <>
      {haul && (
        <>
          {hasManyHauls ? <HaulNumber data-cy="logbook-haul-number">Trait de pêche {haulNumber}</HaulNumber> : null}
          <CatchMessageZone
            datetimeUtc={haul.farDatetimeUtc}
            dimensions={haul.dimensions}
            gear={haul.gear}
            gearName={haul.gearName}
            latitude={haul.latitude}
            longitude={haul.longitude}
            mesh={haul.mesh}
          />
          {catchGroups.map(({ catchesWithProperties, catchType }) => (
            <SpeciesList key={catchType} $hasCatches={!!catchesWithProperties.length}>
              {!hasOnlyOnboardCatches && (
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

const CatchTypeTitle = styled.li`
  color: ${p => p.theme.color.slateGray};
  list-style: none;
  padding: 8px 5px 4px;
  text-align: left;
`

const HaulNumber = styled.div`
  padding: 5px;
  display: block;
  height: 20px;
  padding-left: 10px;
  margin: 10px -10px 5px -10px;
  background: ${p => p.theme.color.lightGray};
`
