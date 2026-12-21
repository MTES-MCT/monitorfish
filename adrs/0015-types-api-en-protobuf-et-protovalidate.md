# ADR-0015: Définir les contrats d'API en Protobuf avec validation `protovalidate` (CEL)

**Date:** 2026-12-21
**Statut:** Proposé

## Contexte

Les types exposés par l'API et manipulés par le backend, le frontend et la pipeline sont
aujourd'hui définis **plusieurs fois à la main** :

- domaine Kotlin : `backend/src/main/kotlin/.../domain/entities/...` ;
- contrat public Kotlin dupliqué dans `backend/api-contract` (cf. ADR-0013) ;
- schémas Zod du frontend (`Mission/.../GearControlSchema.ts`) ;
- schémas de validation Yup des formulaires (`ActionForm/schemas.ts`) ;
- dictionnaires construits par la pipeline (`pipeline/src/flows/controls.py`) ;
- clés JSONB/SQL/JSON de testdata (`mission_actions.gear_onboard`, migrations, vues
  analytiques, `V666.9`, Cypress, tests backend/frontend/pipeline).

La PR #5046 (refonte des mesures de contrôle d'engins) illustre le coût de cette duplication :
`GearControlData` et ses variantes existent dans le domaine, dans `api-contract`, en Zod, en
Yup et dans les dictionnaires pipeline. Un simple renommage de champ (unité explicite,
`SMP` → `SquareMeshPanel`, `gaffs` → `bars`) a touché une trentaine de fichiers, des
migrations SQL, de la testdata et des tests des trois stacks.

La validation souffre du même éclatement :

