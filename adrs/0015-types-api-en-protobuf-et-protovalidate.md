# ADR-0015: Définir les contrats d'API en Protobuf avec validation partagée `protovalidate` (CEL)

**Date:** 2026-12-21
**Statut:** Proposé

## Contexte

Les types exposés par l'API et leurs règles de validation sont aujourd'hui définis **plusieurs
fois à la main** :

- contrat public Kotlin dupliqué dans `backend/api-contract` (cf. ADR-0013) ;
- schémas Zod du frontend (`Mission/.../GearControlSchema.ts`) ;
- schémas de validation Yup des formulaires (`ActionForm/schemas.ts`) ;
- conversions et structures manipulées par la pipeline (`pipeline/src/flows/controls.py`) et
  par les tests.

La PR #5046 (refonte des mesures de contrôle d'engins) illustre le coût de cette duplication :
`GearControlData` et ses variantes existent dans le domaine, dans `api-contract`, en Zod, en
Yup et dans les dictionnaires pipeline. Un simple renommage de champ (unité explicite,
`SMP` → `SquareMeshPanel`, `gaffs` → `bars`) a touché une trentaine de fichiers, des
migrations SQL, de la testdata et des tests des trois stacks.

La validation souffre du même éclatement, avec une conséquence directe sur l'intégrité des
données :

- le backend valide la forme du payload, la cohérence `type` / code engin et la présence des
  codes engin, mais **ne vérifie pas les règles de complétude et de positivité** : nombres
  non négatifs ou entiers, maillage requis selon le segment, maillage renseigné des deux
  côtés OTT (le backend vérifie seulement la présence structurelle des deux objets `port` et
  `starboard`), diamètre d'anneaux des dragues… ;
- dans cette branche, ces règles n'existent que dans le schéma Yup du frontend ; les schémas
  Zod et la pipeline ne les appliquent pas, et un autre consommateur de l'API, un script ou
  la pipeline peut écrire des données qui les violent ;
- le champ maillage a été introduit en avril 2021 (`f7eb446b6`) sous forme de `Double?` sans
  validation backend. Sur `origin/master`, le schéma Yup utilisait `number()` sans borne ;
  une valeur négative pouvait donc être acceptée par l'API et stockée en base. La validation
  `positiveNumber` (`.min(0)`) n'a été ajoutée dans `ActionForm/schemas.ts` qu'en décembre
  2026 (`22f9ae73b`), et le backend l'accepte toujours.

Le problème n'est pas qu'il existe plusieurs couches. Une architecture saine a précisément des
frontières : **entités et cas d'usage au centre, adaptateurs d'interface autour, frameworks et
base de données à l'extérieur** (règle de dépendance : les dépendances pointent vers le
centre). Le problème est que, dans chaque couche, le contrat d'API et ses règles sont
**réécrits à la main**, avec des comportements qui divergent. Une règle de validation doit
avoir un seul propriétaire ; elle ne doit pas être recopiée dans le contrôleur, le cas
d'usage, le formulaire et la requête SQL.

## Décision

Nous proposons de définir **uniquement les contrats d'API** en **Protocol Buffers (`.proto`)**,
avec des règles de validation partagées via **`protovalidate` / CEL** :

1. **Périmètre : contrats d'API uniquement, dans la couche des adaptateurs d'interface**
   - les `.proto` décrivent les requêtes et réponses exposées par l'API (BFF et API publique,
     dans des packages/versions distincts lorsque les acteurs ou les rythmes d'évolution
     diffèrent) ;
   - les types générés sont des **DTO de frontière** : ils appartiennent aux adaptateurs
     d'entrée/sortie, pas au domaine. Les entités et les cas d'usage restent écrits à la main
     en Kotlin et **n'importent pas** les types générés Protobuf, Buf ou `protovalidate` ;
   - le mapping domaine ↔ DTO reste explicite et testé, comme aujourd'hui avec
     `api-contract` ;
   - la persistance (`mission_actions.gear_onboard` en JSONB) reste indépendante : le format
     JSONB et les migrations ne sont pas dérivés de `protojson`, un adapter explicite fait le
     lien entre le domaine et la base ;
   - la pipeline n'est liée au contrat que là où elle expose ou consomme réellement l'API ;
     ses structures internes restent libres.

