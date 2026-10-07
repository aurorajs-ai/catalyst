## ADDED Requirements

### Requirement: Event status and duration are system-computed
`production-order-position-event.aurora.yaml` SHALL declare `status` and `totalDuration` as `readOnly: true`, so that both are absent from the event create and update inputs and DTOs (GraphQL and REST) and from the generated edit form, while still present in every read surface. Internal writes performed by the backend flows (create, `finish-production`, the event edit cascade) SHALL keep persisting both fields.

#### Scenario: The update contract no longer exposes status nor totalDuration
- **WHEN** a client calls the event `updateById` mutation with a `status` or `totalDuration` field
- **THEN** the GraphQL layer rejects the unknown input field and nothing is written

#### Scenario: Read surfaces still return both fields
- **WHEN** a client reads an event by id
- **THEN** the response contains its `status` and `totalDuration`

#### Scenario: finish-production still writes them
- **WHEN** an event is finished
- **THEN** its stored `status` is `DONE` and its stored `totalDuration` is the server-computed duration

### Requirement: Event edit screen presents computed fields read-only
The admin event edit screen SHALL be built only with Spartan Helm primitives and SHALL:

- show the event `status` as a read-only status badge in the screen's header/toolbar row, with the same placement and colors as the campaign edit screen, instead of an editable field;
- show `totalDuration` read-only formatted as `HH:MM:SS`, with an empty marker when it is null, and for a `DONE` event recompute it live on the client from the `startAt`/`endAt` being edited as a preview that is never sent to the backend;
- keep `endAt` read-only and empty for an `IN_PROGRESS` event (only the finish action closes an event) and editable, together with `startAt`, for a `DONE` event, where both are required;
- edit `totalWeight` in kilograms (the model keeps grams) with a `Kg` suffix, with the same field width as the campaign's weight field, declared in the YAML.

#### Scenario: Status appears as a badge in the header row
- **WHEN** the user opens the edit screen of a `DONE` event
- **THEN** a status badge with the `DONE` color appears in the header row and the form contains no status input

#### Scenario: Duration preview follows the dates
- **WHEN** the user moves `endAt` of a `DONE` event ten minutes later
- **THEN** the read-only duration shows the value increased by `00:10:00` before saving, and the saved payload contains no `totalDuration`

#### Scenario: Null duration shows the empty marker
- **WHEN** the user opens an `IN_PROGRESS` event
- **THEN** the duration field shows the empty marker and `endAt` is read-only and empty

#### Scenario: Weight is entered in kilograms
- **WHEN** the user types `1,5` in the weight field
- **THEN** the field shows `1,5` with the `Kg` suffix and the saved `totalWeight` is 1500
