## MODIFIED Requirements

### Requirement: The filter param SHALL encode a compact JSON tree in base64url

The `filter` param SHALL be the base64url encoding of a JSON tree. A node is `{"and":[...]}`, `{"or":[...]}` or a leaf `{"c":<columnKey>,"o":<operator>,"v":<value>}`, where `v` is a string or an array of strings. A range is one leaf with `"o":"between"` and `"v":[<from>,<to>]`, where an empty string is an open bound; a list (`in`, `notIn`, `overlap`) is one leaf with an array of strings. The maximum depth is 2 (root group plus one level of subgroups). The tree stores UI intent (e.g. `contains`, `equals`, `between`), never the translated Query DSL `where`. The filter UI produces a root `and` or `or` group whose children are leaves or subgroups.

#### Scenario: Flat filter list encoding

- **WHEN** a tree with two leaves in a root `and` group, `{"and":[{"c":"name","o":"contains","v":"acme"},{"c":"code","o":"equals","v":"A-1"}]}`, is encoded
- **THEN** `filter` is a base64url string that decodes to the same tree; the codec does not interpret the operator or the value

#### Scenario: Round trip

- **WHEN** a valid tree is encoded and then parsed against the same table metadata
- **THEN** the parsed result equals the original tree

#### Scenario: Depth limit

- **WHEN** the decoded tree nests a group inside a group inside a group
- **THEN** the parser rejects the filter as exceeding the maximum depth

#### Scenario: Range and list leaves

- **WHEN** a tree holds the leaves `{"c":"amount","o":"between","v":["10",""]}` and `{"c":"status","o":"in","v":["open","paid"]}`
- **THEN** it encodes and decodes to the same tree, with the array values unchanged and the empty string kept as the open bound

#### Scenario: Or group with a subgroup

- **WHEN** the tree is `{"and":[{"c":"name","o":"contains","v":"a"},{"or":[{"c":"code","o":"equals","v":"1"},{"c":"code","o":"equals","v":"2"}]}]}`
- **THEN** it is a valid tree of depth 2 and round-trips unchanged

### Requirement: A pure strict parser SHALL validate the working state against an allow-list

A pure function SHALL parse the URL working state against the table's metadata. For `filter` it MUST reject: invalid base64url, an encoded length above the maximum, JSON that fails a guarded parse, a node that is not one of the allowed shapes, any extra key, depth above 2, node count above the maximum, a column that is not a filterable column of the table, an operator not allowed for the filter type of that column, and a value that does not fit the operator and the filter type of that column (shape and format), and, for an `enum` or array-of-enum column, a value that is not one of the options declared by the column. A leaf whose `v` is a string, as T-461 wrote it, MUST stay valid when its operator and value are allowed for the column.

#### Scenario: Table-driven rejection classes

- **WHEN** the parser receives each of: `filter=!!!`, an oversized string, `bm90LWpzb24` (not JSON), `{"and":"x"}`, `{"and":[],"extra":1}`, a three-level tree, a tree over the node limit, `{"c":"secret","o":"eq","v":"x"}` for a non-filterable column, `{"c":"name","o":"gt","v":"x"}` for an operator not allowed on `name`, and `{"c":"createdAt","o":"eq","v":123}` with a wrong value type
- **THEN** each input is rejected and no part of it reaches the table state

#### Scenario: Prototype pollution payload

- **WHEN** the decoded JSON contains `__proto__` or `constructor` keys
- **THEN** the filter is rejected as having extra keys and `Object.prototype` is not modified

#### Scenario: Valid tree accepted

- **WHEN** the filter is `{"and":[{"c":"name","o":"contains","v":"acme"}]}` and `name` is filterable with `contains` allowed
- **THEN** the parser returns the tree unchanged

#### Scenario: Value must fit the operator

- **WHEN** a leaf is `{"c":"amount","o":"between","v":"10"}`, `{"c":"amount","o":"between","v":["1","2","3"]}`, `{"c":"amount","o":"between","v":["",""]}`, `{"c":"status","o":"in","v":"open"}` or `{"c":"name","o":"contains","v":["a"]}`
- **THEN** each filter is rejected

#### Scenario: Enum value must be a declared option

