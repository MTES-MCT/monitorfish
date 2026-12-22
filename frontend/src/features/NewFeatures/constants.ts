import { dummyNewFeatures } from '@features/NewFeatures/__tests__/__mocks__/dummyNewFeatures'
import { isCypress } from '@utils/isCypress'

import type { MonitorFishFeature } from '@features/NewFeatures/types'

export const NEW_FEATURES: Array<MonitorFishFeature> = isCypress()
  ? dummyNewFeatures
  : [
      {
        date: '2026-12-22',
        description: `Dans les formulaires de contrôle, les champs de mesure des engins s'adaptent désormais à la catégorie de l'engin sélectionné :

- **Chaluts et sennes traînantes** : maillage déclaré et mesuré, maillage PMC, épaisseur et type de fil (lorsque l'e-ISR est activé) ; pour les chaluts à panneaux (OTT), les mesures sont saisies séparément pour bâbord et tribord,
- **Filets et gangui** : maillage, longueur et hauteur de chute,
- **Lignes et palangres** : longueur et nombre d'hameçons,
- **Pièges et casiers** : nombre de casiers déclarés et contrôlés,
- **Dragues** : diamètre des anneaux, écartement des dents, nombre de bâtons et nombre de dragues.

La case **« Engin à l'eau »** est également disponible pour chaque engin, et les valeurs manquantes ou invalides sont signalées directement dans le formulaire.`,
        for: 'CNSP',
        title: `CR de contrôle – Mesures des engins adaptées à chaque catégorie`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-12-16',
        description: `Les unités peuvent désormais **clôturer leurs contrôles** depuis RapportNav. Dans MonitorFish, un contrôle clôturé :

- est signalé par un **cadenas vert** dans la liste des actions de la mission, et par la date de clôture en haut du formulaire,
- reste consultable, mais **n'est plus modifiable** et ne peut être ni dupliqué, ni supprimé,
- empêche la **suppression de la mission** qui le contient.

Pour corriger un contrôle clôturé, contactez directement l'unité par téléphone ou mail : elle pourra le rouvrir.`,
        for: 'CNSP',
        title: `CR de contrôle – Clôture des contrôles par les unités`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2026-12-10',
        description: `Suite aux retours sur la co-saisie des CR de contrôle à la débarque (M3) :

- Le champ « Journal de pêche ouvert avant le contrôle » devient **« Marée ouverte avant le contrôle dans le journal de pêche »**,
- Une section **« Navire dérogatoire à la pesée »** remplace « Autorisation pour la pesée à bord » : le type de dérogation (pesée à bord ou pesée après transport) affiche les champs correspondants (certificat de pesée, dérogation valide, destination de la marchandise),
- Le champ « Suivi des opérations de pesée par les inspecteurs » est intégré au menu **« Moyen de contrôle du poids des espèces »** (décompte des caisses, échantillonnage, suivi des opérations de pesée), affiché lorsque le poids des espèces est vérifié,
- Le tableau des espèces comporte désormais **une ligne par présentation** : le pré-remplissage depuis le journal de pêche crée une ligne par espèce et par présentation.`,
        for: 'CNSP',
        title: `CR de contrôle – Dérogation à la pesée et une ligne par présentation (M3)`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-11-27',
        description: `Vous pouvez désormais **afficher les positions des navires à une date passée** (VMS, et AIS sur le dernier mois), avec le bouton « horloge » du menu de droite de la carte.

Les pistes et les JPE des navires sélectionnés sont alors ceux de cette date.

Astuces : les flèches ← et → du clavier reculent ou avancent d'une heure (d'un jour avec Maj), et l'URL de la page contient la date rejouée, pour la partager.`,
        for: 'ALL',
        title: `Carte – Rejeu des positions des navires`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2026-11-24',
        description: `Les types de préavis ont été mis à jour selon l'arrêté du 3 juillet 2026.

**Délai selon la durée de marée** (navires de 12 m et plus avec captures à bord) :

- **MEMN** : Marée ≥ 96h → 4h, Marée < 96h → 2h
- **NAMO** et **SA** : Marée ≥ 96h → 4h, Marée 24-96h → 3h, Marée < 24h → 1h
- **MED** : Marée ≥ 24h → 4h, Marée < 24h → 1h
- **Corse** : « Préavis Corse » → 4h

**Nouveaux types** :

- « Préavis sans capture » : navires de 12 m et plus sans capture à bord → 30 min
- « Préavis NAMO - coquille Saint-Jacques navires 22-29-35 » → 30 min
- « Préavis ports désignés anchois » : à partir de 1 t en 27.7.e, 27.7.h et 27.8
- « Préavis 0 » : captures déclarées à 0 kg → 30 min (désormais sélectionnable dans le filtre comme les autres types)

**Affichage** :

- La colonne et le filtre « Types de préavis » sont renommés **« Critères réglementaires »**
- Liste : la durée de marée est affichée en tag, et la durée calculée est indiquée dans le détail de chaque ligne
- Fiche du préavis : tous les types attribués sont affichés en tag`,
        for: 'ALL',
        title: `Préavis – Mise à jour des types de préavis (arrêté du 3 juillet 2026)`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-11-23',
        description: `Le filtre par zone de la recherche des zones réglementaires est désormais directement visible sous le champ de recherche : cliquez sur « Définir une zone de recherche sur la carte », puis tracez un rectangle sur la carte pour n'afficher que les zones réglementaires qui l'intersectent.`,
        for: 'ALL',
        title: `Zones réglementaires – Filtre par zone plus visible`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-11-19',
        description: `Les photos des navires sont de retour dans l'onglet « Résumé » de la fiche navire. Elles proviennent désormais d'[Open Vessel Photos](https://openvesselphotos.org/fr), une photothèque ouverte de navires sous licence libre, et sont affichées avec leurs crédits.

Si un navire n'a pas encore de photo, le bouton « Ajouter une photo du navire » vous redirige vers le formulaire d'Open Vessel Photos, avec le CFR et le MMSI du navire déjà renseignés. La fiche navire indique ensuite que votre photo est en attente de vérification, et vous êtes notifié·e dans MonitorFish dès qu'elle est acceptée.`,
        for: 'ALL',
        title: `Fiche navire – Retour des photos des navires`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2026-10-21',
        description: `L'export CSV de la liste des signalements contient désormais la **position** des signalements (colonnes « Latitude » et « Longitude »), lorsqu'elle a été renseignée.

Les coordonnées sont exportées dans le format choisi dans les paramètres de la carte (DMS, DMD ou DD).`,
        for: 'CNSP',
        title: `Signalements – Ajout des positions dans l'export CSV`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-10-20',
        description: `L'onglet « Contrôles » de la fiche navire affiche désormais les **contrôles croisés** saisis dans RapportNav.

Les contrôles croisés clôturés sont listés avec les autres contrôles de l'année, avec leur unité, leur origine, leurs infractions (avec ou sans PV) et leurs observations.`,
        for: 'ALL',
        title: `Fiche navire – Affichage des contrôles croisés`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2026-10-20',
        description: `Vous pouvez désormais télécharger les préavis sélectionnés dans la liste au format CSV (bouton de téléchargement au-dessus du tableau), pour les exploiter et les filtrer dans un tableur (Excel, LibreOffice).

Une ligne par préavis, avec notamment : pavillon et identifiants du navire, port, dates (UTC), raison, types, segments, engins, zones FAO, espèces, détail des captures et poids total (kg), note de risque et nombre de signalements.`,
        for: 'ALL',
        title: `Préavis – Export CSV des préavis`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2026-10-12',
        description: `Les photos des navires affichées dans la fiche navire provenaient de MarineTraffic, qui ne les met plus à disposition gratuitement. Elles ont donc été retirées de la fiche navire en attendant de trouver une solution alternative.`,
        for: 'ALL',
        title: `Fiche navire – Retrait des photos des navires`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-10-06',
        description: `Vous pouvez désormais ajouter une pièce jointe à vos messages envoyés via le tchat. L'équipe MonitorFish vous répondra par e-mail.`,
        for: 'ALL',
        title: `Bouton « Nous contacter »`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2026-10-06',
        description: `- La liste des signalements affiche désormais aussi les **signalements archivés** (notamment les signalements INN),
- Les colonnes ont été harmonisées avec le formulaire : « Date début » (date exacte), « Source », « Type et statut » (avec pastille) et tag **INN** ; la colonne « DML concernée » est retirée.`,
        for: 'CNSP',
        title: `Signalements – Affichage des signalements archivés dans la liste`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-10-05',
        description: `La zone de l'alerte de chalutage dans les 3 milles nautiques exclut désormais les zones de dérogation : les navires qui y pêchent ne déclenchent plus d'alerte.`,
        for: 'CNSP',
        title: `Alerte chalutage dans les 3 milles – Prise en compte des dérogations`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-10-05',
        description: `- Une infobulle sur le texte « N champs nécessaires aux statistiques à compléter » liste les champs manquants, dans l'ordre du formulaire,
- Un clic sur ce texte fait défiler le formulaire jusqu'au premier champ manquant et le met en évidence,
- Les erreurs sont mieux signalées dans les tableaux des espèces.`,
        for: 'CNSP',
        title: `CR de contrôle – Identification des champs manquants`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-09-29',
        description: `L'organisation de vos couches (zones réglementaires, zones administratives et fond de carte : affichage, masquage, épinglage) est désormais rattachée à votre compte utilisateur, et donc retrouvée depuis toute session, sur tout ordinateur.`,
        for: 'ALL',
        title: `Sauvegarde de l'organisation des couches`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-09-08',
        description: `La sauvegarde de vos navires suivis a été améliorée : ils sont désormais rattachés à votre compte utilisateur et donc accessibles depuis toute session, sur tout ordinateur.`,
        for: 'ALL',
        title: `Sauvegarde des navires suivis`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-07-22',
        description: `Le tableau de saisie des espèces contrôlées (formulaires M1/M3) a été amélioré :

- **Navigation au clavier** : les flèches ↑/↓ dans un champ de poids déplacent le focus vers la même colonne de la ligne au-dessus ou en-dessous,
- **Clic pour éditer** : un simple clic sur une ligne affiche directement ses champs de saisie, sans nécessiter un second clic.`,
        for: 'CNSP',
        title: `Amélioration du tableau des espèces contrôlées`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-07-22',
        description: `- L'export CSV d'un groupe de navires n'exporte désormais que les navires sélectionnés (et non plus l'ensemble du groupe),
- Les couleurs rouge et jaune sont désormais réservées aux groupes prioritaires P1/P2 et ne sont plus proposées dans le sélecteur de couleur des groupes.`,
        for: 'ALL',
        title: `Corrections de l'export CSV et de l'affichage des groupes de navires`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-07-17',
        description: `Les navires sous charte sont désormais pris en compte dans le calcul automatique des groupes prioritaires P1 et P2.
Le segment habituel est retiré du calcul.`,
        for: 'CNSP',
        title: `Mise-à-jour du calcul des groupes prioritaires`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-07-15',
        description: `Suite aux retours du CNSP sur la refonte des formulaires de contrôle en mer (M1) et à la débarque (M3) :

- Le champ **"Poids des espèces vérifiés"** est masqué pour les contrôles à la débarque, le sujet de la pesée n'étant pas encore stabilisé,
- Le champ **"Méthode de contrôle du poids"** est masqué.`,
        for: 'CNSP',
        title: `CR de contrôle – Ajustements des formulaires M1 et M3 suite aux retours du CNSP`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-07-07',
        description: `Sous la recherche du navire dans les CR de contrôle (mer, terre, air), le navire sélectionné affiche désormais :

- les **groupes** auxquels il appartient (icône cible pour les groupes prioritaires, pastille de couleur pour les autres),
- les **signalements** ouverts pendant la marée en cours,

avec une infobulle au survol de chaque étiquette.`,
        for: 'CNSP',
        title: `Affichage des groupes et signalements du navire dans le CR de contrôle`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2026-06-24',
        description: `Le formulaire des comptes rendus de contrôle (CR) en mer et à la débarque a été retravaillé pour gagner en lisibilité et préparer l'arrivée de e-ISR (**non encore activée**).

**Saisie des espèces sous forme de tableau**

Les espèces contrôlées sont désormais saisies dans un tableau, plus compact et plus lisible. L'ajout, la modification et la suppression d'une espèce se font directement depuis ce tableau.

**Préparation de l'e-ISR (à venir)**

En vue de l'e-ISR, le formulaire intègre de nouveaux champs (déploiement de l'échelle de coupée, présentation et zone de capture par espèce…), qui ne seront visibles qu'une fois la fonctionnalité activée pour les unités concernées pendant la période de test.`,
        for: 'CNSP',
        title: `CR de contrôle – Refonte des contrôles en mer et à la débarque`,
        type: 'IMPROVEMENT'
      },
      /**
       * TODO Dé-commenter ce bloc lorsque FRONTEND_AIS_VESSELS_ENABLED = 'true'
       */
      /*
      {
        date: '2026-05-19',
        description: `Les navires AIS sont désormais affichés sur la carte.

**Affichage sur la carte**

Le bouton **AIS** de la carte permet d'afficher ou de masquer les navires AIS. Les navires dont la dernière position date de plus de **3 heures** sont affichés avec une opacité réduite.

**Recherche d'un navire sous AIS**

Les navires sous AIS peuvent être recherchés depuis la barre de recherche habituelle, comme pour les navires sous VMS. La recherche n'est disponible que lorsque l'affichage AIS est activé.

**Trace d'un navire sous AIS**

Un clic sur un navire sous AIS affiche sa trace sur la carte. La profondeur de trace par défaut est de **12 heures**, modifiable depuis l'onglet "Paramétrer la longueur par défaut des pistes" situé à droite de la carte.

**Navires VMS avec positions AIS**

Pour les navires VMS émettant également en AIS, les positions AIS sont automatiquement fusionnées à leur trace, sur les **12 dernières heures** quelle que soit la profondeur de trace VMS sélectionnée.

**Historique des positions**

L'historique des positions AIS est conservé sur une profondeur maximale d'**1 mois**.`,
        for: 'ALL',
        title: 'Affichage des navires AIS sur la carte',
        type: 'NEW_FEATURE'
      },
       */
      {
        date: '2026-06-24',
        description: `Les navires appartenant à des segments prioritaires à contrôler en mer sont désormais automatiquement regroupés en deux groupes prioritaires, selon l'avancée des objectifs PIRC et la saisonnalité :

- **Segments P1** : Navires appartenant à des segments aux objectifs non atteints et donc la priorité est élevée selon la note d'impact et/ou la saisonnalité,
- **Segments P2** : Navires appartenant à des segments aux objectifs non atteints et dont la priorité est moindre.

Ces groupes prioritaires sont repérables sur la carte et dans la liste des groupes grâce à une icône de cible et à des couleurs dédiées.`,
        for: 'ALL',
        title: 'Groupes prioritaires P1 et P2',
        type: 'NEW_FEATURE'
      },
      {
        date: '2026-06-24',
        description: `Il est désormais possible d'enregistrer une infraction dont le résultat est **"en attente"**, y compris une fois la mission terminée.

Le champ reste affiché en rouge pour signaler qu'il reste à compléter.`,
        for: 'CNSP',
        title: `Enregistrement d'une infraction en attente`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-06-23',
        description: `Les préavis manuels sont désormais affichés dans la marée du navire, aux côtés des messages du journal de pêche électronique (JPE).

Cela permet de retrouver les préavis invalidés et modifiés manuellement par le CNSP au sein d'une même marée.`,
        for: 'ALL',
        title: 'Affichage des préavis manuels dans la marée du navire',
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-04-03',
        description: `Les navires dont la dernière position remonte à plus de **3 heures** sont désormais affichés avec une opacité réduite sur la carte.

De plus, l'affichage des navires en fonction de la dernière position VMS se fait maintenant directement depuis la Liste des navires, avec une valeur par défaut de **3 dernières heures**.`,
        for: 'ALL',
        title: `Réglage de l'affichage des positions des navires`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-03-23',
        description: `
La couche de la ZEE France (version SHOM) est désormais disponible dans les zones administratives sous le nom "Zones ZEE FR SHOM / façades".

Vous trouverez également un découpage des façades.
`,
        for: 'ALL',
        title: 'Ajout de la couche Zones ZEE FR SHOM / façades',
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-03-23',
        description: `La couche des ZEEs a été mise à jour vers la version 2026.`,
        for: 'ALL',
        title: 'Mise à jour de la couche Zones ZEE monde',
        type: 'IMPROVEMENT'
      },
      {
        date: '2026-03-19',
        description: `Il est désormais possible de créer un signalement INN directement depuis le formulaire sur la carte.

Vous pouvez :
- **saisir** un nouveau signalement INN depuis la carte,
- **renseigner** les informations du signalement dans le formulaire dédié.

⚠️  Ce formulaire est strictement réservé aux signalements INN, tout autre signalement doit être renseigné directement dans l'onglet "Signalement" de la fiche navire.
`,
        for: 'CNSP',
        title: `Création d'un signalement INN depuis la carte`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2026-03-10',
        description: `Les signalements sont désormais affichés sur la carte.

Vous pouvez :
- **filtrer** les signalements par type, statut et période,
- **cliquer** sur une icône pour afficher le détail du signalement.

Les points d'intérêts se retrouvent maintenant en-dessous de l'outil de mesure.`,
        for: 'CNSP',
        title: `Affichage des signalements sur la carte`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2025-12-17',
        description: `Les infractions (codes NATINF) sont désormais catégorisées selon leur famille et leur type dans les comptes rendus de contrôles à partir de l'année 2026.

Cette catégorisation s'articule autour de **7 familles principales** :
- **Activités INN**,
- **Entrave au contrôle**,
- **Mesures techniques et de conservation**,
- **Obligation de débarquement**,
- **Obligations déclaratives**,
- **Filière**,
- **Sécurité**,
- **Gens de mer**,
- **TAAF**.

Cette nouvelle classification permet d'affiner la définition des infractions, et facilite donc leur analyse.

Exemple:
Différentes familles et types viennent préciser le **NATINF 27689** :


1. **Obligation de débarquement**
- BMS (JPE)
- DIS/DIM (JPE)

2. **Obligations déclaratives**
- Certification capture
- COE/COX
- DEP
- Engin/maillage (JPE)
- EOF
- FAR (JPE)
- JPE non fonctionnel/absent
- LAN (JPE)
- Marge de tolérance
- LSC (JPE)
- RTP

Les catégories s'affichent dans les détails des contrôles et lors de la saisie d'infractions.`,
        for: 'ALL',
        title: `Ajout de la catégorisation des infractions (NATINF)`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2025-12-11',
        description: `Un nouveau champ **"Modalités de contact"** a été ajouté dans l'onglet "Identité" de la fiche navire.

Cette fonctionnalité facilite la communication avec les navires, en permettant aux équipes opérationnelles de savoir immédiatement quel numéro appeler.`,
        for: 'ALL',
        title: `Ajout des modalités de contact dans la fiche navire`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2025-10-14',
        description: `Vous pouvez désormais créer des alertes paramétrables dans l'onglet "Gestion des alertes" situé dans le menu "Alertes" de la deuxième fenêtre.

Les critères des alertes sont, dans un premier temps :
- Navires,
- Organisations de producteurs,
- Départements et quartiers,
- Nationalités,
- Zones administratives et réglementaires.

La liste vous permet de visualiser les critères de déclenchement des alertes fixes et paramétrables.

⚠️  Toute modification ou suppression affectera tous les utilisateurs du CNSP.
`,
        for: 'CNSP',
        title: `Ajout des alertes paramétrables`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2025-10-14',
        description: `Le filtre "Port de débarque" prends également en comptes les préavis de débarquement émis par les navires ne disposant pas de JPE.

Cela permet de suivre le retour au port des navires soumis au préavis de débarquement.`,
        for: 'ALL',
        title: `Ajout des préavis manuels dans le filte "Port de débarque" de la liste des navires`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2025-09-05',
        description: `Le filtre "Dernier contrôle" de la liste des navires a été remplacé par deux filtres :
- Dernier contrôle à quai,
- Dernier contrôle en mer.

Cela permet d'affiner le ciblage d'un navire avec son dernier contrôle.

Si vous aviez créé des groupes de navires dynamiques avec ce critère, les deux filtres "Dernier contrôle à quai" et "Dernier contrôle en mer" prennent l'ancienne valeur.
`,
        for: 'ALL',
        title: `Amélioration du filtre "Dernier contrôle" de la liste des navires`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2025-08-27',
        description: `La création d'un groupe de navires fixe est simplifiée, le nom du navire et son pavillon ne sont plus requis.
Vous pouvez désormais créer une liste CSV seulement avec :
- CFR (optionel)
- Call Sign (optionel)
- Marquage externe (optionel)

⚠️  Au moins un identifiant parmis les trois est nécessaire, mais le CFR est le plus précis pour identifier un navire.`,
        for: 'ALL',
        title: `Simplification de la création des groupes fixes depuis une liste (CSV)`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2025-08-26',
        description: `Vous pouvez désormais filtrer les navires par **port de débarque**.

Lorsqu’un navire a transmis un **préavis de débarquement** (message JPE PNO) encore actif, il apparaîtra dans les résultats si ce filtre est appliqué. Ce filtre peut également être utilisé dans les groupes de navires.

Cette fonctionnalité permet de visualiser directement sur la cartographie les navires en approche d’un port, afin de mieux planifier les contrôles à la débarque.
`,
        for: 'ALL',
        title: `Ajout du filtre "Port de débarque" dans la liste des navires et les groupes`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2025-07-23',
        description: `Vous pouvez retrouver l'identité du patron dans les coordonnées en bas de la fiche "Identité" de la fiche navire.

Ces coordonnées sont récupérées à partir des messages du journal de pêche électronique (JPE).
`,
        for: 'ALL',
        title: `Affichage de l'identité du patron dans l'onglet "Identité" de la fiche navire`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2025-07-23',
        description: `Il est désormais possible de créer des groupes de navires avec une **date de début**.
Cela permet par exemple de constituer un groupe de navire en avance d'un suivi réglementaire limité dans le temps (ex. fermeture spatio-temporelle).`,
        for: 'ALL',
        title: `Ajout de la date de début de validité dans les groupes de navires`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2025-07-23',
        description: `Le type de transmission des messages JPE est maintenant affiché dans la vue "JPE" de la fiche navire, vous y trouverez :
- **JPE: Journal de pêche électronique** (via les logiciels de bord IKTUS ou TurboCatch),
- **JPP: Journal de pêche papier** (numérisé par FranceAgriMer via VisioCaptures avec un délai),
- **FPP: Fiches de pêche papier** (numérisé par FranceAgriMer via VisioCaptures avec un délai),
- **VIS: VisioCaptures** (Fiche de pêche télétransmise ou journal de pêche télétransmis via VisioCaptures).
`,
        for: 'ALL',
        title: `Affichage du type de transmission des messages JPE`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2025-07-22',
        description: `Vous pouvez désormais afficher les données d'activité aggregées de l'année en cours dans une nouvelle carte accessible depuis le bouton "📊 Données d'activité" situé à gauche de la cartographie.

Vous trouverez dans cette visualisation un lien entre les messages de captures (à partir de sa position ou du carré statistique) et le port de débarquement.
`,
        for: 'ALL',
        title: `Affichage des données d'activité`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2025-06-25',
        description: `Vous pouvez désormais retrouver dans l'onglet "Règles des alerte" de la fenêtre des alertes l'explication
du fonctionnement de celles-ci.`,
        for: 'CNSP',
        title: `Explication du fonctionnement des alertes`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2025-06-11',
        description: `Il est désormais possible d'afficher directement sur la cartographie les segments de flottes des
 navires depuis l'onglet "Gérer l'affichage des dernières positions".`,
        for: 'EXTERNAL',
        title: `Affichage des segments de flottes sur la carte`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2025-06-09',
        description: `
Nous analysons désormais l'activité annuelle des navires afin de déterminer s'ils disposent de VisioCaptures.

Cette information est disponible dans l'onglet ERS/VMS de la fiche navire.
      `,
        for: 'ALL',
        title: `Affichage des navires sous VisioCaptures`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2025-06-04',
        description: `Il est désormais possible de créer des groupes de navires partagés entre les utilisateurs du CNSP.
Les groupes, qu’ils soient fixes ou dynamiques, peuvent être partagés au sein des pôles :
- OPS métropole
- OPS outre-mer
- Réglementation/Planification
- SIP

⚠️ Attention : tous les utilisateurs ayant accès à un groupe partagé peuvent le modifier ou le supprimer.`,
        for: 'CNSP',
        title: `Ajout du groupes partagés`,
        type: 'NEW_FEATURE'
      },
      {
        date: '2025-05-30',
        description: `Le filtre "Organisation de Producteurs" (OP) a été ajouté à la liste des navires.
Il est désormais possible de créer des groupes dynamiques en utilisant ce critère, ce qui peut s’avérer utile pour surveiller une fermeture de quotas.`,
        for: 'ALL',
        title: `Ajout du filtre "Organisation de Producteur"`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2025-05-26',
        description: `L’onglet "Résumé" de la fiche navire intègre désormais un **profil d’activité** basé sur les données de l’année écoulée. Ce profil permet d’identifier les caractéristiques récurrentes du navire :
- Engins de pêche les plus fréquemment utilisés
- Espèces principalement capturées
- Zones de pêche les plus exploitées
- Ports de débarquement les plus fréquentés

Ces informations sont calculées automatiquement à partir des **déclarations de captures**.
`,
        for: 'ALL',
        title: 'Ajout du profil de navire',
        type: 'NEW_FEATURE'
      },
      {
        date: '2025-05-20',
        description: `La liste des navires inclut désormais **l’ensemble des navires ayant eu une activité**, qu’ils soient équipés ou non du VMS.
Cela comprend :
- les navires avec VMS ;
- les navires sans VMS, mais ayant une activité identifiée via le JPE, VisioCaptures ou fiches papier.

Grâce à cette amélioration, vous pouvez créer des groupes fixes - intégrant des navires sans VMS - mais également des groupes dynamiques, en s’appuyant sur les données du JPE en temps réél (lorsqu’elles sont disponibles), ou sur **les engins utilisés et les segments de flotte récents.**
  `,
        for: 'ALL',
        title: 'Affichage des navires actifs et filtrage selon l’activité récente',
        type: 'NEW_FEATURE'
      },
      {
        date: '2025-05-15',
        description: `La fiche détaillée de chaque navire affiche désormais les groupes auxquels il est rattaché. Cela vous permet de visualiser d’un coup d’œil son appartenance à différents groupes, qu’ils soient fixes ou dynamiques.`,
        for: 'ALL',
        title: `Consultation des groupes depuis la fiche navire`,
        type: 'IMPROVEMENT'
      },
      {
        date: '2025-05-1',
        description: `Il est désormais possible de créer des **groupes de navires fixes**, permettant de regrouper manuellement une sélection de navires.

Deux méthodes sont disponibles pour créer ces groupes :
- **Depuis la liste des navires**, en cochant les navires souhaités ;
- Par **import de fichier CSV**, directement depuis la fenêtre de création d’un groupe fixe (un exemple de fichier est fourni pour vous guider).`,
        for: 'ALL',
        title: 'Ajout des groupes de navires fixes',
        type: 'NEW_FEATURE'
      },
      {
        date: '2025-04-8',
        description: `Les filtres ont été remplacés par les Groupes de navires dynamiques.

Cette nouvelle fonctionnalité permet :
- D’afficher sur la carte les navires correspondant à des critères définis.
- De visualiser plusieurs groupes en simultané.
  - Vous pouvez épingler un groupe pour qu’il soit affiché en priorité.

⚠️ Important: si vous aviez enregistré des filtres auparavant, il est nécessaire de les recréer en tant que groupes.
          `,
        for: 'ALL',
        title: 'Ajout des groupes de navires dynamiques',
        type: 'NEW_FEATURE'
      },
      {
        date: '2025-04-7',
        description: `La liste des navires équipés de VMS a été repensée : elle s’ouvre désormais dans une seconde fenêtre.

Elle vous permet :
- De filtrer les navires selon de nombreux critères : note de risque, segment de flotte, engins, espèces à bord, date du dernier contrôle, zone, quartier, etc.
- De créer des groupes de navires dynamiques à partir des filtres appliqués.
`,
        for: 'ALL',
        title: 'Nouvelle interface pour la liste des navires avec VMS',
        type: 'IMPROVEMENT'
      },
      {
        date: '2024-03-10',
        description:
          "Ajout d'alertes opérationnelles signalant qu'un navire a atteint la quantité maximale autorisée " +
          'de lingue bleue par le R(UE) 1241 de 6 tonnes à bord en zone 27.6.a.',
        for: 'CNSP',
        title: 'Alertes captures accessoires de lingue bleue',
        type: 'NEW_FEATURE'
      },
      {
        date: '2024-03-10',
        description:
          "Ajout d'alertes opérationnelles de détection d'activité de pêche en zone NEAFC (pêche soumise à " +
          'autorisation).',
        for: 'CNSP',
        title: 'Alertes pêche en zone NEAFC',
        type: 'NEW_FEATURE'
      },
      {
        date: '2024-03-5',
        description:
          "Il est désormais possible d'afficher les positions et la marée du navire grâce au bouton " +
          '"Voir la marée du contrôle", accessible dans les détails du contrôle de la fiche navire.',
        for: 'ALL',
        title: 'Affichage de la marée depuis le contrôle',
        type: 'IMPROVEMENT'
      },
      {
        date: '2024-03-5',
        description:
          "Pour faciliter la consultation des marées d'un navire, la recherche de ses positions " +
          "affiche la marée correspondante dans l'onglet JPE. Cette amélioration permet de retrouver plus rapidement " +
          'une marée sur une période donnée.',
        for: 'ALL',
        title: 'Affichage de la marée à partir de la piste du navire',
        type: 'IMPROVEMENT'
      },
      {
        date: '2024-02-26',
        description:
          "Pour améliorer les performances de l'application, il est désormais possible de stocker " +
          'les fonds de cartes sur votre poste. Pour activer la fonctionnalité, cochez "Télécharger les ' +
          'cartes en local" dans l\'onglet "Mon compte".',
        for: 'ALL',
        title: 'Téléchargement des fonds de cartes en local',
        type: 'NEW_FEATURE'
      },
      {
        date: '2024-02-24',
        description: "Cette section permet de vous partager l'ajout ou l'améliorations de fonctionnalités.",
        for: 'ALL',
        title: 'Ajout de la section "Nouveautés"',
        type: 'NEW_FEATURE'
      }
    ]
