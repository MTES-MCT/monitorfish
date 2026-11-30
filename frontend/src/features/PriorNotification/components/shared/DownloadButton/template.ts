import { THEME } from '@mtes-mct/monitor-ui'

import type { TemplateData } from './types'

export const generateHTML = (data: TemplateData) => `
<!DOCTYPE html><html lang="fr">
  <head>
    <meta charset="UTF-8">
  </head>
  <body>
    <header>
      <h1>
        <p>PREAVIS - ${data.purpose}${data.isZero ? ' (préavis zéro)' : ''}</p>
        <p>
        ${data.vesselName}
        <img id="state_flag_icon" src="${data.flagStateFilePath}" />
        </p>
      </h1>
      <ul id="vessel_ids_list">
        <li>CFR - ${data.internalReferenceNumber}</li>
        <li>Marquage ext. - ${data.externalReferenceNumber}</li>
        <li>IMO - ${data.imo}</li>
        <li>Call Sign - ${data.ircs}</li>
      </ul>
    </header>
    <main>
      <section>
        <h2>INFOS DU PRÉAVIS</h2>
        <hr/>
        <table>
          <tr>
            <td class="data-label">Préavis envoyé</td>
            <td><strong>${data.reportDateTime}</strong></td>
          </tr>
          <tr>
            <td class="data-label">Arrivée estimée</td>
            <td><strong>${data.predictedArrivalDatetimeUtc}</strong></td>
          </tr>${
            data.isLanding
              ? `
          <tr>
            <td class="data-label">Débarque prévue</td>
            <td><strong>${data.predictedLandingDatetimeUtc}</strong></td>
          </tr>`
              : ''
          }
          <tr>
            <td class="data-label"></td>
            <td></td>
          </tr>
          <tr>
            <td class="data-label">Port ${data.isLanding ? 'de débarque' : "d'arrivée"}</td>
            <td><strong>${data.portName} (${data.port})</strong></td>
          </tr>
          <tr>
            <td class="data-label">Décision CNSP</td>
            <td>
            ${data.portEntranceAuthorization}${
              data.isLanding
                ? `
            ${data.portLandingAuthorization}`
                : ''
            }
            <p class="legal-basis">Au titre du règlement (CE) n° 1005/2008 du Conseil du 29 septembre 2008</p>
            </td>
          </tr>
        </table>${
          data.hasAuthorization
            ? `
        <p class="notice">
          L'autorisation délivrée par le CNSP vaut exclusivement au regard des exigences réglementaires applicables à l'activité de pêche et ne saurait constituer une autorisation d'accès au port. L'admission du navire dans l'enceinte portuaire est subordonnée à l'obtention de l'autorisation expresse de la capitainerie.
        </p>`
            : ''
        }
      </section>
      <section>
        <h2>ACTIVITÉ DU NAVIRE</h2>
        <hr/>
        <table>
          <tr><td class="data-label">Engin(s) utilisé(s)</td><td><strong>${data.gearDetails}</strong></td></tr>
        </table>
        <p class="data-label">Espèces à bord par zone de pêche <em>(tous les poids sont vifs)</em> :</p>
        <table border="1" class="dataframe">
          <thead>
            <tr style="text-align: left;">
              <th>Espèces</th>
              <th>Zones de pêche</th>
              <th>Qtés (kg)</th>
              <th>Nb</th>
            </tr>
          </thead>
          <tbody>${data.catchDetails}</tbody>
        </table>
      </section>
    </main>
    <footer>
      <hr/>
      <p><strong>Centre National de Surveillance des Pêches</strong></p>
      <p>40 avenue Louis Bougo</p>
      <p>56410 Étel</p>
      <p>(0)2 97 29 34 27</p>
      <table id="logos">
        <tr>
          <td>
            <img id="logo_cnsp" src="logo_cnsp.jpg" alt="Logo CNSP"/>
          </td>
          <td>
            <img id="logo_se_mer" src="logo_se_mer.jpg" alt="Logo Secretariat d'Etat chargé de la Mer et de la Biodiversité"/>
          </td>
        </tr>
      </table>
    </footer>
  </body>
</html>`