- le backend valide la forme du payload, la cohérence `type` / code engin et la présence des
  codes engin, mais **ne vérifie pas les règles de complétude** (nombres positifs/entiers,
  maillage requis selon le segment, les deux côtés OTT, diamètre d'anneaux des dragues…) ;
- ces règles ne vivent aujourd'hui que dans Yup côté frontend ; un autre consommateur de
  l'API, un script ou la pipeline peut écrire des données qui les violent ;
- certaines règles dépendent du référentiel (`isMeshRequiredForSegment`, type de contrôle
  d'un engin), donc d'un contexte que le type seul ne porte pas.

Les mécanismes actuels ne détectent la dérive qu'a posteriori : tests de parité d'enums
(`ContractEnumMapperUTests`), `check:testdata`, revue humaine. Ils ne remplacent pas une
définition unique.

## Décision

Nous proposons de définir les contrats d'API en **Protocol Buffers (`.proto`)** comme source
unique de vérité. Au-delà de la génération des types pour nos trois stacks (Kotlin, TypeScript,
Python), ce format rend beaucoup plus simple la **génération de clients corrects dans un large
éventail de langages** (Java, Go, Rust, C#, Swift, PHP, etc.) pour les consommateurs externes
et les futurs services, avec un même contrat et des outils de génération standardisés (Buf).

Concrètement :

1. **Génération multi-langage via Buf** :
   - Kotlin pour le backend et `api-contract` (JVM, Jackson ou mappage explicite),
   - TypeScript pour le frontend,
   - Python pour la pipeline.
2. **Validation par `protovalidate` / CEL** des contraintes intrinsèques au message :
   champs requis, plages numériques (`>= 0`, entiers pour les compteurs), cohérence des
   variantes de contrôle (maillage déclaré ou mesuré selon le type, etc.).
3. **Séparation des règles contextuelles** : les règles dépendant du référentiel ou du
   segment (type de contrôle d'un engin, exigence de maillage pour un segment) restent
   dans un validateur applicatif/domaine côté backend, qui réutilise les types générés et
   expose le même résultat de validation. Le frontend conserve la responsabilité de l'UX
   (affichage conditionnel, messages) et peut appeler les validations intrinsèques
   générées pour un retour immédiat.
4. **Vérification de compatibilité** : Buf lint + `buf breaking` en CI ; les évolutions de
   contrat respectent les règles de compatibilité (ajout de champs optionnels, dépréciation
   avant suppression, etc.) et l'API v3 sert le nouveau contrat.

### Périmètre initial proposé

Démarrer par un **pilote** sur les actions de mission et les mesures d'engins
(`MissionAction` / `GearControl` / `GearControlData`), qui concentrent aujourd'hui la
duplication et les règles conditionnelles. L'API publique v1/v2 existante reste inchangée
pendant le pilote ; le nouveau contrat alimente l'API v3 et la BFF, avec un mapping explicite
vers le domaine tant que l'organisation en clean architecture du backend est conservée.

Le format JSONB de `mission_actions.gear_onboard` (union discriminée par `control.type`) et
le format JSON exposé par l'API seront conservés ou versionnés explicitement pendant le
pilote : la représentation JSON de Protobuf (`oneof`, `protojson`, présence des champs,
`int64` en chaîne) ne correspond pas directement à la forme actuelle `{"type":"TRAWL",…}`.
Ce point de mapping doit être tranché par le pilote avant généralisation.

## Alternatives écartées

- **Statu quo (types maintenus à la main)** : coût de maintenance et risque de dérive déjà
  constatés sur la PR #5046 ; rejeté à moyen terme.
- **OpenAPI / JSON Schema + génération** : apporte un contrat unique, la génération TS et
  une partie des validations, mais l'écosystème de validation cross-langage et les règles
  conditionnelles (CEL) sont moins homogènes que `protovalidate` ; reste une alternative
  crédible si l'outillage Protobuf s'avère trop lourd.
- **Garder les types Kotlin `api-contract` comme seul contrat** : résout le partage
  Kotlin↔Kotlin (ADR-0013) mais pas le frontend TypeScript, la pipeline Python ni la
  validation des règles métier.

## Conséquences

### Positives

- **Une seule définition des champs, enums et variantes pour le backend, le backend public, le
  frontend et la pipeline ; les renommages/ajouts deviennent un changement de `.proto` +
  codegen.**
- La validation intrinsèque devient vérifiable côté backend, indépendamment du formulaire
  frontend, avec des violations de validation structurées.
- Les breaking changes sont détectés en CI (`buf breaking`) plutôt qu'en production ; les
  applications externes peuvent consommer un contrat généré, et la génération de clients
  corrects dans un large éventail de langages est nettement facilitée par l'écosystème
  Protobuf/Buf (au lieu de réécrire et maintenir un client par langage).
- Les règles CEL sont lisibles et testables, et peuvent être couvertes par des tests de
  contrat indépendants des formulaires.

### Négatives / points d'attention

- **Outillage et build** : ajout de Buf, des plugins de génération Kotlin/TypeScript/Python,
  et de leur gestion dans le build Gradle, le frontend (Vite/TS) et la pipeline
  (poetry/CI).
- **Mapping JSON/JSONB** : Protobuf (`oneof`, `protojson`) ne reproduit pas directement le
  JSON discriminé actuel ; le mappage explicite ou un changement de version d'API/JSONB est
  à budgéter.
- **Clean architecture** : conserver le domaine indépendant des types générés implique un
  mapping domaine ↔ proto (comme aujourd'hui avec `api-contract`), sauf à accepter que les
  types générés deviennent le modèle du domaine.
- **Règles contextuelles** : `protovalidate` ne peut pas interroger la base ; les règles
  liées au référentiel/segment restent dans l'application et doivent rester alignées avec
  le frontend.
- **Erreurs de formulaire** : le frontend devra mapper les violations `protovalidate` vers
  les chemins de champs Formik/Yup et conserver les messages localisés ; une migration
  progressive est nécessaire.
- **Données historiques et imports** : des données existantes (migrations, pipeline,
  contrôles Poséidon) peuvent ne pas satisfaire les nouvelles contraintes ; il faudra
  décider si les validations s'appliquent à tous les writes ou seulement aux nouveaux
  contrôles, comme pour les changements de catégories d'engins.

## Questions ouvertes

- Périmètre exact : uniquement la BFF / l'API v3, ou aussi les contrats publics v1/v2 et les
  flux pipeline ?
- Représentation JSON de l'union discriminée `GearControlData` : `oneof` Protobuf avec
  adaptateur JSON, ou message avec champ `type` explicite pour rester compatible avec le
  JSONB et l'API actuels ?
- Les types générés remplacent-ils `backend/api-contract` (publication du jar généré) ou
  sont-ils un artefact séparé ?
- Quel niveau de duplication de validation entre `protovalidate` (backend/frontend) et les
  règles UI Yup est acceptable ?
- Comment traiter les données historiques existantes lors du déploiement des contraintes
  (validation stricte uniquement sur les nouveaux writes, ou migration/assainissement) ?