2. **Génération de code multi-langage via Buf**
   - Kotlin pour le backend et `api-contract`, TypeScript pour le frontend, Python pour les
     clients/scripts qui consomment l'API ;
   - ce format rend aussi beaucoup plus simple la **génération de clients corrects dans un
     large éventail de langages** (Java, Go, Rust, C#, Swift, PHP, etc.) pour les
     consommateurs externes et les futurs services, avec un même contrat et des outils de
     génération standardisés ;
   - Buf lint et `buf breaking` vérifient la compatibilité des contrats d'API en CI.

3. **Un seul propriétaire par règle de validation**
   - **Règles intrinsèques au payload** (forme, types, nombres non négatifs, nombres
     entiers, maillage requis selon la variante, deux côtés OTT, diamètre d'anneaux des
     dragues, etc.) : elles sont déclarées **une seule fois** dans le contrat et évaluées par
     le validateur généré (`protovalidate` / CEL). Ce validateur est appelé à **chaque
     frontière qui reçoit un message du contrat** : backend, frontend, pipeline Python,
     scripts, futurs clients. Une règle n'est pas réécrite en Yup, en Zod ou en Kotlin ;
   - **Règles contextuelles** (référentiel `isMeshRequiredForSegment`, type de contrôle d'un
     engin, action verrouillée, permissions, cohérence avec l'état de la mission) : elles
     nécessitent des données que le message seul ne porte pas. Elles restent dans les cas
     d'usage et le domaine, qui chargent le contexte et travaillent sur des entrées déjà
     validées. Si une règle CEL a besoin de contexte, ce contexte est chargé et vérifié côté
     serveur ; il n'est jamais fourni tel quel par le client ;
   - **Invariants propres au domaine** (ceux qui ne font pas partie du contrat d'API ou qui
     protègent contre un bug de programmation) : ils restent dans les entités, value objects
     et cas d'usage, avec leurs tests ;
   - **Lecture de données externes ou historiques** (JSONB existant, imports, pipeline) : la
     frontière concernée valide ou migre avant de construire les types du domaine. Une donnée
     lue depuis la base n'est pas considérée comme valide par construction ; c'est un adaptateur
     de persistance qui l'analyse et la convertit.

   Le backend reste l'autorité : toute requête API est validée avant traitement. Le frontend
   utilise le même validateur pour le retour immédiat et mappe les violations vers les champs
   Formik. Les violations sont structurées et le backend rejette les payloads invalides en
   `400`, jamais en erreur interne.

4. **Respect de la règle de dépendance**
   - **Entités** : types métier et invariants propres au domaine ; dans le périmètre de ce
     contrat, aucune dépendance aux types générés Protobuf, Buf ou `protovalidate`.
   - **Cas d'usage** : orchestration et règles contextuelles ; dépendent des entités et des
     interfaces de repositories.
   - **Adaptateurs d'interface** : contrôleurs BFF et API publique, validation du contrat,
     mapping DTO ↔ domaine, présentation des erreurs.
   - **Frameworks et détails** : Buf, `protovalidate`, Spring, JPA, JSONB. Ils restent à
     l'extérieur et ne dictent ni la forme du domaine ni son évolution.

   « Parsing validé, puis domaine » : l'adaptateur d'entrée valide le message avec le
   validateur généré, puis convertit les valeurs validées vers les types du domaine. Tant que
   cette porte d'entrée est le seul chemin de création des types du domaine depuis l'extérieur,
   le domaine n'a pas à réimplémenter les règles de payload. Les types générés ne traversent
   pas la frontière du domaine.

5. **Stabilité et évolution du contrat**
   - le nom des champs d'API est un engagement public : un renommage public suit les règles de
     versionnement/dépréciation de l'API (par exemple via l'API v3), et `buf breaking`
     signale les ruptures ;
   - un renommage purement interne du domaine n'impose pas de renommer le champ d'API : le
     mapping absorbe la différence ;
   - le format JSON exposé par l'API (dont l'union discriminée `control.type`) est défini
     explicitement dans l'adaptateur ; la représentation JSON de Protobuf (`oneof`,
     `protojson`, présence des champs, `int64` en chaîne) ne dicte pas la forme du JSONB ni
     celle de l'API sans décision dédiée ;
   - la BFF et l'API publique ne partagent un contrat que lorsque leurs acteurs et leurs
     engagements de compatibilité sont réellement les mêmes. Un champ ou une règle propre à
     l'interface peut rester dans le contrat BFF ou dans la validation UI, sans être publié
     aux consommateurs externes.

### Périmètre initial proposé

Démarrer par un **pilote** sur les actions de mission et les mesures d'engins
(`MissionAction` / `GearControl` / `GearControlData`) et un des contrats d'API, en
conservant l'API publique v1/v2 existante pendant le pilote. Le pilote doit valider :

- la génération Kotlin/TypeScript et l'intégration du validateur `protovalidate` des deux
  côtés (dont le mapping des violations vers les champs de formulaire) ;
- la représentation JSON de l'union `GearControlData` et sa compatibilité avec l'API v3 et
  le JSONB ;
- la gestion des règles contextuelles (`isMeshRequiredForSegment`) et la séparation avec les
  règles intrinsèques du contrat ;
- la réutilisation effective du validateur par la pipeline et les scripts qui écrivent des
  actions ;
- le coût de l'outillage Buf/codegen dans les builds backend, frontend et CI.

## Alternatives écartées

- **Statu quo (types et validations maintenus à la main)** : coût de maintenance et risque de
  dérive déjà constatés sur la PR #5046, avec des règles métier absentes du backend ; rejeté à
  moyen terme.
- **Valider uniquement dans les cas d'usage ou le domaine, avec un contrat non validé** : le
  backend resterait autoritaire, mais le frontend et les autres consommateurs ne
  partageraient pas les règles, les erreurs seraient tardives et la duplication
  frontend/backend réapparaîtrait.
