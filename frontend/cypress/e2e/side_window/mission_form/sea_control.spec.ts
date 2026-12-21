import { Mission } from '@features/Mission/mission.types'

import { addSpeciesRow, fillSideWindowMissionFormBase, openSideWindowNewMission } from './utils'
import { customDayjs } from '../../utils/customDayjs'
import { getUtcDateInMultipleFormats } from '../../utils/getUtcDateInMultipleFormats'

const sharedGroup = (id: number, name: string, color: string, isPriorityGroup: boolean) => ({
  color,
  createdAtUtc: '2024-01-01T00:00:00Z',
  createdBy: 'dummy@test.gouv.fr',
  description: '',
  id,
  isDeleted: false,
  isPriorityGroup,
  name,
  pointsOfAttention: '',
  sharedTo: ['POLE_OPS_METROPOLE'],
  sharing: 'SHARED',
  type: 'FIXED',
  vessels: []
})

// Circle computed around the stubbed sea control coordinates, rounded to 6 decimals (~10 cm).
const EXPECTED_MISSION_ZONE_COORDINATES = [
  [-3.872, 47.101986],
  [-3.86941, 47.1019],
  [-3.866845, 47.101641],
  [-3.86433, 47.101212],
  [-3.861888, 47.100617],
  [-3.859545, 47.099862],
  [-3.857321, 47.098954],
  [-3.855238, 47.097902],
  [-3.853318, 47.096717],
  [-3.851577, 47.095409],
  [-3.850033, 47.093991],
  [-3.848701, 47.092476],
  [-3.847593, 47.090881],
  [-3.84672, 47.089218],
  [-3.846091, 47.087506],
  [-3.845712, 47.08576],
  [-3.845585, 47.083997],
  [-3.845713, 47.082234],
  [-3.846095, 47.080488],
  [-3.846725, 47.078776],
  [-3.847599, 47.077114],
  [-3.848708, 47.075519],
  [-3.850041, 47.074005],
  [-3.851586, 47.072588],
  [-3.853326, 47.07128],
  [-3.855247, 47.070095],
  [-3.857329, 47.069044],
  [-3.859552, 47.068137],
  [-3.861895, 47.067382],
  [-3.864335, 47.066788],
  [-3.866848, 47.066359],
  [-3.869412, 47.0661],
  [-3.872, 47.066014],
  [-3.874588, 47.0661],
  [-3.877152, 47.066359],
  [-3.879665, 47.066788],
  [-3.882105, 47.067382],
  [-3.884448, 47.068137],
  [-3.886671, 47.069044],
  [-3.888753, 47.070095],
  [-3.890674, 47.07128],
  [-3.892414, 47.072588],
  [-3.893959, 47.074005],
  [-3.895292, 47.075519],
  [-3.896401, 47.077114],
  [-3.897275, 47.078776],
  [-3.897905, 47.080488],
  [-3.898287, 47.082234],
  [-3.898415, 47.083997],
  [-3.898288, 47.08576],
  [-3.897909, 47.087506],
  [-3.89728, 47.089218],
  [-3.896407, 47.090881],
  [-3.895299, 47.092476],
  [-3.893967, 47.093991],
  [-3.892423, 47.095409],
  [-3.890682, 47.096717],
  [-3.888762, 47.097902],
  [-3.886679, 47.098954],
  [-3.884455, 47.099862],
  [-3.882112, 47.100617],
  [-3.87967, 47.101212],
  [-3.877155, 47.101641],
  [-3.87459, 47.1019],
  [-3.872, 47.101986]
]

