# monitorfish-api-contract

Kotlin types of the MonitorFish public API (`/api/v1`, `/api/v2`, `/api/v3`), published so that consumers (e.g. RapportNav) stop
copying them.

| Endpoint                             | Type                                                                                |
| ------------------------------------ | ----------------------------------------------------------------------------------- |
| `GET /api/v1/mission_actions`        | `List<PublicMissionActionDataOutput>` (or `List<MissionActionDataOutput>`)          |
| `PATCH /api/v1/mission_actions/{id}` | body `PatchableMissionActionDataInput`, response `PublicMissionActionDataOutput`    |
| `GET /api/v2/mission_actions`        | `List<v2.PublicMissionActionDataOutput>` (or `List<v2.MissionActionDataOutput>`)    |
| `PATCH /api/v2/mission_actions/{id}` | body `PatchableMissionActionDataInput`, response `v2.PublicMissionActionDataOutput` |
| `GET /api/v3/mission_actions`        | `List<v3.PublicMissionActionDataOutput>` (or `List<v3.MissionActionDataOutput>`)    |
| `PATCH /api/v3/mission_actions/{id}` | body `PatchableMissionActionDataInput`, response `v3.PublicMissionActionDataOutput` |
| `GET /api/v1/vessels`                | `List<VesselIdentityDataOutput>`                                                    |
| `GET /api/v1/ports`                  | `List<PortDataOutput>`                                                              |
| `GET /api/v1/species`                | `List<SpeciesDataOutput>`                                                           |
| `GET /api/v1/fao_areas`              | `List<String>`                                                                      |

## Rules

- Only plain data classes and enums: no Spring, JPA or MonitorFish domain dependency. Dependencies are limited to
  `jackson-annotations` (read by both Jackson 2 and 3) and `nv-i18n` (`CountryCode`).
- The contract version is the MonitorFish release it was published from (`v1.127.0` → `1.127.0`).
- Changes must stay backward compatible: add nullable fields or fields with defaults, never rename or remove without
  a deprecation period. Consumers must deserialize with `FAIL_ON_UNKNOWN_PROPERTIES` disabled.
- Enum constants mirror the domain enums; `ContractEnumMapperUTests` fails if they diverge.

## `/api/v2/mission_actions`

The v2 types live in the `fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v2` package; sub-types, enums and
`PatchableMissionActionDataInput` are shared with v1. Changes from v1:

- `weighingOperationsMonitoredByInspectors` is removed: it is now the `WEIGHING` value of `weightControlMethod`.
  v1 keeps it, deprecated and derived from `weightControlMethod` (`WEIGHING` → `YES`, `CRATE_COUNT` / `SAMPLING` →
  `NO`, `NOT_APPLICABLE` → `NOT_APPLICABLE`); values stored before the change are not kept.
- Land controls get a weighing derogation: `weighingDerogation` (`ControlCheck`), `weighingDerogationType`
  (`WeighingDerogationType`), and `weighingCertificateAndSystemsValid` (onboard weighing) or `weighingDerogationValid`
  and `goodsDestination` (`GoodsDestination`, weighing after transport). They are only exposed in v2.

Changes visible in both versions:

- Land controls no longer fill `onboardWeighingPermit` (replaced by the weighing derogation).
- `speciesOnboard` holds one row per species and presentation: a species can appear in several rows, each with a single
  `presentationCodes` entry.

## `/api/v3/mission_actions`

The v3 types live in the `fr.gouv.cnsp.monitorfish.infrastructure.api.contract.v3` package; sub-types other than
`GearControlData`, enums and `PatchableMissionActionDataInput` are shared with v2. Changes from v2:

- `gearOnboard` now exposes the typed `control` object with category-specific measurements (`TRAWL`, `OTT`, `NET`,
  `LINE`, `TRAP`, `DREDGE`, `EMPTY`) and `gearInWater`, instead of the legacy flat fields `declaredMesh`,
  `controlledMesh`, `hasUncontrolledMesh`, `averageWireThickness` and `wireType`.

v1 and v2 keep the legacy flat gear shape.

## Usage

```kotlin
repositories {
    maven {
        url = uri("https://maven.pkg.github.com/MTES-MCT/monitorfish")
        credentials {
            username = System.getenv("GITHUB_ACTOR")
            password = System.getenv("GITHUB_TOKEN") // needs `read:packages`, even though the repository is public
        }
    }
}

dependencies {
    implementation("fr.gouv.cnsp:monitorfish-api-contract:1.127.0")
}
```

`PatchableMissionActionDataInput` fields are `Optional?`: `null` leaves the value untouched (the field is not sent),
`Optional.empty()` clears it. The Jackson `Jdk8Module` is required (built into Jackson 3).

## Publishing

`.github/workflows/publish-api-contract.yml` publishes on each GitHub release, or manually with a version.
Locally: `./gradlew :api-contract:publishToMavenLocal -PcontractVersion=0.0.1-local`.