- **WHEN** the leaf is `{"c":"status","o":"in","v":["open","bogus"]}` and `bogus` is not an option of the `status` enum column, or an `overlap` leaf on an array-of-enum column holds an undeclared option
- **THEN** the whole filter is rejected and discarded with a notice

#### Scenario: Operator is checked against the column filter type

- **WHEN** the leaf is `{"c":"createdAt","o":"contains","v":"x"}` on a `date` column, or `{"c":"amount","o":"overlap","v":["1"]}` on a `number` column
- **THEN** each filter is rejected

#### Scenario: Old string-valued URL stays valid

- **WHEN** the URL carries a T-461 filter such as `{"and":[{"c":"name","o":"contains","v":"acme"}]}` on a `text` column
- **THEN** the parser accepts it and the table applies it

### Requirement: An invalid filter SHALL be discarded whole

If any part of `filter` is invalid, the parser SHALL discard the entire filter, never a single leaf, because dropping a branch of an `or` silently changes the result. The UI MUST show a visible notice and the URL MUST be rewritten without the `filter` param. This includes a `greaterThan` or `lessThan` leaf on a text column and a free-text leaf on a relation column.

#### Scenario: One bad leaf discards everything

- **WHEN** `filter` holds an `or` group with a valid leaf and a leaf on a non-filterable column
- **THEN** the table applies no filter, a notice tells the user the filter was invalid and discarded, and the URL no longer contains `filter`

#### Scenario: Other params survive

- **WHEN** `filter` is invalid but `search=acme` and `sort=name` are valid
- **THEN** search and sort are applied and only `filter` is removed from the URL

#### Scenario: Text column with a comparison operator

- **WHEN** `filter` holds `{"and":[{"c":"name","o":"greaterThan","v":"a"}]}` and `name` is a `text` column
- **THEN** the whole filter is discarded with a notice and the URL no longer contains `filter`

#### Scenario: Free-text leaf on a relation column

- **WHEN** `filter` holds `{"and":[{"c":"legalEntity.name","o":"contains","v":"acme"}]}` and that column has the `relation` filter type
- **THEN** the whole filter is discarded with a notice and the URL no longer contains `filter`

### Requirement: Per-type value rules SHALL be injectable into the parser

The parser SHALL receive per-type value rules as an input keyed by column type, so a later change can add type-aware rules without reshaping the parser. The operators and value rules of a column SHALL come from its filter type, and the parser MUST accept `and` and `or` groups. With no rule injected for a type, value checking MUST be limited to the generic shape checks of the operator.

#### Scenario: Injected rule rejects a value

- **WHEN** a rule is injected for type `date` that rejects non-ISO strings and the filter has `{"c":"createdAt","o":"between","v":["yesterday",""]}`
- **THEN** the filter is rejected as invalid

#### Scenario: No rule injected

- **WHEN** no rule is injected for the column type
- **THEN** the parser accepts any value that satisfies the generic checks and the operator allow-list

#### Scenario: Rules come from the static column

- **WHEN** a statically declared column has the `number` filter type and the leaf is `{"c":"amount","o":"between","v":["1","2"]}`
- **THEN** the parser applies the `number` operator set and value rule without any rule injected by the caller

## ADDED Requirements

### Requirement: A relation leaf SHALL wait for its target lookup before the first fetch

A leaf over a `relation` column is reported by the parser as pending. The route resolver MUST NOT fetch the first page while one is pending. The list component then looks up the ids with its relation sources: all found, it hydrates the filter with names; any missing, it discards the WHOLE filter with a visible notice and rewrites the URL without `filter`. The only fetch runs after that.

#### Scenario: All ids exist

- **WHEN** the URL carries a relation leaf over two ids that both exist
- **THEN** the resolver does not fetch, the list resolves the ids, the chip shows the two names, and one fetch runs already filtered

#### Scenario: One id is missing

- **WHEN** the URL carries a relation leaf over two ids and one no longer exists
- **THEN** the filter is discarded whole with a notice, `filter` leaves the URL, and the only fetch runs without it

#### Scenario: Lookup is not needed without a relation leaf

- **WHEN** the filter holds no relation leaf
- **THEN** the first fetch runs without waiting for any lookup
