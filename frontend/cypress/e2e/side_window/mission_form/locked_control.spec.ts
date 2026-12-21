import { SeafrontGroup } from '../../../../src/constants/seafront'
import { editSideWindowMissionListMissionWithId } from '../mission_list/utils'

context('Side Window > Mission Form > Locked Control', () => {
  it('Should display a control locked by the unit as read-only and never save it', () => {
    cy.intercept('PUT', '/bff/v1/mission_actions/*', cy.spy().as('updateMissionAction'))

    editSideWindowMissionListMissionWithId(35, SeafrontGroup.MEMN)

    cy.getDataCy('action-locked').should('have.length', 3)
    cy.get('[title="Dupliquer l’action"]').should('have.length', 3).and('be.disabled')
    cy.get('[title="Supprimer l’action"]').should('have.length', 3).and('be.disabled')

    cy.getDataCy('action-list-item').contains('Contrôle en mer').click()

    cy.getDataCy('action-locked-text').should(
      'contain.text',
      'L’unité a clôturé le contrôle le 02/01/2023, il n’est plus éditable'
    )
    cy.getDataCy('action-completion-status').should('not.exist')

    cy.clickButton('En savoir plus')
    cy.getDataCy('locked-action-help-dialog').should('contain.text', 'Modification d’un contrôle clôturé')
    cy.getDataCy('locked-action-help-dialog').find('button').click()
    cy.getDataCy('locked-action-help-dialog').should('not.exist')

    cy.getDataCy('VesselSearch-input').should('be.disabled')
    cy.contains('Voir la fiche').should('be.visible')
    cy.get('textarea[name="otherComments"]').should('have.attr', 'readonly')
    cy.get('input[name="userTrigram"]').should('have.attr', 'readonly')
    cy.contains('button', 'Ajouter une infraction').should('not.exist')
    cy.contains('button', 'Ajouter une espèce').should('not.exist')
    cy.get('[title="Supprimer l\'infraction"]').should('not.exist')

    cy.get('[data-testid="yes-no-toogle-yes-button"]').should('be.disabled')
    cy.get('[data-testid="yes-no-toogle-no-button"]').should('be.disabled')
    cy.get('[id="gearOnboard[0].declaredMesh"]').should('have.attr', 'readonly')
    cy.get('[id="speciesQuantitySeized"]').should('have.attr', 'readonly')
    cy.get('[title="Retirer l\'espèce"]').should('have.length', 3).and('be.disabled')
    cy.get('[title="Retirer le rejet"]').should('have.length', 2).and('be.disabled')
    cy.contains('button', 'Ajouter une espèce rejetée').should('not.exist')
    cy.contains('Autre(s) contrôle(s) effectué(s) par l’unité sur le navire').should('exist')

    cy.get('input[name="emitsVms"]').eq(1).click({ force: true })
    cy.get('input[name="emitsVms"]').eq(0).should('be.checked')
    cy.get('input[name="seizureAndDiversion"]').click({ force: true })
    cy.get('input[name="seizureAndDiversion"]').should('be.checked')

    // Leaves the time to the debounced auto-save to fire
    cy.wait(1500)
    cy.get('@updateMissionAction').should('not.have.been.called')
  })

  it('Should display the fields specific to land and air controls as read-only', () => {
    cy.intercept('PUT', '/bff/v1/mission_actions/*', cy.spy().as('updateMissionAction'))

    editSideWindowMissionListMissionWithId(35, SeafrontGroup.MEMN)

    cy.getDataCy('action-list-item').contains('Contrôle à la débarque').click()
    cy.getDataCy('action-locked-text').should('be.visible')
    cy.contains('Navire dérogatoire à la pesée').should('exist')
    cy.get('input[name="goodsDestination"]').eq(0).click({ force: true })
    cy.get('input[name="goodsDestination"]').eq(1).should('be.checked')
    cy.get('[title="Espèce non débarquée"]').should('be.disabled')

    cy.getDataCy('action-list-item').contains('Contrôle aérien').click()
    cy.get('input[name="vesselName"]').should('have.value', 'EL PESCADOR').and('have.attr', 'readonly')
    cy.contains('Contrôle INN').should('exist')
    cy.get('input[name="isINNControl"]').eq(1).click({ force: true })
    cy.get('input[name="isINNControl"]').eq(0).should('be.checked')

    // Leaves the time to the debounced auto-save to fire
    cy.wait(1500)
    cy.get('@updateMissionAction').should('not.have.been.called')
  })

  it('Should refuse to delete a mission containing a control locked by the unit', () => {
    cy.intercept('DELETE', '/api/v2/missions/4*', cy.spy().as('deleteMission'))

    editSideWindowMissionListMissionWithId(4, SeafrontGroup.MEMN)

    // The unit locks the control while the form is open
    cy.intercept('GET', '/bff/v1/missions/4', request => {
      request.continue(response => {
        response.body.actions = response.body.actions.map(action => ({ ...action, isLocked: true }))
      })
    }).as('getMission')

    cy.clickButton('Supprimer la mission')
    cy.wait('@getMission')

    cy.getDataCy('mission-deletion-blocked-dialog').should('contain.text', 'au moins un contrôle clôturé par l’unité')
    cy.clickButton('Fermer', { withinSelector: '[data-cy="mission-deletion-blocked-dialog"]' })
    cy.getDataCy('mission-deletion-blocked-dialog').should('not.exist')
    cy.get('@deleteMission').should('not.have.been.called')
  })

  it('Should unlock the edited control When the unit unlocks it while the form is open', () => {
    editSideWindowMissionListMissionWithId(35, SeafrontGroup.MEMN)

    cy.getDataCy('action-list-item').contains('Contrôle en mer').click()
    cy.getDataCy('action-locked-text').should('be.visible')
    cy.get('textarea[name="otherComments"]').should('have.attr', 'readonly')

    cy.intercept('GET', '/bff/v1/mission_actions/locks?missionId=35', request => {
      request.continue(response => {
        response.body = response.body.map(lock => ({ ...lock, isLocked: false }))
      })
    }).as('getMissionActionsLocks')
    cy.wait('@getMissionActionsLocks', { timeout: 40000 })

    cy.getDataCy('action-locked').should('not.exist')
    cy.getDataCy('action-locked-text').should('not.exist')
    cy.get('[title="Supprimer l’action"]').should('have.length', 3).and('be.enabled')
    cy.get('textarea[name="otherComments"]').should('not.have.attr', 'readonly')
  })

  it('Should lock the edited control When the unit locks it while the form is open', () => {
    cy.intercept('PUT', '/bff/v1/mission_actions/*', cy.spy().as('updateMissionAction'))

    editSideWindowMissionListMissionWithId(4, SeafrontGroup.MEMN)

    cy.getDataCy('action-list-item').contains('Contrôle en mer').click()
    cy.getDataCy('action-locked-text').should('not.exist')

    cy.intercept('GET', '/bff/v1/mission_actions/locks?missionId=4', request => {
      request.continue(response => {
        response.body = response.body.map(lock => ({
          ...lock,
          isLocked: true,
          lastLockDatetimeUtc: '2023-01-02T10:00:00Z'
        }))
      })
    }).as('getMissionActionsLocks')
    cy.wait('@getMissionActionsLocks', { timeout: 40000 })

    cy.getDataCy('action-locked').should('exist')
    cy.getDataCy('action-locked-text').should(
      'contain.text',
      'L’unité a clôturé le contrôle le 02/01/2023, il n’est plus éditable'
    )
    cy.get('textarea[name="otherComments"]').should('have.attr', 'readonly')
    cy.get('@updateMissionAction').should('not.have.been.called')
  })
})
