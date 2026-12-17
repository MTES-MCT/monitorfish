context('Main Window > Station Overlay', () => {
  beforeEach(() => {
    cy.login('superuser')
    cy.visit(`/#@-282045.85,6101658.31,9.11`)
    cy.wait(500)
    cy.clickButton('Chercher un sémaphore')
  })

  it('Should go to semaphore overlay and display search history', () => {
    cy.fill('Rechercher un sémaphore', 'fécamp')
    cy.getDataCy('semaphore-overlay').should('be.visible')
    cy.getDataCy('semaphore-overlay-close').click()
    cy.getDataCy('semaphore-overlay').should('not.exist')

    cy.clickButton('Fermer la recherche')

    cy.clickButton('Chercher un sémaphore')
    cy.get('span').contains('Historique de recherche').should('be.visible')
    cy.get('button').contains('Sémaphore de Fécamp').should('be.visible')
  })
})
