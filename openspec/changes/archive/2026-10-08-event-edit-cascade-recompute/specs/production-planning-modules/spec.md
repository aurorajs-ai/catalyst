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
The admin event edit screen SHALL lay out its fields with Spartan Helm primitives and SHALL:

- show the event `status` as a read-only status badge in the screen's header/toolbar row, with the same placement and colors as the campaign edit screen, instead of an editable field;
- show `totalDuration` as plain read-only text (not an input), next to the dates it derives from, formatted as `HH:MM:SS`, with an empty marker when it is null, and for a `DONE` event recompute it live on the client from the `startAt`/`endAt` being edited as a preview that is never sent to the backend;
- keep `endAt` read-only and empty for an `IN_PROGRESS` event (only the finish action closes an event) and editable, together with `startAt`, for a `DONE` event, where both are required;
- edit `totalWeight` in kilograms (the model keeps grams) with a `Kg` suffix, its width declared in the YAML (`widget.span: 4`).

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

### Requirement: An event's lot is fixed at creation
`production-order-position-event.aurora.yaml` SHALL declare `productionOrderPositionId` as `createOnly: true`, because the event edit cascade applies its deltas to the event's stored lot: moving an event would leave both lots' and campaigns' accumulators wrong.

#### Scenario: Moving an event to another lot is rejected
- **WHEN** a client calls the event `updateById` with a different `productionOrderPositionId`
- **THEN** the call answers 400 and the event, the source lot and the target lot are unchanged

### Requirement: Event and campaign lists show weights in kilograms and durations as HH:MM:SS
The event list and the campaign list SHALL render every weight column (stored in grams) as kilograms with a `Kg` suffix and every duration column (stored in seconds) as `HH:MM:SS`, empty when the value is null. The rendered label SHALL be the column value, so the screen and the export agree, and these columns SHALL NOT offer a text filter, because a typed label never matches the stored unit. The event list SHALL show `status` as the same colored badge as the event edit screen.

#### Scenario: Weight and duration cells
- **WHEN** an event or campaign row carries a weight of 1500 g and a duration of 90061 s
- **THEN** the cells show `1,5 Kg` and `25:01:01`

#### Scenario: Null values render empty
- **WHEN** the weight or the duration of a row is null
- **THEN** the cell is empty