- **Dupliquer les règles dans chaque adaptateur** : chaque couche croit être responsable, mais
  les définitions dérivent et il devient impossible de savoir laquelle fait foi.
- **OpenAPI / JSON Schema + génération** : apporte un contrat unique et la génération TS,
  mais l'écosystème de validation cross-langage et les règles conditionnelles (CEL) sont
  moins homogènes que `protovalidate` ; reste une alternative crédible si l'outillage
  Protobuf s'avère trop lourd.
- **Garder les types Kotlin `api-contract` comme seul contrat** : résout le partage
  Kotlin↔Kotlin (ADR-0013) mais pas le frontend TypeScript, la pipeline Python ni la
  validation partagée.
- **Définir le domaine et le JSONB dans les `.proto`** : inverse la règle de dépendance,
  lie la persistance au transport et fait porter au contrat des évolutions internes qui ne
  concernent pas les consommateurs ; écarté.

## Conséquences

### Positives

- Une seule définition des **types d'API** pour le backend, le backend public, le frontend
  et les clients externes ; les renommages/ajouts de contrat deviennent un changement de
  `.proto` + codegen.
- Les règles de validation des payloads ont une source unique, évaluée par le même moteur à
  toutes les frontières : la dérive entre frontend, backend, pipeline et scripts est
  éliminée pour les règles intrinsèques.
- La validation intrinsèque est vérifiable côté backend, indépendamment du formulaire, avec
  des violations structurées ; les données invalides sont rejetées à l'entrée (`400`).
- Les breaking changes du contrat d'API sont détectés en CI (`buf breaking`) plutôt qu'en
  production ; les applications externes peuvent consommer un contrat généré, et la
  génération de clients corrects dans un large éventail de langages est nettement facilitée
  par l'écosystème Protobuf/Buf.
- Le domaine et la persistance restent indépendants du contrat de transport ; les
  renommages internes n'entraînent pas de rupture d'API, et les détails d'infrastructure
  restent à l'extérieur du cœur métier.

### Négatives / points d'attention

- **Outillage et build** : ajout de Buf, des plugins de génération Kotlin/TypeScript/Python
  et de leur gestion dans le build Gradle, le frontend et la CI.
- **Mapping domaine ↔ DTO** : il reste nécessaire et doit être maintenu/testé ; le gain porte
  sur le contrat d'API et les règles partagées, pas sur la disparition de toute conversion.
- **Mapping JSON** : Protobuf (`oneof`, `protojson`) ne reproduit pas directement le JSON
  discriminé actuel ; l'adaptateur JSON de l'API (et éventuellement l'API v3) doit être
  explicite.
- **Règles contextuelles** : le passage du contexte référentiel (`isMeshRequiredForSegment`,
  type de contrôle d'un engin) dans la validation CEL demande un mécanisme dédié à définir
  et à tester côté backend et frontend. Les règles dépendant de l'état restent hors du
  contrat.
- **Erreurs de formulaire** : le frontend devra mapper les violations `protovalidate` vers
  les chemins de champs Formik et conserver les messages localisés ; Yup peut rester pour
  les comportements purement UI, sans dupliquer les règles métier.
- **Données historiques et imports** : des données existantes (migrations, pipeline,
  contrôles Poséidon) peuvent ne pas satisfaire les nouvelles contraintes ; il faudra
  décider si les validations s'appliquent à tous les writes ou seulement aux nouveaux
  contrôles, comme pour les changements de catégories d'engins.
- **Frameworks de validation** : l'écosystème `protovalidate`/CEL côté frontend et Kotlin
  doit être évalué (maturité, intégration Formik, performance, taille du bundle).
- **Risque de dérive des responsabilités** : toute règle qui dépend de la base, des
  permissions ou de l'état de la mission ne doit pas être déguisée en règle de transport ni
  dupliquée entre CEL et domaine. La revue doit vérifier qu'une règle a bien un seul
  propriétaire.

## Questions ouvertes

- Périmètre exact : pilote sur la BFF ou l'API publique v3 ? Faut-il des packages `.proto`
  séparés pour BFF et API publique dès le départ ?
- Représentation JSON de l'union discriminée `GearControlData` : `oneof` Protobuf avec
  adaptateur JSON, ou message avec champ `type` explicite pour rester compatible avec le
  JSONB et l'API actuels ?
- Les types générés remplacent-ils `backend/api-contract` (publication du jar généré) ou
  sont-ils un artefact séparé ?
- Comment injecter le contexte référentiel dans les validations CEL partagées
  (`isMeshRequiredForSegment`, etc.) sans recréer de duplication ?
- Comment traiter les données historiques existantes lors du déploiement des contraintes
  (validation stricte uniquement sur les nouveaux writes, ou migration/assainissement) ?
- Comment garantir qu'aucun écrivain ne contourne le validateur partagé (lint/revue, tests
  de non-contournement, centralisation des points d'écriture) ?
