import { Mission } from '@features/Mission/mission.types'

import { fillSideWindowMissionFormBase, openSideWindowNewMission } from './utils'

const openUnknownVesselSeaControl = () => {
  fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA, false)

  cy.clickButton('Ajouter')
  cy.clickButton('Ajouter un contrôle en mer')

  cy.intercept('POST', '/bff/v1/mission_actions', {
    body: { id: 1 },
    statusCode: 201
  }).as('createMissionAction')

  cy.fill('Navire inconnu', true)
  cy.fill('Nom du navire', 'Un navire')
  cy.fill('Nationalité', 'France')
}

const fillNumberInput = (id: string, value: number) => {
  cy.get(`[id="${id}"]`).type(String(value))
}

const waitForCreatedMissionAction = (expectedGear: Record<string, unknown>) => {
  cy.fill('Saisi par', 'Marlin')
  cy.wait(500)

  cy.waitForLastRequest(
    '@createMissionAction',
    {
      body: {
        gearOnboard: [expectedGear]
      }
    },
    10
  )
    .its('response.statusCode')
    .should('eq', 201)
}

context('Side Window > Mission Form > Gear Control Fields', () => {
  beforeEach(() => {
    openSideWindowNewMission()
  })

  it('Should display OTT port and starboard fields and send both sides', () => {
    openUnknownVesselSeaControl()

    cy.fill('Ajouter un engin', 'OTT')
    cy.contains('OTT - Chaluts jumeaux à panneaux').should('be.visible')

    cy.contains('Chalut bâbord').should('be.visible')
    cy.contains('Chalut tribord').should('be.visible')
    cy.get('[id="gearOnboard[0].control.port.declaredMeshMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.port.controlledMeshMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.port.declaredMeshSquareMeshPanelMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.port.controlledMeshSquareMeshPanelMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.starboard.declaredMeshMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.starboard.controlledMeshMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.starboard.declaredMeshSquareMeshPanelMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.starboard.controlledMeshSquareMeshPanelMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.port.declaredAverageWireThicknessMillimeters"]').should('exist')
    cy.get('[name="gearOnboard[0].control.port.declaredWireType"]').should('exist')
    cy.get('[id="gearOnboard[0].control.starboard.declaredAverageWireThicknessMillimeters"]').should('exist')
    cy.get('[name="gearOnboard[0].control.starboard.declaredWireType"]').should('exist')

    cy.get('[id="gearOnboard[0].control.port.declaredMeshMillimeters"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.port.controlledMeshMillimeters"]').should('be.disabled')
    cy.get('[id="gearOnboard[0].control.starboard.declaredMeshMillimeters"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.starboard.controlledMeshMillimeters"]').should('be.disabled')

    cy.fill('Engin contrôlé', 'Oui')
    cy.fill("Marquage de l'engin conforme", 'Oui')
    cy.fill("Engin à l'eau", true)
    cy.get('[id="gearOnboard[0].control.port.controlledMeshMillimeters"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.starboard.controlledMeshMillimeters"]').should('not.be.disabled')

    fillNumberInput('gearOnboard[0].control.port.declaredMeshMillimeters', 40)
    fillNumberInput('gearOnboard[0].control.port.controlledMeshMillimeters', 30)
    fillNumberInput('gearOnboard[0].control.starboard.declaredMeshMillimeters', 50)
    fillNumberInput('gearOnboard[0].control.starboard.controlledMeshMillimeters', 35)

    waitForCreatedMissionAction({
      control: {
        port: {
          controlledMeshMillimeters: 30,
          declaredMeshMillimeters: 40
        },
        starboard: {
          controlledMeshMillimeters: 35,
          declaredMeshMillimeters: 50
        },
        type: 'OTT'
      },
      gearCode: 'OTT',
      gearInWater: true,
      gearMarkingIsCompliant: 'YES',
      gearWasControlled: true
    })
  })

  it('Should display NET fields for a code-mapped gear and hide marking for a not-applicable category', () => {
    openUnknownVesselSeaControl()

    // FCN is in the "Engins divers" category (marking not applicable) but is mapped to the NET control type.
    cy.fill('Ajouter un engin', 'FCN')
    cy.contains('FCN - Eperviers').should('be.visible')

    cy.contains("Marquage de l'engin conforme").should('not.exist')
    cy.get('[id="gearOnboard[0].control.declaredMeshMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.controlledMeshMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.declaredLengthMeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.controlledLengthMeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.declaredDropHeightMeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.controlledDropHeightMeters"]').should('exist')

    cy.get('[id="gearOnboard[0].control.declaredMeshMillimeters"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.controlledMeshMillimeters"]').should('be.disabled')
    cy.get('[id="gearOnboard[0].control.declaredLengthMeters"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.controlledLengthMeters"]').should('be.disabled')
    cy.get('[id="gearOnboard[0].control.declaredDropHeightMeters"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.controlledDropHeightMeters"]').should('be.disabled')

    cy.fill('Engin contrôlé', 'Oui')
    cy.get('[id="gearOnboard[0].control.controlledMeshMillimeters"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.controlledLengthMeters"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.controlledDropHeightMeters"]').should('not.be.disabled')

    fillNumberInput('gearOnboard[0].control.declaredMeshMillimeters', 60)
    fillNumberInput('gearOnboard[0].control.controlledMeshMillimeters', 55)
    fillNumberInput('gearOnboard[0].control.declaredLengthMeters', 100)
    fillNumberInput('gearOnboard[0].control.controlledLengthMeters', 95)
    fillNumberInput('gearOnboard[0].control.declaredDropHeightMeters', 4)
    fillNumberInput('gearOnboard[0].control.controlledDropHeightMeters', 3)

    waitForCreatedMissionAction({
      control: {
        controlledDropHeightMeters: 3,
        controlledLengthMeters: 95,
        controlledMeshMillimeters: 55,
        declaredDropHeightMeters: 4,
        declaredLengthMeters: 100,
        declaredMeshMillimeters: 60,
        type: 'NET'
      },
      gearCode: 'FCN',
      gearMarkingIsCompliant: 'NOT_APPLICABLE',
      gearWasControlled: true
    })
  })

  it('Should display TRAP fields and send the expected trap counts', () => {
    openUnknownVesselSeaControl()

    cy.fill('Ajouter un engin', 'FPO')
    cy.contains('FPO - Casiers (nasses)').should('be.visible')

    cy.get('[id="gearOnboard[0].control.declaredTrapsCount"]').should('exist')
    cy.get('[id="gearOnboard[0].control.controlledTrapsCount"]').should('exist')

    cy.get('[id="gearOnboard[0].control.declaredTrapsCount"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.controlledTrapsCount"]').should('be.disabled')

    cy.fill('Engin contrôlé', 'Oui')
    cy.fill("Marquage de l'engin conforme", 'Oui')
    cy.get('[id="gearOnboard[0].control.controlledTrapsCount"]').should('not.be.disabled')

    fillNumberInput('gearOnboard[0].control.declaredTrapsCount', 12)
    fillNumberInput('gearOnboard[0].control.controlledTrapsCount', 10)

    waitForCreatedMissionAction({
      control: {
        controlledTrapsCount: 10,
        declaredTrapsCount: 12,
        type: 'TRAP'
      },
      gearCode: 'FPO',
      gearMarkingIsCompliant: 'YES',
      gearWasControlled: true
    })
  })

  it('Should display DREDGE fields and send the expected measurements', () => {
    openUnknownVesselSeaControl()

    cy.fill('Ajouter un engin', 'DRB')
    cy.contains('DRB - Dragues remorquées par bateau').should('be.visible')

    cy.get('[id="gearOnboard[0].control.declaredRingsDiameterMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.controlledRingsDiameterMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.declaredTeethSpacingCentimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.controlledTeethSpacingCentimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.declaredBarsCount"]').should('exist')
    cy.get('[id="gearOnboard[0].control.declaredDredgesCount"]').should('exist')

    cy.get('[id="gearOnboard[0].control.declaredRingsDiameterMillimeters"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.controlledRingsDiameterMillimeters"]').should('be.disabled')
    cy.get('[id="gearOnboard[0].control.declaredTeethSpacingCentimeters"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.controlledTeethSpacingCentimeters"]').should('be.disabled')
    cy.get('[id="gearOnboard[0].control.declaredBarsCount"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.declaredDredgesCount"]').should('not.be.disabled')

    cy.fill('Engin contrôlé', 'Oui')
    cy.fill("Marquage de l'engin conforme", 'Oui')
    cy.get('[id="gearOnboard[0].control.controlledRingsDiameterMillimeters"]').should('not.be.disabled')
    cy.get('[id="gearOnboard[0].control.controlledTeethSpacingCentimeters"]').should('not.be.disabled')

    fillNumberInput('gearOnboard[0].control.declaredRingsDiameterMillimeters', 120)
    fillNumberInput('gearOnboard[0].control.controlledRingsDiameterMillimeters', 115)
    fillNumberInput('gearOnboard[0].control.declaredTeethSpacingCentimeters', 12)
    fillNumberInput('gearOnboard[0].control.controlledTeethSpacingCentimeters', 10)
    fillNumberInput('gearOnboard[0].control.declaredBarsCount', 5)
    fillNumberInput('gearOnboard[0].control.declaredDredgesCount', 2)

    waitForCreatedMissionAction({
      control: {
        controlledRingsDiameterMillimeters: 115,
        controlledTeethSpacingCentimeters: 10,
        declaredBarsCount: 5,
        declaredDredgesCount: 2,
        declaredRingsDiameterMillimeters: 120,
        declaredTeethSpacingCentimeters: 12,
        type: 'DREDGE'
      },
      gearCode: 'DRB',
      gearMarkingIsCompliant: 'YES',
      gearWasControlled: true
    })
  })
})