export const HTML_STYLE = `
@page {
    margin: 0;
    size: 15.75cm 22.275cm;
}

:root {
    --white: ${THEME.color.white};
    --gainsboro: ${THEME.color.gainsboro};
    --light-gray: ${THEME.color.lightGray};
    --cadet-grey: ${THEME.color.cadetGray};
    --slate-gray: ${THEME.color.slateGray};
    --gunmetal: ${THEME.color.gunMetal};
    --maximum-red-15: ${THEME.color.maximumRed15};
    --grullo: ${THEME.color.grullo};
    --copper-red: ${THEME.color.copperRed};
    --chinese-red: ${THEME.color.chineseRed};
    --maximum-red: ${THEME.color.maximumRed};
    --medium-sea-green: ${THEME.color.mediumSeaGreen};
}

html {
    margin: 0;
    padding: 0px;
    font: 11px sans-serif;
    line-height: 15px;
    color: var(--gunmetal);
}

body {
    margin: 0 auto;
    -webkit-print-color-adjust:exact !important;
    print-color-adjust:exact !important;
}


body > * {
    padding: 0 0px 0 0px;
}

header {
    padding-top: 40px;
    padding-bottom: 25px;
    padding-right: 64px;
    padding-left: 64px;
    background-color: var(--light-gray);
    font-size: 10px;
    line-height: 14px;
}

header > p {
    margin: 0;
}

h1 {
    margin-top: 0px;
    margin-bottom: 8px;
    font-size: 15px;
    line-height: 21px;
    text-transform: uppercase;
}

h1 > p {
    margin: 0;
}

ul {
    margin-top: 0;
    padding-right: 16px;
}

#state_flag_icon {
    margin-left: 5px;
    height: 14px;
    width: 15px;
    height: 10px;
}

#vessel_length {
    font-style: italic;
}

.cadet-grey {
    background-color: var(--cadet-grey);
}

.grullo {
    background-color: var(--grullo);
}

.copper-red {
    background-color: var(--copper-red);
}

.chinese-red {
    background-color: var(--chinese-red);
}


#vessel_ids_list {
    padding: 0;
    margin-bottom: 0;
}

#vessel_ids_list > li {
    display:inline-block;
    font-style: italic;
    list-style-type: none;
    margin-right: 15px;
}

main {
    margin-bottom: 39px;
    padding-right: 64px;
    padding-left: 64px;
}

h2 {
    margin-top: 24px;
    margin-bottom: 8px;
    font-size: 11px;
}

hr {
    border: 1px solid;
    color: var(--light-gray);
}

.data-label {
    color: var(--slate-gray);
    padding-right: 16px;
    vertical-align: top;
}

.infractions-details {
    font-weight: bold;
    margin: 0;
}

.infraction-count {
    color: var(--maximum-red);
}

.authorized {
    color: var(--medium-sea-green);
}

.unauthorized {
    color: var(--maximum-red);
}

.legal-basis {
    margin: 2px 0 0 0;
    color: var(--slate-gray);
    font-style: italic;
}

.notice {
    margin: 12px 0 0 0;
    padding: 8px 12px;
    border-left: 3px solid var(--maximum-red);
    background-color: var(--maximum-red-15);
    line-height: 14px;
    text-align: justify;
}

tr {
    text-align: left;
}


.dataframe {
    line-height: 22px;
    border-color: var(--light-gray);
}

.dataframe, .dataframe th, .dataframe td {
    border: 1px solid;
    border-collapse: collapse;
    border-color: var(--light-gray);
    padding-left: 8px;
}

.dataframe th {
    background-color: var(--gainsboro);
    font-weight: normal;
}

.dataframe tr {
    font-weight: bold;
}

.dataframe th:nth-child(1) {
    width: 184px;
}

.dataframe th:nth-child(2) {
    width: 184px;
}

.dataframe th:nth-child(3) {
    width: 64px;
}

.dataframe th:nth-child(4) {
    width: 39px;
}

footer {
    color: var(--slate-gray);
    line-height: 11x;
    padding-right: 64px;
    padding-left: 64px;
}

footer > p {
    margin: 0;
}

#logos {
    margin-top: 16px;
}

#logo_cnsp {
    width: 80px;
}
#logo_se_mer {
    margin-left: 16px;
    width: 126.86px;
}
`