context('Side Window > Mission Form > Sea Control', () => {
  beforeEach(() => {
    openSideWindowNewMission()
  })

  it('Should fill the form with an unknown vessel and send the expected data to the API', () => {
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA, false)

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    cy.intercept('POST', '/bff/v1/mission_actions', {
      body: {
        id: 1
      },
      statusCode: 201
    }).as('createMissionAction')

    // -------------------------------------------------------------------------
    // Form

    cy.fill('Navire inconnu', true)
    cy.fill('Nom du navire', 'Un navire')
    cy.fill('Nationalité', 'France')
    cy.fill('Ajouter un engin', 'MIS')
    // The "Last haul effectué" field is hidden when the gear has no last haul (e.g. Engin inconnu).
    cy.contains('MIS - Engin divers').should('be.visible')
    cy.contains('Last haul effectué').should('not.exist')
    // The "Lieu du contrôle" field is stubbed in FormikCoordinatesPicker

    cy.wait(500)

    cy.fill('Saisi par', 'Marlin')

    cy.wait(500)

    // -------------------------------------------------------------------------
    // Request

    cy.waitForLastRequest(
      '@createMissionAction',
      {
        body: {
          externalReferenceNumber: '',
          flagState: 'FR',
          internalReferenceNumber: '',
          ircs: '',
          vesselId: -1,
          vesselName: 'Un navire'
        }
      },
      5
    )
      .its('response.statusCode')
      .should('eq', 201)
  })

  it('Should fill the form and send the expected data to the API', () => {
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA)

    cy.getDataCy('mission-form-header').contains('À jour')

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    const now = getUtcDateInMultipleFormats()
    cy.intercept('POST', '/bff/v1/mission_actions', {
      body: {
        id: 2
      },
      statusCode: 201
    }).as('createMissionAction')
    cy.intercept('PUT', '/bff/v1/mission_actions/2', {
      body: {
        id: 2
      },
      statusCode: 201
    }).as('updateMissionAction')

    // Use the real species-control-prefill endpoint: for this vessel it injects the logbook discard
    // species NEP and BIB after the logbook FAR species (HKE, BLI). The onboard species are therefore
    // [HKE, BLI, NEP, BIB] before adding COD (which lands at index 4).
    cy.intercept('GET', '/bff/v1/vessels/logbook/species-control-prefill*').as('speciesPrefill')

    // -------------------------------------------------------------------------
    // Form

    cy.getDataCy('action-completion-status').contains('18 champs nécessaires aux statistiques à compléter')
    cy.getDataCy('action-contains-missing-fields').should('exist')
    cy.getDataCy('mission-form-header').contains('À compléter')

    // Rechercher un navire...
    cy.get('input[placeholder="Rechercher un navire..."]').type('malot').wait(250)
    cy.contains('mark', 'MALOT').click()

    cy.wait(500)
    cy.wait('@speciesPrefill')

    cy.intercept(
      'GET',
      'bff/v1/vessels/find?afterDateTime=&beforeDateTime=&externalReferenceNumber=TALK2ME' +
        '&internalReferenceNumber=U_W0NTFINDME&IRCS=QGDF&trackDepth=TWELVE_HOURS' +
        '&vesselId=2&vesselIdentifier='
    ).as('showVessel')
    cy.get('a:contains("Voir la fiche")').click()
    cy.wait('@showVessel')

    // Date et heure du contrôle
    cy.fill('Date et heure du contrôle', now.utcDateTupleWithTime)

    // The "Lieu du contrôle" field is stubbed in FormikCoordinatesPicker

    cy.fill('Echelle de coupée présente et conforme', 'Oui')
    cy.fill('Bonne émission VMS', 'Oui')
    cy.fill('Bonne émission AIS', 'Non')
    cy.fill('Marée ouverte avant le contrôle dans le journal de pêche', 'Oui')
    cy.fill('Déclarations journal de pêche conformes à l’activité du navire', 'N/A')
    cy.fill('Autorisations de pêche (AEP, ANP, licences locales) conformes à l’activité du navire ', 'Non')
    // The propulsion power check is hidden (forced to N/A) since the regulation is not mature yet.
    cy.contains('Contrôle de la puissance du moteur de propulsion').should('not.exist')
    cy.fill('Licence de pêche européenne valide', 'Non')
    cy.fill('Plan d’arrimage présent et conforme', 'N/A')
    // The N/A radio of the onboard weighing permit is disabled (options are: Oui, Non, N/A).
    cy.get('input[name="onboardWeighingPermit"]').eq(2).should('be.disabled')
    // The weighing certificate field should not be visible initially
    cy.contains('Certificat de pesée présent et systèmes de pesée à bord valides').should('not.exist')

    // Setting onboard weighing permit to Non should NOT show the cert field
    cy.fill('Autorisation pour la pesée à bord', 'Non')
    cy.contains('Certificat de pesée présent et systèmes de pesée à bord valides').should('not.exist')

    // Setting onboard weighing permit to Oui SHOULD show the cert field
    cy.fill('Autorisation pour la pesée à bord', 'Oui')
    cy.contains('Certificat de pesée présent et systèmes de pesée à bord valides').should('exist')

    // Changing back to Non should hide the cert field again
    cy.fill('Autorisation pour la pesée à bord', 'Non')
    cy.contains('Certificat de pesée présent et systèmes de pesée à bord valides').should('not.exist')
    cy.fill(
      'Observations (hors infractions) sur les obligations déclaratives / autorisations',
      'Une observation hors infraction sur les obligations déclaaratives.'
    )

    // Engins à bord
    // OTB
    cy.fill('Engin contrôlé', 'Non')
    cy.fill("Marquage de l'engin conforme", 'Non')
    cy.fill('Maillage déclaré', 50)

    cy.fill('Ajouter un engin', 'MIS')
    cy.fill('Engin contrôlé', 'Oui', { index: 1 })
    cy.fill("Marquage de l'engin conforme", 'Oui', { index: 1 })
    cy.fill('MIS : autres mesures et dispositifs', 'Autres mesures.')

    cy.fill('Poids des espèces vérifié', 'Oui')
    cy.fill('Taille des espèces vérifiée', 'Non')
    cy.fill('Arrimage séparé des espèces soumises à plan', 'Oui')
    cy.fill("Arrimage séparé des poissons n'ayant pas la taille requise", 'Oui')
    cy.fill("Enregistrement séparé des poissons n'ayant pas la taille requise", 'Non')
    // FAO zones are required on every catch for completion. The risk factor prefills two catches HKE (row 0)
    // and BLI (row 1); logbook discards live in the dedicated "Rejets" card, so NEP/BIB are not rows in
    // "Espèces à bord". Each catch row only renders its pickers on hover, so hover the row, then wait for
    // them to actually mount (`.Field-CheckPicker` should('exist')) before filling: row activation is
    // debounced (hover-intent delay), so without this wait `cy.fill` runs before the row activates and fills
    // whichever row is still active. `mouseout` afterwards so its editors collapse (only one row active at a time).
    cy.get('[data-cy="species-onboard-row-0"]').trigger('mouseover', { force: true })
    cy.get('[data-cy="species-onboard-row-0"]').find('.Field-CheckPicker').should('exist')
    cy.fill('Zone de pêche', ['27.8.b'])
    cy.get('[data-cy="species-onboard-row-0"]').trigger('mouseout', { force: true })
    cy.get('[data-cy="species-onboard-row-1"]').trigger('mouseover', { force: true })
    cy.get('[data-cy="species-onboard-row-1"]').find('.Field-CheckPicker').should('exist')
    cy.fill('Zone de pêche', ['27.8.b'])
    cy.get('[data-cy="species-onboard-row-1"]').trigger('mouseout', { force: true })

    // Add COD (index 2) through the in-table add row. Picking a species collapses the row, so hover it again
    // to fill the rest.
    addSpeciesRow('Ajouter une espèce', 'species-onboard-row-2', 'COD')
    // The COD number inputs are filled via a re-querying `cy.get('[id="speciesOnboard[2]…"]').type()` instead
    // of `cy.fill()`: the weight inputs are mounted on every row, so a label lookup would be ambiguous, and
    // each edit fires an async `bff/v1/fleet_segments/compute` that remounts the field — `cy.fill()` caches
    // the element and detaches between its internal `.clear()` and `.type()`. The fields are empty, so no
    // `.clear()` is needed. Présentation/Zone are filled by label while only the hovered row's picker is
    // mounted, so no index is needed.
    cy.get('[data-cy="species-onboard-row-2"]').trigger('mouseover', { force: true })
    cy.get('[data-cy="species-onboard-row-2"]').find('.Field-CheckPicker').should('exist')
    cy.get('[id="speciesOnboard[2].declaredWeight"]').type('10', { force: true })
    cy.get('[id="speciesOnboard[2].controlledWeight"]').type('20', { force: true })
    cy.get('[id="speciesOnboard[2].underSizedWeight"]').type('5', { force: true })
    cy.fill('Présentation', 'FIL - En filets')
    cy.fill('Zone de pêche', ['27.8.b'])
    // Stop hovering so the catch-row editors collapse, leaving only the "Rejets" card zones in the DOM.
    // React derives `onMouseLeave` from the native `mouseout` event, so trigger `mouseout` (not `mouseleave`).
    cy.get('[data-cy="species-onboard-row-2"]').trigger('mouseout', { force: true })
    cy.fill('Observations (hors infraction) sur les espèces', 'Une observation hors infraction sur les espèces.')

    // Rejets — NEP and BIB are prefilled from the logbook DIS message (both DIM); add COD (RET). The
    // "Rejets" card is the same hover-to-edit table: add the COD discard (index 2) through the in-table
    // add row, then fill its editors on hover. Editors only render for the
    // hovered row, so each field label is unambiguous (no index needed).
    addSpeciesRow('Ajouter une espèce rejetée', 'discarded-species-row-2', 'COD')
    cy.get('[data-cy="discarded-species-row-2"]').trigger('mouseover', { force: true })
    cy.get('[data-cy="discarded-species-row-2"]').find('.Field-CheckPicker').should('exist')
    cy.fill('Nature du rejet', 'RET - espèces interdites')
    cy.get('[id="discardedSpecies[2].rejectedWeight"]').type('2', { force: true })
    cy.fill('Zone de pêche', ['27.8.b'], { index: 1 })
    cy.get('[data-cy="discarded-species-row-2"]').trigger('mouseout', { force: true })

    // This should trigger a computation of the fleet segment
    cy.intercept('POST', 'bff/v1/fleet_segments/compute').as('computeFleetSegments')
    cy.fill('Date et heure du contrôle', now.utcDateTupleWithTime)
    cy.wait('@computeFleetSegments')

    // Appréhension et déroutement
    cy.fill('Appréhension d’engin(s)', true)
    cy.fill('Appréhension d’espèce(s)', true)
    cy.fill('Quantités saisies (kg)', 6289.5)
    cy.fill('Appréhension et déroutement du navire', true)

    // Infractions
    cy.clickButton('Ajouter une infraction')
    cy.fill('Résultat de l’infraction', 'Avec PV')
    cy.fill('Type d’infraction et NATINF', ['27717'])
    cy.fill('Observations sur l’infraction', 'Une observation sur l’infraction déclarative.')
    cy.clickButton('Valider l’infraction')

    cy.clickButton('Ajouter une infraction')
    cy.fill('Résultat de l’infraction', 'Sans PV')
    cy.fill('Type d’infraction et NATINF', ['4234'])
    cy.fill('Observations sur l’infraction', 'Une observation sur l’infraction espèce.')
    cy.clickButton('Valider l’infraction')

    cy.clickButton('Ajouter une infraction')
    cy.fill('Résultat de l’infraction', 'Sans PV')
    cy.fill('Type d’infraction et NATINF', ['2584'])
    cy.fill('Observations sur l’infraction', 'Une observation sur l’infraction autre.')
    cy.clickButton('Valider l’infraction')

    // Autres observations
    cy.fill('Autres observations', 'Une autre observation.')

    // Qualité du contrôle
    cy.fill('Unité sans jauge oméga', true)
    cy.fill('Observations sur le déroulé du contrôle', 'Une observation sur le déroulé du contrôle.')
    // The "Last haul effectué" field is visible when at least one gear has a last haul (e.g. OTB).
    cy.contains('Last haul effectué').should('be.visible')
    cy.fill('Last haul effectué', 'Non')

    // INN
    // The vessel is flagless but the stubbed position is inside the French EEZ.
    cy.get('legend').filter(':contains("Contrôle INN")').should('have.length', 0)

    // Saisi par
    cy.fill('Saisi par', 'Marlin')
    // "Saisi par" is the last required field: the control is only created now. Wait for it, otherwise
    // "Complété par" lands within the same auto-save debounce and no update (PUT) is ever sent.
    cy.wait('@createMissionAction')

    // Complété par
    cy.fill('Complété par', 'Alice', { index: 1 })

    cy.wait(500)

    // -------------------------------------------------------------------------
    // Request

    cy.waitForLastRequest(
      '@updateMissionAction',
      {
        body: {
          actionType: 'SEA_CONTROL',
          completedBy: 'Alice',
          completion: 'COMPLETED',
          controlQualityComments: 'Une observation sur le déroulé du contrôle.',
          controlUnits: [],
          // NEP and BIB are prefilled from the real species-control-prefill endpoint (logbook DIM
          // discards at 27.8.a); COD (RET) is added manually in the "Rejets" card.
          discardedSpecies: [
            { discardReason: 'DIM', faoZones: ['27.8.a'], rejectedWeight: 5, speciesCode: 'NEP' },
            { discardReason: 'DIM', faoZones: ['27.8.a'], rejectedWeight: 3, speciesCode: 'BIB' },
            { discardReason: 'RET', faoZones: ['27.8.b'], rejectedWeight: 2, speciesCode: 'COD' }
          ],

          districtCode: 'AY',

          emitsAis: 'NO',

          emitsVms: 'YES',

          europeanFishingLicenceValid: 'NO',

          externalReferenceNumber: 'TALK2ME',

          facade: null,

          flagState: 'UNDEFINED',

          gangwayPresentAndCompliant: 'YES',

          gearOnboard: [
            {
              comments: null,
              control: {
                controlledMeshMillimeters: null,
                declaredMeshMillimeters: 50,
                type: 'TRAWL'
              },
              gearCode: 'OTB',
              gearMarkingIsCompliant: 'NO',
              gearName: 'Chaluts de fond à panneaux',
              gearWasControlled: false
            },
            {
              comments: 'Autres mesures.',
              control: { type: 'EMPTY' },
              gearCode: 'MIS',
              gearMarkingIsCompliant: 'YES',
              gearName: 'Engin divers',
              gearWasControlled: true
            }
          ],

          hasSomeGearsSeized: true,

          hasSomeSpeciesSeized: true,

          id: 2,

          infractions: [
            {
              comments: 'Une observation sur l’infraction déclarative.',
              infractionType: 'WITH_RECORD',
              threats: [
                {
                  children: [
                    {
                      children: [
                        {
                          label:
                            "27717 - TRANSBORDEMENT HORS D'UN PORT DESIGNE DE PRODUITS DE LA PECHE MARITIME OU DE L'AQUACULTURE MARINE D'ESPECES SOUMISES A UN PLAN PLURIANNUEL",
                          value: 27717
                        }
                      ],
                      label: 'Transbordement',
                      value: 'Transbordement'
                    }
                  ],
                  label: 'Mesures techniques et de conservation',
                  value: 'Mesures techniques et de conservation'
                }
              ]
            },
            {
              comments: 'Une observation sur l’infraction espèce.',
              infractionType: 'WITHOUT_RECORD',
              threats: [
                {
                  children: [
                    {
                      children: [
                        {
                          label:
                            '4234 - NON PRESENTATION PAR UN CAPITAINE DE SON JOURNAL DE BORD AU VISA DES AGENTS DES DOUANES',
                          value: 4234
                        }
                      ],
                      label: 'Interférence',
                      value: 'Interférence'
                    }
                  ],
                  label: 'Entrave au contrôle',
                  value: 'Entrave au contrôle'
                }
              ]
            },
            {
              comments: 'Une observation sur l’infraction autre.',
              infractionType: 'WITHOUT_RECORD',
              threats: [
                {
                  children: [
                    {
                      children: [{ label: '2584 - OBSTACLE A UNE SAISIE EN MATIERE DE PECHE MARITIME', value: 2584 }],
                      label: 'Interférence',
                      value: 'Interférence'
                    }
                  ],
                  label: 'Entrave au contrôle',
                  value: 'Entrave au contrôle'
                }
              ]
            }
          ],

          internalReferenceNumber: 'U_W0NTFINDME',

          ircs: 'QGDF',

          isINNControl: false,

          isLastHaul: false,

          latitude: 47.084,

          licencesAndLogbookObservations: 'Une observation hors infraction sur les obligations déclaaratives.',

          licencesMatchActivity: 'NO',

          logbookMatchesActivity: 'NOT_APPLICABLE',

          longitude: -3.872,

          missionId: 1,

          numberOfVesselsFlownOver: null,

          onboardWeighingPermit: 'NO',

          otherComments: 'Une autre observation.',

          portLocode: null,

          propulsionEnginePowerControl: 'NOT_APPLICABLE',

          segments: [],

          seizureAndDiversion: true,

          seizureAndDiversionComments: null,

          separateStowageOfPreservedSpecies: 'YES',

          speciesObservations: 'Une observation hors infraction sur les espèces.',

          // Catches only — logbook discards are no longer merged here, they live in `discardedSpecies`.
          // HKE and BLI are the risk factor catches (MALOTRU's FAR has no catches, so no prefilled
          // zones); the DIS species NEP and BIB move to `discardedSpecies`.
          speciesOnboard: [
            {
              controlledWeight: null,
              declaredWeight: 235.6,
              faoZones: ['27.8.b'],
              nbFish: null,
              speciesCode: 'HKE',
              underSized: false
            },
            {
              controlledWeight: null,
              declaredWeight: 13.46,
              faoZones: ['27.8.b'],
              nbFish: null,
              speciesCode: 'BLI',
              underSized: false
            },
            {
              controlledWeight: 20,
              declaredWeight: 10,
              faoZones: ['27.8.b'],
              nbFish: null,
              presentationCodes: ['FIL'],
              speciesCode: 'COD',
              underSized: false,
              underSizedWeight: 5
            }
          ],

          speciesQuantitySeized: 6289.5,

          speciesSizeControlled: 'NO',

          speciesWeightControlled: 'YES',

          stowagePlanPresent: 'NOT_APPLICABLE',
          underSizedSeparateRecording: 'NO',
          underSizedSeparateStowage: 'YES',
          unitWithoutOmegaGauge: true,
          userTrigram: 'Marlin',
          vesselId: 2,
          vesselName: 'MALOTRU',
          weighingCertificateAndSystemsValid: null
        }
      },
      10
    )
      .its('response.statusCode')
      .should('eq', 201)

    cy.getDataCy('action-completion-status').contains('Les champs nécessaires aux statistiques sont complétés.')
    cy.getDataCy('action-all-fields-completed').should('exist')

    /*
      TODO add these remaining tests :
      assert.include(interception.request.body.actionDatetimeUtc, now.utcDateAsShortString)
      assert.isUndefined(interception.request.body.gearOnboard[0].control.controlledMeshMillimeters)
     */
  })

  it('Should fill the form for a vessel with logbook and prefill the gears, species, fao areas and segments fields', () => {
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA)

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    cy.intercept('POST', '/bff/v1/mission_actions', {
      body: {
        id: 2
      },
      statusCode: 201
    })
    cy.intercept('PUT', '/bff/v1/mission_actions/2', {
      body: {
        id: 2
      },
      statusCode: 201
    }).as('updateMissionAction')

    cy.intercept('GET', '/bff/v1/vessels/logbook/species-control-prefill*', { body: [], statusCode: 200 })

    // -------------------------------------------------------------------------
    // Form

    cy.get('input[placeholder="Rechercher un navire..."]').type('pheno')
    cy.contains('mark', 'PHENO').click()

    // Saisi par
    cy.fill('Saisi par', 'Gaumont')
    cy.wait(500)

    /// Complété par
    cy.fill('Complété par', 'Alice', { index: 1 })

    cy.wait(500)

    // -------------------------------------------------------------------------
    // Request

    cy.waitForLastRequest(
      '@updateMissionAction',
      {
        body: {
          actionType: 'SEA_CONTROL',
          completedBy: 'Alice',
          controlQualityComments: null,
          controlUnits: [],
          districtCode: 'AY',
          emitsAis: null,
          emitsVms: null,
          europeanFishingLicenceValid: null,
          externalReferenceNumber: 'DONTSINK',
          facade: null,
          faoAreas: ['27.8.b', '27.8.c'],
          flagState: 'FR',
          gangwayPresentAndCompliant: null,
          gearOnboard: [
            {
              comments: null,
              control: {
                controlledMeshMillimeters: null,
                declaredMeshMillimeters: 70,
                type: 'TRAWL'
              },
              gearCode: 'OTB',
              gearName: 'Chaluts de fond à panneaux',
              gearWasControlled: null
            }
          ],
          hasSomeGearsSeized: false,
          hasSomeSpeciesSeized: false,
          id: 2,
          infractions: [],
          internalReferenceNumber: 'FAK000999999',
          ircs: 'CALLME',
          latitude: 47.084,
          licencesAndLogbookObservations: null,
          licencesMatchActivity: null,
          logbookMatchesActivity: null,
          longitude: -3.872,
          missionId: 1,
          numberOfVesselsFlownOver: null,
          onboardWeighingPermit: null,
          otherComments: null,
          portLocode: null,
          propulsionEnginePowerControl: 'NOT_APPLICABLE',
          segments: [{ segment: 'SWW02', segmentName: 'SWW02' }],
          seizureAndDiversion: false,
          seizureAndDiversionComments: null,
          separateStowageOfPreservedSpecies: null,
          speciesObservations: null,
          speciesOnboard: [
            { controlledWeight: null, declaredWeight: 471.2, nbFish: null, speciesCode: 'HKE', underSized: false },
            { controlledWeight: null, declaredWeight: 13.46, nbFish: null, speciesCode: 'BLI', underSized: false }
          ],
          speciesSizeControlled: null,
          speciesWeightControlled: null,
          stowagePlanPresent: null,
          underSizedSeparateRecording: null,
          underSizedSeparateStowage: null,
          unitWithoutOmegaGauge: false,
          userTrigram: 'Gaumont',
          vesselId: 1,
          vesselName: 'PHENOMENE',
          weighingCertificateAndSystemsValid: null
        }
      },
      10
    )
      .its('response.statusCode')
      .should('eq', 201)
  })

  it('Should add, edit, remove and validate gears infractions as expected', () => {
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA)

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    // -------------------------------------------------------------------------
    // Form Validation

    cy.clickButton('Ajouter une infraction').wait(500)
    // This validation only run after the first submission attempt
    cy.clickButton('Valider l’infraction')

    cy.fill('Résultat de l’infraction', 'En attente')

    cy.fill('Résultat de l’infraction', 'Sans PV')

    cy.fill('Résultat de l’infraction', 'Avec PV')

    cy.fill('Type d’infraction et NATINF', ['27717'])

    // -------------------------------------------------------------------------
    // Add

    cy.fill('Observations sur l’infraction', "Une observation sur l'infraction")

    cy.clickButton('Valider l’infraction')

    cy.contains('Infraction - Mesures techniques et de conservation').should('exist')
    cy.contains('Avec PV').should('exist')
    cy.contains('Transbordement / NATINF 27717').should('exist')

    cy.contains("Une observation sur l'infraction").should('exist')

    // -------------------------------------------------------------------------
    // Edit

    cy.clickButton("Éditer l'infraction")

    cy.fill('Résultat de l’infraction', 'Sans PV')
    cy.fill('Type d’infraction et NATINF', ['2584'])
    cy.fill('Observations sur l’infraction', "Une autre observation sur l'infraction")

    cy.clickButton('Valider l’infraction')

    cy.contains('Infraction - Entrave au contrôle').should('exist')
    cy.contains('Sans PV').should('exist')
    cy.contains('Interférence / NATINF 2584').should('exist')
    cy.contains("Une autre observation sur l'infraction").should('exist')

    // -------------------------------------------------------------------------
    // Remove

    cy.clickButton("Supprimer l'infraction")

    cy.contains('Infraction 1').should('not.exist')
  })

  it('Should fill the mission zone from the last sea control added', () => {
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA)

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    const now = getUtcDateInMultipleFormats()
    cy.intercept('POST', '/api/v1/missions', {
      body: {
        id: 1
      },
      statusCode: 201
    }).as('createMission')

    cy.intercept('POST', '/api/v1/missions/1', {
      body: {
        id: 1
      },
      statusCode: 201
    }).as('updateMission')

    cy.intercept('POST', '/bff/v1/mission_actions', {
      body: {
        id: 1
      },
      statusCode: 201
    }).as('createMissionAction')

    cy.wait(500)

    // -------------------------------------------------------------------------
    // Form

    cy.wait(250)

    // A mission zone should be automatically added (because of the stubbed coordinates update when IS_CYPRESS LocalSorage key is "true")
    cy.get('.Component-Banner').contains('Une zone de mission a été modifiée à partir des contrôles de la mission')
    cy.get('*[data-cy="mission-main-form-location"]').should(
      'contain',
      'Actuellement, la zone de mission ' +
        'est automatiquement calculée selon le point ou la zone de la dernière action rapportée par l’unité.'
    )

    // Navire
    // TODO Handle Automplete in custom `cy.fill()` command once it's used via monitor-ui.
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    cy.get('input[placeholder="Rechercher un navire..."]').type('pheno').wait(250)
    cy.contains('mark', 'PHENO').click()

    // Date et heure du contrôle
    cy.fill('Date et heure du contrôle', now.utcDateTupleWithTime)

    // Saisi par
    cy.fill('Saisi par', 'Marlin')

    // We need to wait so the success toast will be hidden
    cy.wait(250)

    // Add another sea control
    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    // The mission zone should be automatically updated (because of the stubbed coordinates update when IS_CYPRESS LocalSorage key is "true")
    cy.get('.Component-Banner').contains('Une zone de mission a été modifiée à partir des contrôles de la mission')
    cy.get('*[data-cy="mission-main-form-location"]').should(
      'contain',
      'Actuellement, la zone de mission ' +
        'est automatiquement calculée selon le point ou la zone de la dernière action rapportée par l’unité.'
    )

    // Navire
    // TODO Handle Automplete in custom `cy.fill()` command once it's used via monitor-ui.
    // eslint-disable-next-line @typescript-eslint/no-unused-expressions
    cy.get('input[placeholder="Rechercher un navire..."]').type('FR263418260').wait(250)
    cy.contains('mark', 'FR263418260').click()

    // Date et heure du contrôle
    cy.fill('Date et heure du contrôle', now.utcDateTupleWithTime)

    // Saisi par
    cy.fill('Saisi par', 'Marlin')

    // -------------------------------------------------------------------------
    // Request

    cy.waitForLastRequest(
      '@updateMission',
      {
        body: {
          controlUnits: [
            {
              administration: 'DDTM',
              contact: null,
              id: 10499,
              isArchived: false,
              name: 'Cultures marines 56',
              resources: [
                {
                  id: 314,
                  name: 'Brezel - FAH 7185'
                }
              ]
            }
          ],
          geom: {
            type: 'MultiPolygon'
          },
          isGeometryComputedFromControls: true,
          isUnderJdp: true,
          missionSource: 'MONITORFISH',
          missionTypes: ['SEA']
        }
      },
      5
    ).then(interception => {
      expect(interception.response?.statusCode).to.equal(201)

      const [firstPolygon, ...otherPolygons] = interception.request.body.geom.coordinates
      expect(otherPolygons).to.have.length(0)

      // The circle is built from trigonometry, whose last digits shift between browser engine
      // versions, so coordinates are rounded to ~10 cm before being compared.
      const zoneCoordinates = firstPolygon[0].map(([longitude, latitude]) => [
        Number(longitude.toFixed(6)),
        Number(latitude.toFixed(6))
      ])

      expect(zoneCoordinates).to.deep.equal(EXPECTED_MISSION_ZONE_COORDINATES)
    })
  })

  it('Should remove the other control fields When the previous PAM control unit is modified', () => {
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA)

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    cy.intercept('POST', '/bff/v1/mission_actions', {
      body: {
        id: 2
      },
      statusCode: 201
    }).as('createMissionAction')
    cy.intercept('PUT', '/bff/v1/mission_actions/2', {
      body: {
        id: 2
      },
      statusCode: 201
    }).as('updateMissionAction')

    // -------------------------------------------------------------------------
    // Main Form

    // Add a PAM control unit
    cy.fill('Administration 1', undefined)
    cy.fill('Unité 1', 'PAM Jeanne Barret')

    // -------------------------------------------------------------------------
    // Form

    // Navire
    cy.get('input[placeholder="Rechercher un navire..."]').type('mal')
    cy.contains('mark', 'MAL').click().wait(500)
    cy.fill('Contrôle administratif', true)
    cy.fill('Respect du code de la navigation sur le plan d’eau', false)
    cy.fill('Gens de mer', true)
    cy.fill('Equipement de sécurité et respect des normes', false)

    cy.wait(500)

    cy.fill('Saisi par', 'Marlin')
    // The action becomes valid here: pause so it is created before the control unit changes,
    // otherwise the whole form is auto-saved as a single creation and never updated
    cy.wait(1200)

    // An action only auto-saves on its own form changes, so a unit edit sends no request to assert on
    cy.fill('Contact de l’unité 1', 'Tel. 06 88 65 66 66')
    cy.wait(1200)

    cy.get('input[name="isAdministrativeControl"]').should('be.checked')
    cy.get('input[name="isComplianceWithWaterRegulationsControl"]').should('not.be.checked')
    cy.get('input[name="isSeafarersControl"]').should('be.checked')
    cy.get('input[name="isSafetyEquipmentAndStandardsComplianceControl"]').should('not.be.checked')

    // Remove the PAM control unit
    cy.fill('Administration 1', undefined)
    cy.fill('Unité 1', 'Cultures marines 56')

    cy.get('legend')
      .filter(':contains("Autre(s) contrôle(s) effectué(s) par l’unité sur le navire")')
      .should('have.length', 0)

    // -------------------------------------------------------------------------
    // Request

    cy.waitForLastRequest(
      '@updateMissionAction',
      {
        body: {
          isAdministrativeControl: null,
          isComplianceWithWaterRegulationsControl: null,
          isSafetyEquipmentAndStandardsComplianceControl: null,
          isSeafarersControl: null
        }
      },
      5
    )
      .its('response.statusCode')
      .should('eq', 201)
  })

  it('Should add a PAM control unit and send the other control fields', () => {
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA)

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    cy.intercept('POST', '/bff/v1/mission_actions', {
      body: {
        id: 2
      },
      statusCode: 201
    }).as('createMissionAction')

    // -------------------------------------------------------------------------
    // Main Form

    cy.get('legend')
      .filter(':contains("Autre(s) contrôle(s) effectué(s) par l’unité sur le navire")')
      .should('have.length', 0)

    // Add a PAM control unit
    cy.fill('Administration 1', undefined)
    cy.fill('Unité 1', 'PAM Jeanne Barret')

    // -------------------------------------------------------------------------
    // Form

    // Navire
    cy.get('input[placeholder="Rechercher un navire..."]').type('mal')
    cy.contains('mark', 'MAL').click().wait(500)

    cy.get('legend')
      .filter(':contains("Autre(s) contrôle(s) effectué(s) par l’unité sur le navire")')
      .should('have.length', 1)
    cy.fill('Contrôle administratif', true)
    cy.fill('Respect du code de la navigation sur le plan d’eau', false)
    cy.fill('Gens de mer', true)
    cy.fill('Equipement de sécurité et respect des normes', false)

    cy.wait(500)

    cy.fill('Saisi par', 'Marlin')

    cy.wait(500)

    // -------------------------------------------------------------------------
    // Request

    cy.waitForLastRequest(
      '@createMissionAction',
      {
        body: {
          isAdministrativeControl: true,
          isComplianceWithWaterRegulationsControl: false,
          isSafetyEquipmentAndStandardsComplianceControl: false,
          isSeafarersControl: true
        }
      },
      5
    )
      .its('response.statusCode')
      .should('eq', 201)
  })

  it('Should update (PUT) a control right after creating a new control (and not create a new one with POST)', () => {
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA)

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    cy.intercept('POST', '/bff/v1/mission_actions').as('createMissionActionOne')
    // MALOTRU is flagless: with the INN area left unresolved, the hidden INN field must still be answered
    cy.intercept('GET', '/bff/v1/mission_actions/is-in-inn-area*', { statusCode: 500 })

    // -------------------------------------------------------------------------
    // Form

    // Navire
    cy.get('input[placeholder="Rechercher un navire..."]').type('mal')
    cy.contains('mark', 'MAL').click().wait(500)

    cy.wait(500)

    cy.fill('Saisi par', 'Marlin')

    cy.wait(500)

    // -------------------------------------------------------------------------
    // Request

    cy.wait('@createMissionActionOne').then(interception => {
      if (!interception.response) {
        assert.fail('`interception.response` is undefined.')
      }

      cy.wait(500)

      const newActionId = interception.response.body.id
      cy.intercept('PUT', `/bff/v1/mission_actions/${newActionId}`, {
        body: {
          id: 1
        },
        statusCode: 201
      }).as('updateMissionAction')

      cy.fill('Saisi par', 'Marlin CROSS')

      cy.waitForLastRequest('@updateMissionAction', { body: { isINNControl: false } }, 5)
    })
  })

  it('Should display the expected vessel details', () => {
    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    cy.intercept('GET', '/bff/v1/vessels/2').as('getVessel')

    // -------------------------------------------------------------------------
    // Form

    // Navire
    cy.get('input[placeholder="Rechercher un navire..."]').type('mal')
    cy.contains('mark', 'MAL').click().wait(500)

    cy.wait(500)

    cy.wait('@getVessel').then(() => {
      cy.contains('U_W0NTFINDME (CFR)').should('exist')
      cy.contains('TALK2ME (Mq. ext)').should('exist')
      cy.contains('QGDF (Call Sign)').should('exist')
      cy.contains('12.89m (Taille)').should('exist')
    })
  })

  it('Should show wire fields only for Chaluts and Sennes traînantes gears and send the expected data to the API', () => {
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA)

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    cy.get('input[placeholder="Rechercher un navire..."]').type('mal')
    cy.contains('mark', 'MAL').click().wait(500)

    cy.wait(500)

    cy.intercept('POST', '/bff/v1/mission_actions', {
      body: { id: 2 },
      statusCode: 201
    }).as('postMissionAction')

    cy.wait(500)

    // OTB (Chaluts category) is prefilled at index 0 — wire and mesh fields should be shown.
    cy.get('[id="gearOnboard[0].control.declaredAverageWireThicknessMillimeters"]').should('exist')
    cy.get('[name="gearOnboard[0].control.declaredWireType"]').should('exist')
    cy.get('[id="gearOnboard[0].control.declaredMeshMillimeters"]').should('exist')
    cy.get('[id="gearOnboard[0].control.controlledMeshMillimeters"]').should('exist')

    cy.fill('Engin contrôlé', 'Oui', { index: 0 })
    cy.fill("Marquage de l'engin conforme", 'Non', { index: 0 })
    cy.fill("Engin à l'eau", true, { index: 0 })
    cy.get('[name="gearOnboard[0].gearInWater"]').should('be.checked')
    cy.fill('Maillage déclaré', 60, { index: 0 })
    cy.fill('Epaisseur moy. de fil', 1.5)
    cy.fill('Type de fil', 'Simple')

    // Switching "Engin contrôlé" to "Non" auto-sets the gear marking compliance to N/A.
    // Wire fields are declared fields, so they remain enabled.
    cy.fill('Engin contrôlé', 'Non', { index: 0 })
    cy.get('[name="gearOnboard[0].gearMarkingIsCompliant"][value="NOT_APPLICABLE"]').should('be.checked')
    cy.get('[id="gearOnboard[0].control.declaredAverageWireThicknessMillimeters"]').should('not.be.disabled')
    cy.get('[name="gearOnboard[0].control.declaredWireType"]')
      .closest('.rs-picker')
      .should('not.have.class', 'rs-picker-disabled')

    // Switching back to "Oui" allows overriding the marking compliance
    cy.fill('Engin contrôlé', 'Oui', { index: 0 })
    cy.fill("Marquage de l'engin conforme", 'Non', { index: 0 })

    // Add an LLS gear (Lignes et hameçons category) — wire and mesh fields should NOT appear
    cy.fill('Ajouter un engin', 'LLS')
    cy.wait(250)
    cy.get('[id="gearOnboard[1].control.declaredAverageWireThicknessMillimeters"]').should('not.exist')
    cy.get('[name="gearOnboard[1].control.declaredWireType"]').should('not.exist')
    cy.get('[id="gearOnboard[1].control.declaredMeshMillimeters"]').should('not.exist')
    cy.get('[id="gearOnboard[1].control.controlledMeshMillimeters"]').should('not.exist')

    // LLS (Palangres category) is not a marking-not-applicable category, so the marking field is shown.
    cy.fill('Engin contrôlé', 'Oui', { index: 1 })
    cy.fill("Marquage de l'engin conforme", 'Oui', { index: 1 })

    cy.fill('Saisi par', 'Marlin')

    cy.waitForLastRequest(
      '@postMissionAction',
      {
        body: {
          gearOnboard: [
            {
              control: {
                controlledLengthMeters: null,
                declaredHooksCount: null,
                declaredLengthMeters: null,
                type: 'LINE'
              },
              gearCode: 'LLS',
              gearMarkingIsCompliant: 'YES',
              gearWasControlled: true
            },
            {
              control: {
                controlledMeshMillimeters: null,
                controlledMeshSquareMeshPanelMillimeters: null,
                declaredAverageWireThicknessMillimeters: 1.5,
                declaredMeshMillimeters: 60,
                declaredMeshSquareMeshPanelMillimeters: null,
                declaredWireType: 'SINGLE',
                type: 'TRAWL'
              },
              gearCode: 'OTB',
              gearInWater: true,
              gearMarkingIsCompliant: 'NO',
              gearWasControlled: true
            }
          ]
        }
      },
      5
    )
  })

  it(
    'Should not display e-ISR-specific fields when e-ISR feature flag is disabled',
    { expose: { FRONTEND_E_ISR_ENABLED: false } },
    () => {
      fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA)

      cy.clickButton('Ajouter')
      cy.clickButton('Ajouter un contrôle en mer')

      // Unit boarded field
      cy.contains('Accès au navire').should('not.exist')

      cy.contains('Echelle de coupée présente et conforme').should('not.exist')
      cy.contains('Licence de pêche européenne valide').should('not.exist')
      cy.contains('Plan d’arrimage présent et conforme').should('not.exist')
      cy.contains('Autorisation pour la pesée à bord').should('not.exist')
      cy.contains('Certificat de pesée présent et systèmes de pesée à bord valides').should('not.exist')

      cy.contains("Arrimage séparé des poissons n'ayant pas la taille requise").should('not.exist')
      cy.contains("Enregistrement séparé des poissons n'ayant pas la taille requise").should('not.exist')
    }
  )

  it('Should prefill speciesOnboard catches and the "Rejets" card from FAR and DIS logbook data', () => {
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA)

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    cy.intercept('POST', '/bff/v1/mission_actions', { body: { id: 2 }, statusCode: 201 }).as('postMissionAction3')

    // The prefill endpoint now returns catch entries (FAR metadata, no discardReason) merged into the
    // risk factor catches, and discard entries (one per species + nature) that feed the "Rejets" card.
    cy.intercept('GET', '/bff/v1/vessels/logbook/species-control-prefill*', {
      body: [
        // One entry per (species, presentation): the declared weight is the net weight computed from the FAR
        // weights and conversion factors.
        { declaredWeight: 300.5, faoZones: ['27.8.a', '27.8.b'], presentationCodes: ['WHL'], speciesCode: 'HKE' },
        { declaredWeight: 100, faoZones: ['27.8.a'], presentationCodes: ['GUT'], speciesCode: 'HKE' },
        { faoZones: ['27.8.c'], presentationCodes: ['WHL'], speciesCode: 'BLI' },
        { discardReason: 'DIS', faoZones: ['27.8.a', '27.8.b'], rejectedWeight: 50.0, speciesCode: 'HKE' },
        { discardReason: 'DIM', faoZones: ['27.8.c'], rejectedWeight: 5.0, speciesCode: 'BLI' }
      ],
      statusCode: 200
    })

    // -------------------------------------------------------------------------
    // Select vessel

    cy.get('input[placeholder="Rechercher un navire..."]').type('pheno')
    cy.contains('mark', 'PHENO').click()

    cy.wait(500)

    // -------------------------------------------------------------------------
    // Verify pre-filled values visible in the form

    // The discards are now displayed in the dedicated "Rejets" card (a flat table whose column headers are
    // "Espèce rejetée" / "Qté" / "Nature rejet" / "Zone"; the per-field labels only exist on row hover).
    cy.contains('Rejets').should('exist')
    cy.contains('Espèce rejetée').should('exist')
    cy.contains('Nature rejet').should('exist')

    // Verify the request body includes the split catches / discards
    cy.fill('Saisi par', 'Gaumont')
    cy.wait(500)

    cy.waitForLastRequest(
      '@postMissionAction3',
      {
        body: {
          discardedSpecies: [
            {
              discardReason: 'DIS',
              faoZones: ['27.8.a', '27.8.b'],
              rejectedWeight: 50.0,
              speciesCode: 'HKE'
            },
            {
              discardReason: 'DIM',
              faoZones: ['27.8.c'],
              rejectedWeight: 5.0,
              speciesCode: 'BLI'
            }
          ],
          speciesOnboard: [
            {
              // A species landed under two presentations takes one row per presentation, and the prefill net
              // declared weight overrides the risk factor live weight (471.2).
              declaredWeight: 300.5,
              faoZones: ['27.8.a', '27.8.b'],
              presentationCodes: ['WHL'],
              speciesCode: 'HKE'
            },
            {
              declaredWeight: 100,
              faoZones: ['27.8.a'],
              presentationCodes: ['GUT'],
              speciesCode: 'HKE'
            },
            {
              // No declared weight in the prefill: the risk factor weight is kept.
              declaredWeight: 13.46,
              faoZones: ['27.8.c'],
              presentationCodes: ['WHL'],
              speciesCode: 'BLI'
            }
          ]
        }
      },
      10
    )
      .its('response.statusCode')
      .should('eq', 201)
  })

  it('Should edit the sous-taille field without hovering and remove species / rejet lines through the confirmation modal', () => {
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA)

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')
    addSpeciesRow('Ajouter une espèce', 'species-onboard-row-0', 'COD')

    // The weight cells are real inputs at all times, hover or not: typing works on the row just picked,
    // and moving the cursor off the row keeps both the caret and the typed value (issue #5286). React
    // derives `onMouseLeave` from the native `mouseout` event (not `mouseleave`).
    cy.get('[id="speciesOnboard[0].underSizedWeight"]').type('5', { force: true })
    cy.get('[data-cy="species-onboard-row-0"]').trigger('mouseout', { force: true })
    cy.get('[id="speciesOnboard[0].underSizedWeight"]').should('have.focus').and('have.value', '5')

    // Add a second species, then remove it through the confirmation modal: cancelling keeps the row,
    // confirming deletes only the targeted row.
    addSpeciesRow('Ajouter une espèce', 'species-onboard-row-1', 'HKE')

    // ArrowDown/ArrowUp move focus to the same weight field on the row below/above. Row 1 is deliberately
    // left un-hovered, to prove ArrowDown reaches it on its own.
    cy.get('[data-cy="species-onboard-row-0"]').trigger('mouseover', { force: true })
    cy.get('[id="speciesOnboard[0].declaredWeight"]').type('12', { force: true })
    cy.get('[id="speciesOnboard[0].declaredWeight"]').type('{downarrow}', { force: true })
    cy.get('[id="speciesOnboard[1].declaredWeight"]').should('have.focus')
    cy.get('[id="speciesOnboard[1].declaredWeight"]').type('34', { force: true })
    cy.get('[id="speciesOnboard[1].declaredWeight"]').type('{uparrow}', { force: true })
    cy.get('[id="speciesOnboard[0].declaredWeight"]').should('have.focus').and('have.value', '12')
    cy.get('[data-cy="species-onboard-row-0"]').trigger('mouseout', { force: true })

    cy.get('[data-cy="species-onboard-row-1"]').find('[title="Retirer l\'espèce"]').click({ force: true })
    cy.contains('Suppression de l’espèce').should('be.visible')
    cy.contains('supprimer l’espèce ?').should('be.visible')
    cy.clickButton('Annuler')
    cy.get('[data-cy="species-onboard-row-1"]').should('exist')
    cy.get('[data-cy="species-onboard-row-1"]').find('[title="Retirer l\'espèce"]').click({ force: true })
    cy.clickButton('Confirmer la suppression')
    cy.get('[data-cy="species-onboard-row-1"]').should('not.exist')
    cy.get('[data-cy="species-onboard-row-0"]').should('exist')

    // Add two rejected-species rows via the in-table add row, then remove the second via its own row
    // delete button. Removing a row now also goes through the confirmation modal.
    cy.clickButton('Ajouter une espèce rejetée')
    cy.get('[data-cy="discarded-species-row-0"]').should('exist')
    cy.clickButton('Ajouter une espèce rejetée')
    cy.get('[data-cy="discarded-species-row-1"]').should('exist')
    cy.get('[data-cy="discarded-species-row-1"]').find('[title="Retirer le rejet"]').click({ force: true })
    cy.contains('Suppression du rejet').should('be.visible')
    cy.clickButton('Confirmer la suppression')
    cy.get('[data-cy="discarded-species-row-1"]').should('not.exist')
    cy.get('[data-cy="discarded-species-row-0"]').should('exist')
  })

  // Non-regression: an action is only auto-saved when its own form changes, so a control dated after
  // the mission end (invalid) was never persisted, and extending the mission end date past it — which
  // only triggers the main-form save — left the now-valid control unsaved until the user re-edited it.
  it('Should persist a control that becomes valid after extending the mission end date', () => {
    // Base form sets the mission end date to now + 7 days (auto-save stays enabled).
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA, false)
    // Main-form auto-save endpoint (extending the end date hits this).
    cy.intercept('POST', '/api/v1/missions/1', { body: { id: 1 }, statusCode: 201 }).as('updateMission')

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    cy.intercept('POST', '/bff/v1/mission_actions', { body: { id: 1 }, statusCode: 201 }).as('createControl')

    cy.fill('Navire inconnu', true)
    cy.fill('Nom du navire', 'Un navire')
    cy.fill('Nationalité', 'France')
    cy.fill('Ajouter un engin', 'MIS')
    cy.fill('Saisi par', 'Marlin')

    // The control is created with the default (current) date, which is within the mission range.
    cy.wait('@createControl').its('response.statusCode').should('eq', 201)

    // From here on, persisting the control means updating it.
    cy.intercept('PUT', '/bff/v1/mission_actions/1', { body: { id: 1 }, statusCode: 201 }).as('updateControl')

    // When the control date is moved after the mission end date → invalid, not persisted (error shown).
    const controlDate = getUtcDateInMultipleFormats(customDayjs().utc().add(14, 'day').toISOString())
    cy.fill('Date et heure du contrôle', controlDate.utcDateTupleWithTime)
    cy.wait(1000)
    cy.contains('La date du contrôle doit être antérieure à la date de fin de la mission.').should('exist')

    // When extending the mission end date past the control date — WITHOUT touching the control form again
    const newEndDate = getUtcDateInMultipleFormats(customDayjs().utc().add(21, 'day').toISOString())
    cy.fill('Fin de mission', newEndDate.utcDateTupleWithTime)
    cy.wait('@updateMission')

    // Then the now-valid control must be persisted without re-editing it.
    cy.wait('@updateControl', { timeout: 8000 })
      .its('request.body.actionDatetimeUtc')
      .should('contain', controlDate.utcDateAsStringWithoutMs.slice(0, 10))
  })

  it('Should display the shared groups and current trip reportings as tags under the vessel search', () => {
    fillSideWindowMissionFormBase(Mission.MissionTypeLabel.SEA)

    cy.clickButton('Ajouter')
    cy.clickButton('Ajouter un contrôle en mer')

    // Stub the auto-save so the control gets a deterministic id
    cy.intercept('POST', '/bff/v1/mission_actions', { body: { id: 1 }, statusCode: 201 }).as('createMissionAction')
    cy.intercept('PUT', '/bff/v1/mission_actions/1', { statusCode: 200 }).as('updateMissionAction')

    // -------------------------------------------------------------------------
    // Real data: QUEUE DE POISSON (vessel id 117) has an effective control priority level of 4 and is
    // not under charter, so it belongs to the shared "Segments P1" priority group. The endpoint is NOT
    // stubbed here: the tag is built from the real backend response.
    cy.intercept('GET', '/bff/v1/vessels/117').as('getRealControlledVessel')

    cy.get('input[placeholder="Rechercher un navire..."]').type('queue de poisson').wait(250)
    cy.getDataCy('VesselSearch-item').contains('QUEUE DE POISSON').click()

    cy.wait('@getRealControlledVessel')

    cy.getDataCy('mission-action-vessel-tags').should('exist')
    cy.get('[title="Groupe prioritaire du navire"]').should('contain', 'Segments P1')

    // -------------------------------------------------------------------------
    // Stubbed data: change the vessel and stub the response to deterministically cover all tag variants
    // (priority group, shared non-priority group and current trip reporting) with their tooltips.
    cy.intercept('GET', '/bff/v1/vessels/2', {
      body: {
        externalReferenceNumber: 'TALK2ME',
        flagState: 'FR',
        groups: [
          sharedGroup(101, 'Maintenance ERS à prévoir', '#1675f0', false),
          sharedGroup(102, 'Plan cétacés - Dolphinfree', '#e1000f', true)
        ],
        internalReferenceNumber: 'U_W0NTFINDME',
        ircs: 'QGDF',
        tripReportings: [
          {
            createdBy: 'dummy@test.gouv.fr',
            creationDate: '2024-01-01T00:00:00Z',
            flagState: 'FR',
            id: 4768,
            isArchived: false,
            isDeleted: false,
            isIUU: false,
            lastUpdateDate: '2024-01-01T00:00:00Z',
            reportingDate: '2024-01-01T00:00:00Z',
            type: 'INFRACTION_SUSPICION',
            value: {
              infractions: [],
              title: 'Chalutage 3 milles'
            }
          }
        ],
        vesselId: 2,
        vesselLength: 22,
        vesselName: 'MALOTRU'
      },
      statusCode: 200
    }).as('getStubbedControlledVessel')

    cy.get('[aria-label="Vider le champ"]').click()
    cy.get('input[placeholder="Rechercher un navire..."]').type('malot').wait(250)
    cy.contains('mark', 'MALOT').click()

    cy.wait('@getStubbedControlledVessel')

    cy.getDataCy('mission-action-vessel-tags').should('exist')
    cy.get('[title="Groupe prioritaire du navire"]').should('contain', 'Plan cétacés - Dolphinfree')
    cy.get('[title="Groupe du navire"]').should('contain', 'Maintenance ERS à prévoir')
    cy.get('[title="Suspicion d\'infraction en cours sur la marée"]').should('contain', 'Chalutage 3 milles')

    // Filling a required field makes the control valid, triggering the initial auto-save (POST) that
    // must carry the snapshot displayed above.
    cy.fill('Saisi par', 'LTH')

    cy.waitForLastRequest(
      '@createMissionAction',
      {
        body: {
          tripReportings: [{ id: 4768, threats: [], title: 'Chalutage 3 milles', type: 'INFRACTION_SUSPICION' }],
          vesselGroups: [
            { id: 101, isPriorityGroup: false, name: 'Maintenance ERS à prévoir' },
            { id: 102, isPriorityGroup: true, name: 'Plan cétacés - Dolphinfree' }
          ]
        }
      },
      5
    )
  })
})
