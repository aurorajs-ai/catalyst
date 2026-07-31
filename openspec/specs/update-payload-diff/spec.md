# update-payload-diff Specification

## Purpose
The contract of the function that computes a persistence delta — the payload a backend update handler hands to its persistence service. Distinguishes it from the structural/positional diff (`Obj.diff`), which is NOT valid for that job because in Aurora one aggregate property maps to one column: a partial array or partial object replaces the whole column with a fragment.
## Requirements
### Requirement: Atomic payload diff emits complete values for changed top-level keys

`Obj.diffAtomic(payload, original)` MUST compare every own top-level key of `payload` against `original` using deep equality, and MUST emit, for each key whose value differs, the payload's complete value verbatim without recursing into it. Keys whose values are deeply equal MUST be absent from the result. The result MUST always be a plain object whose keys are a subset of `payload`'s own keys.

This is the contract of a **persistence delta**: in Aurora one aggregate property maps to exactly one column, so a value that occupies a column is atomic — emitting it in fragments replaces the column with the fragment. `Obj.diff` remains the structural/positional diff and MUST NOT be used to build a persistence payload.

#### Scenario: An array that gained an element is emitted whole, never sparse

- **WHEN** `diffAtomic({ entityTypes: ['IamTag', 'IamAccount'] }, { entityTypes: ['IamTag'] })` is computed
- **THEN** the result is `{ entityTypes: ['IamTag', 'IamAccount'] }` — a dense array carrying both elements, with no empty slot at any index

#### Scenario: An array that lost or reordered elements is emitted whole

- **WHEN** an array in the payload differs from the original by removal or reordering, e.g. `diffAtomic({ tags: ['b'] }, { tags: ['a', 'b'] })`
- **THEN** the result carries the payload's complete array (`{ tags: ['b'] }`), never a positional fragment of it

#### Scenario: An unchanged array is omitted entirely

- **WHEN** `diffAtomic({ entityTypes: ['IamTag'] }, { entityTypes: ['IamTag'] })` is computed, the arrays being deeply equal but not the same reference
- **THEN** the result is `{}` — deep comparison, so an equal array produces no write

#### Scenario: A nested object changed in one key is emitted whole

- **WHEN** `diffAtomic({ labelI18n: { en: 'New', es: 'Hola' } }, { labelI18n: { en: 'Old', es: 'Hola' } })` is computed
- **THEN** the result is `{ labelI18n: { en: 'New', es: 'Hola' } }` — the complete map, with the unchanged `es` locale preserved, never `{ labelI18n: { en: 'New' } }`

#### Scenario: A key absent from the payload is never emitted

- **WHEN** the payload does not carry a key at all, e.g. `diffAtomic({ name: 'x' }, { name: 'x', secret: '$2b$10$hash' })`
- **THEN** `secret` is absent from the result, so a persisted value can never be overwritten by an update that did not mention it

#### Scenario: The masked-secret guard survives (BR-OAUTH-APPLICATION-001)

- **WHEN** an `OAuthApplication` update omits `secret`, so the payload reaching the diff carries no `secret` key while the original holds the bcrypt hash
- **THEN** the delta contains no `secret` key and the stored hash is left intact — the credential-overwrite guard that business rule BR-OAUTH-APPLICATION-001 case 3 depends on

#### Scenario: A changed scalar behaves as it does under the structural diff

- **WHEN** `diffAtomic({ name: 'new', code: 'same' }, { name: 'old', code: 'same' })` is computed
- **THEN** the result is `{ name: 'new' }` — for scalars the two functions agree, so swapping one for the other changes nothing

#### Scenario: Date values are compared by value and emitted whole

- **WHEN** a payload key holds a `Date` whose instant differs from the original's
- **THEN** the result carries the payload's `Date` instance itself, not a walk of its properties

### Requirement: The two diff functions cross-reference each other

Both `Obj.diff` and `Obj.diffAtomic` MUST carry documentation that names the other and states when to pick it, because the two are interchangeable at the type level and choosing wrongly fails silently rather than loudly.

#### Scenario: Documentation steers the choice

- **WHEN** a developer reads either function's documentation
- **THEN** it states that `diff` is the structural/positional diff for reporting and comparison, that `diffAtomic` is the persistence-delta diff, and it names the other function explicitly
