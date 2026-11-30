import { describe, expect, it } from '@jest/globals'

import { getRegulationTopic } from '../utils'

describe('getRegulationTopic()', () => {
  it('should join all parts on a single line', () => {
    expect(getRegulationTopic(['Lieu', 'Espèce', 'Engins', 'Autres'])).toEqual('Lieu - Espèce - Engins - Autres')
  })

  it('should return only the place when other parts are empty', () => {
    expect(getRegulationTopic(['Lieu', '', undefined, ''])).toEqual('Lieu')
  })

  it('should skip empty middle parts', () => {
    expect(getRegulationTopic(['Lieu', '', 'Engins', ''])).toEqual('Lieu - Engins')
  })

  it('should trim parts and skip whitespace-only parts', () => {
    expect(getRegulationTopic(['  Lieu ', '   ', ' Engins\n'])).toEqual('Lieu - Engins')
  })
})
