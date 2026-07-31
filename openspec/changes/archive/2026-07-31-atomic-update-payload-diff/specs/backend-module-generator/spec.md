## ADDED Requirements

### Requirement: Generated update handlers compute their delta with the atomic payload diff

The generated update-by-id handler MUST compute the payload it hands to its persistence service with `Obj.diffAtomic`, never with `Obj.diff`. Because every aggregate property maps to exactly one column, a delta built by recursing into a value replaces that column with a fragment — silently, and with no error at any layer.

#### Scenario: The emitted handler calls the atomic diff

- **WHEN** the generator emits an update-by-id handler for any aggregate
- **THEN** the handler's delta line calls `Obj.diffAtomic(payload, <entity>)` and the emitted file imports `Obj` from `@aurorajs.dev/core-back` as before

#### Scenario: An aggregate with an array property round-trips an added element

- **WHEN** a generated update-by-id handler receives a payload adding an element to an array-typed property whose persisted value already holds other elements
- **THEN** the persistence service receives the complete array, and no element that was already stored is dropped

#### Scenario: An aggregate with an embedded i18n map keeps its untouched locales

- **WHEN** a generated update-by-id handler receives a payload changing one locale of an embedded `isI18n` map
- **THEN** the persistence service receives the complete map and every locale absent from the change survives the write

### Requirement: The embedded-i18n recompute no longer re-emits the raw map

The generated embedded-i18n recompute MUST NOT carry a flag whose only purpose is to re-emit the raw i18n map verbatim over the computed delta. That override existed solely to undo `Obj.diff`'s recursion; with the atomic diff the map is already emitted whole, and keeping the override would leave two mechanisms claiming the same field.

The recompute's remaining guards are business logic and MUST be preserved unchanged: the per-field presence guard that recomputes a field's derived search text only when that field's map is present in the payload, and the AND-gated recompute of the row-level translated-locales column only when every i18n field of the row is present — so a partial update never recomputes the union from a subset and never drops locales that only existed in an omitted field.

#### Scenario: The map override is gone from the emitted recompute

- **WHEN** the generator emits an update-by-id handler for an aggregate with embedded `isI18n` properties
- **THEN** the recompute block assigns only derived columns (search text, translated locales) and does not re-assign the raw i18n map field itself

#### Scenario: Partial updates stay non-destructive

- **WHEN** a payload carries only some of an aggregate's embedded i18n fields
- **THEN** the derived search text is recomputed only for the fields present, and the row-level translated-locales column is left untouched — unchanged from the behavior before this requirement

#### Scenario: Every handler archetype keeps its current recompute output

- **WHEN** the generator emits create, create-many, update-by-id, update-many, or upsert handlers for an aggregate with embedded i18n
- **THEN** the recompute each archetype emits is unchanged except for the removal of the raw-map override in update-by-id
