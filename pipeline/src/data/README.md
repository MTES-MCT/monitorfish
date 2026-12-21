# Fishing gear referentials

## `fishing_gear_control_types.csv` & `fishing_gear_codes.csv`

These CSVs are the single source of truth for mapping a gear code/category to a control type
(`TRAWL`, `OTT`, `NET`, `LINE`, `TRAP`, `DREDGE`, `EMPTY`).

The mapping is consumed by:

- the backend validation/serialization (`Gear.controlType`),
- the pipeline flows (`fishing_gear_codes_flow`, `controls_flow`),
- the generated test data (`backend/src/main/resources/db/testdata/V666.4__Insert_fishing_gear_codes.sql` and `pipeline/tests/test_data/remote_database/V666.10__Reset_test_fishing_gear_codes.sql`).

### ⚠️ Changing a control category/type

Changing the control type or category mapping can invalidate data that is already persisted in
`mission_actions.gear_onboard` (JSONB), whose `control` object is discriminated by `control.type`
(and whose fields depend on that variant).

If existing gear codes / mission actions are affected:

1. Add a new database migration under `backend/src/main/resources/db/migration/internal/` to migrate
   the affected `fishing_gear_codes.control_type` and existing `mission_actions.gear_onboard` rows.
   `V0.417__Restructure_gear_onboard_controls.sql` is a frozen snapshot and must not be edited.
2. Regenerate the test data with `make generate-test-data` (or `cd frontend && npm run generate:testdata`).
3. Run the backend and pipeline tests.

The warning is repeated as a `#` comment at the top of both CSVs (the Python and JS parsers ignore
`#` comment lines). `npm run check:testdata` (also run in CI) verifies that the generated test data
is in sync with the CSVs.

### Deployment in live environments

Gear codes are **deployed manually** to live environments. After changing the CSVs, run the
`fishing_gear_codes_flow` flow/deployment in **each** environment (staging and production) so that
`fishing_gear_codes` (including `control_type`) matches the CSVs deployed with that release.

Staging and production can legitimately contain different gear code sets while testing. To avoid
control-type drift between environments:

- always run `fishing_gear_codes_flow` after deploying a release that changes either CSV,
- never update `fishing_gear_codes`/`control_type` manually outside the flow (any code present in an
  environment must have a code/category mapping, or it falls back to `EMPTY`),
- keep the backend and pipeline deployed from the same release commit, so the validation and the
  referential seeded by the flow share the same `GearControlType` enum and mapping.

`V0.417` adds a `NOT NULL` constraint on `fishing_gear_codes.control_type`, so any manual insert or
update of the gear referential must provide a valid `control_type`.
