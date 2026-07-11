# Spec: study-pipeline-launch-view

La vista V2 "Lanzar estudio" del workbench: formulario de lanzamiento + `PipelineStepper` con progreso real por polling (design D8, mapeo D4).

# study-pipeline-launch-view Specification

## Purpose
TBD - created by archiving change add-gap-finder-study-pipeline. Update Purpose after archive.
## Requirements

### Requirement: Launch view is reachable and permission-gated
The frontend SHALL add a `launch` route under the gap-finder workbench (`workbench.routes.ts`, no resolver — a form-driven view) and a "Lanzar estudio" navigation item (icon `lucideRocket`) in `workbench.navigation.ts` gated by permission `gapFinder.pipeline.create`, ordered before "Informe". The page SHALL use `WorkbenchPageHeader` + `listContainerClass('standalone')` and SHALL NOT use `WorkbenchPageShell` (a form view, not a list/detail data-state view).

#### Scenario: Nav item appears for a permitted user
- **WHEN** a user with `gapFinder.pipeline.create` opens the workbench
- **THEN** the "Lanzar estudio" item is listed and routes to `/gap-finder/workbench/launch`

#### Scenario: View renders the two-card layout
- **WHEN** the launch view loads
- **THEN** it shows a left form card and a right pipeline card in a `minmax(380px,520px) 1fr` grid, with the shared page header

### Requirement: Live ticker validation in the form
The launch form SHALL validate the ticker in vivo via a debounced `gapFinderValidateTicker` call, showing a green "Ticker válido — name · exchange · currency" on success and a red "no se reconoce" on failure, and SHALL keep the "Lanzar estudio" button disabled until the ticker is valid.

#### Scenario: Valid ticker enables launch
- **WHEN** the user types a ticker the validate query resolves as valid
- **THEN** the form shows the green validity line and enables the launch button

#### Scenario: Invalid ticker keeps launch disabled
- **WHEN** the validate query resolves the ticker as invalid
- **THEN** the form shows the red message and the launch button stays disabled

### Requirement: Recent-study warning with report link and force relaunch
When a launch (or the validation flow) reports `existingRecentStudy`, the form SHALL show an amber warning ("Ya existe un estudio de hace N días") with a "Ver informe" link to `/gap-finder/workbench/report/:studyId` and the option to relaunch with `force=true`.

#### Scenario: Recent study surfaces the amber warning
- **WHEN** the backend responds with `existingRecentStudy` and a non-queued status
- **THEN** the form shows the amber warning, a working "Ver informe" link, and a relaunch-with-force action

#### Scenario: Force relaunch proceeds
- **WHEN** the user chooses relaunch-with-force from the warning
- **THEN** the launch is re-issued with `force=true` and the pipeline starts

### Requirement: Editable system-proposed peers
The form SHALL show system-proposed peers (from `gapFinderPeersPreview`, fetched once the ticker is valid) as editable chips: a discarded chip renders struck-through with a motive tooltip and a restore control, and a "+ añadir" control adds a peer. The edited set SHALL be translated into `peerOverrides {add, remove}` relative to the source list at launch.

#### Scenario: Discarding and restoring a peer
- **WHEN** the user discards a proposed peer and then restores it
- **THEN** the chip toggles struck-through/normal and the resulting `peerOverrides` reflect only the net change

#### Scenario: Added peer travels in overrides
- **WHEN** the user adds a peer not in the source list and launches
- **THEN** that ticker appears under `peerOverrides.add`

### Requirement: PipelineStepper shows real progress from polling
The right card SHALL render a vertical `PipelineStepper` of the 6 design steps (Datos fundamentales, Universo de peers, Modelo de valoración, Sentimiento, Informe, Control de calidad) whose state is derived from the `study_run` polled via `gapFinderFindStudyRunById` (interval polling that stops on DONE/FAILED), NOT a per-step timer simulation. Steps with no backing layer (Sentimiento, Informe) SHALL render in an honest "future capability" state, never as active/done-with-work. On completion the card SHALL show a green confirmation and a "Ver informe" button to `/gap-finder/workbench/report/:studyId`.

#### Scenario: Steps advance as the run progresses
- **WHEN** the polled run moves INGESTION → CALCULATION → PERSISTENCE → DONE
- **THEN** the stepper marks Datos fundamentales + Peers, then Modelo, then Control de calidad as done, with the active step spinning

#### Scenario: Future-capability steps render honestly
- **WHEN** the run is in progress
- **THEN** Sentimiento and Informe render as future-capability (never a spinner or a work check)

#### Scenario: Completion offers the report
- **WHEN** the run reaches `status='DONE'` with a `studyId`
- **THEN** the card shows the green confirmation and a "Ver informe" button linking to that study's report

#### Scenario: Failure is shown honestly
- **WHEN** the polled run reaches `status='FAILED'`
- **THEN** the stepper marks the in-flight step as error and stops, surfacing the run's error

### Requirement: Launch view i18n in Spanish and English
The launch view SHALL provide `gap-finder.launch.*` translations in both `es` and `en`.

#### Scenario: Strings resolve in both languages
- **WHEN** the app language is es or en
- **THEN** the launch view's labels, validity messages, warnings and stepper step titles resolve with no missing-key errors
