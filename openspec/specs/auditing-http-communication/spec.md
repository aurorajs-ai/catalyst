# auditing-http-communication Specification

## Purpose

Records the outbound HTTP calls that integrations declare as monitored. Each record holds who made
the call, with which result and, at payload level, what was sent and received with secrets masked.
The capability also covers how the log is read in the application and how long it is kept.

## Requirements

### Requirement: Only calls of a declared integration are recorded

The backend SHALL record an outbound HTTP call only when the call goes through a monitored client
created from an integration declaration. The declaration holds a system name, a capture level
(`METADATA` or `PAYLOAD`) and optional masked body fields. A call made with any other HTTP client
SHALL NOT be recorded.

#### Scenario: A declared integration call is recorded

- **GIVEN** a monitored client declared with system `sap` and level `METADATA`
- **WHEN** it sends a GET to an OData URL and receives HTTP 200
- **THEN** one communication record exists with system `sap`, capture level `METADATA`, method `GET`, the full URL, status `200` and a non-negative duration in milliseconds

#### Scenario: An undeclared client is not recorded

- **GIVEN** an HTTP call made with a client that was not created from an integration declaration
- **WHEN** the call completes
- **THEN** no communication record is written for it

### Requirement: The integrations of this change are declared with fixed levels

The backend SHALL monitor these integrations at these levels:

- SAP OData client, public-cloud token adapter and Event Mesh consumer: system `sap`, `PAYLOAD`.
- northwind push, SAP auth and Datasphere: system `northwind`, `PAYLOAD`.
- Google mailbox token: system `google`, `METADATA`.
- Microsoft mailbox reader, token cache and outbound transport: system `microsoft-graph`, `PAYLOAD`.
- Anthropic and OpenAI-compatible model calls: systems `anthropic` and `openai-compatible`, `METADATA`.

#### Scenario: The Google token request stores no body

- **WHEN** the Google mailbox reader requests an access token
- **THEN** a record with system `google` and capture level `METADATA` exists
- **AND** its headers and bodies are null

#### Scenario: An AI SDK call is recorded through its fetch at metadata level

- **WHEN** the tools assistant calls the Anthropic messages API
- **THEN** a record with system `anthropic`, method `POST` and capture level `METADATA` exists
- **AND** its headers and bodies are null

#### Scenario: The SAP insecure-TLS option keeps working

- **GIVEN** `SAP_CONNECTION_INSECURE_TLS=true` and an S/4 endpoint with a self-signed certificate
- **WHEN** the SAP client fetches an entity
- **THEN** the call succeeds as before and is recorded with system `sap`

### Requirement: A record holds the call outcome and its identity

Each record SHALL hold:

- the system, capture level, method, URL and HTTP status (null when no response arrived);
- the duration in milliseconds from the start of the call (when it ends is set by the duration scenario);
- the error message when the call failed;
- the business key;
- the instant the call started;
- the identity: actor kind and id, impersonator, tenant ids (never null) and correlation id.

The identity is read from the request context at the start of the call.

#### Scenario: Duration ends with the body at PAYLOAD and with the headers for fetch at METADATA

- **WHEN** a call is monitored at `PAYLOAD` level
- **THEN** its duration ends when the response body is complete
- **WHEN** a `fetch` call is monitored at `METADATA` level
- **THEN** its duration ends when the response headers arrive

#### Scenario: A call made for an authenticated account

- **GIVEN** an account authenticated in an open request context with tenants `[t1]` and correlation id `c1`
- **WHEN** a monitored call is made
- **THEN** the record carries actor kind `ACCOUNT`, the account id, tenant ids `[t1]` and correlation id `c1`

#### Scenario: A call made by a system job

- **GIVEN** a scheduled job running under a system context with no tenants
- **WHEN** it makes a monitored call
- **THEN** the record carries actor kind `SYSTEM`, the declared system id and an empty tenant list

#### Scenario: A call that fails without a response

- **WHEN** a monitored call fails with a connection error before any response
- **THEN** the caller receives the same error it would receive without monitoring
- **AND** the record has a null status and an error message describing the failure

#### Scenario: A call answered with an error status

- **WHEN** a monitored call receives HTTP 500
- **THEN** the record has status `500` and the caller receives the same response or error as without monitoring

### Requirement: A call outside a request context is not recorded

When a monitored call runs with no open request context, the real call SHALL proceed unchanged, no
record SHALL be written, and a warning naming the system SHALL be logged. No identity SHALL be
invented for the record.

#### Scenario: Monitored call without context

- **GIVEN** no request context is open
- **WHEN** a monitored client of system `northwind` makes a call
- **THEN** the call returns its normal result
- **AND** no communication record is written and a warning naming `northwind` is logged

### Requirement: Payload level stores headers with sensitive headers always masked

At `PAYLOAD` level the record SHALL store the request and response headers. The values of
`authorization`, `proxy-authorization`, `cookie`, `set-cookie` and `x-api-key` SHALL always be
stored as `[masked]`, whatever the header case. At `METADATA` level no header SHALL be stored.

#### Scenario: Authorization header masked

- **GIVEN** a `PAYLOAD` integration
- **WHEN** a call is sent with header `Authorization: Bearer abc` and `X-Request-Id: r1`
- **THEN** the stored request headers hold `[masked]` for the authorization header and `r1` for the request id

#### Scenario: Metadata level stores no headers

- **GIVEN** a `METADATA` integration
- **WHEN** a call is recorded
- **THEN** its request and response headers are null

### Requirement: Declared body fields are masked by key name

At `PAYLOAD` level, each key listed in the integration's masked body fields SHALL have its value
replaced by `[masked]`, at any depth. This applies to JSON bodies and to
`application/x-www-form-urlencoded` bodies. A text body that is neither JSON nor form-urlencoded (XML,
plain text, event stream) SHALL be stored without key masking. This limit is documented.

#### Scenario: Nested JSON field masked

- **GIVEN** masked body fields `[access_token]`
- **WHEN** the response body is `{"data":{"access_token":"x","expires_in":3600}}`
- **THEN** the stored response body holds `"access_token":"[masked]"` and `"expires_in":3600`

#### Scenario: Form-urlencoded field masked

- **GIVEN** masked body fields `[client_secret]`
- **WHEN** the request body is `grant_type=client_credentials&client_secret=s3cr3t`
- **THEN** the stored request body is `grant_type=client_credentials&client_secret=%5Bmasked%5D` (form-encoded `[masked]`) and does not contain `s3cr3t`

#### Scenario: Plain-text body that names no declared field is stored as received

- **GIVEN** masked body fields `[password]` and a response with content type `text/xml` that does not contain `password`
- **WHEN** the call is recorded
- **THEN** the response body is stored as received

### Requirement: Each body is truncated to 64 KiB after masking

At `PAYLOAD` level, each stored body SHALL be at most 65,536 bytes of UTF-8 text, cut on a character
boundary. Masking SHALL be applied before truncation. The record SHALL keep the original byte size
of each body and a flag saying whether it was truncated. Two kinds of body SHALL NOT be stored, and
only their size is kept: a binary body (a content type that is not text, JSON, XML or form), and a
text body larger than 8 MiB, which is too large to mask safely.

#### Scenario: Large body truncated

- **WHEN** a monitored call receives a 200,000-byte JSON response
- **THEN** the stored response body is at most 65,536 bytes and ends on a whole UTF-8 character
- **AND** the response body size is `200000` and the response truncated flag is true

#### Scenario: Small body kept whole

- **WHEN** a monitored call sends a 1,000-byte request body
- **THEN** the stored request body is complete, the request body size is `1000` and the truncated flag is false

#### Scenario: Binary body is not stored

- **WHEN** a monitored call downloads a 300,000-byte `application/pdf` attachment
- **THEN** the response body is null, the response body size is `300000` and the call result is unaffected

#### Scenario: Oversized text body is never stored unmasked

- **GIVEN** masked body fields `[access_token]`
- **WHEN** a monitored call receives a 9 MiB JSON response
- **THEN** the response body is null, the response body size is recorded and the truncated flag is true

### Requirement: A body that cannot be masked by key is not stored

When the declaration lists masked body fields, a body that cannot be masked by key (text that is not
JSON or form, or JSON that does not parse) SHALL NOT be stored if its text contains any declared
field name: the body is null, the size is kept and the truncated flag is true. A leading byte order
mark SHALL NOT stop a JSON body from being masked, and a body re-serialized from an already-parsed
object SHALL be treated as JSON.

#### Scenario: Body that cannot be masked and names a declared field is omitted

- **GIVEN** masked body fields `[access_token]`
- **WHEN** a monitored call receives a `text/xml` response containing `<access_token>`
- **THEN** the response body is null, its size is recorded and the truncated flag is true

#### Scenario: Unmaskable body without a declared name is kept

- **GIVEN** masked body fields `[access_token]`
- **WHEN** a monitored call receives a `text/plain` response that names none of them
- **THEN** the response body is stored as received

#### Scenario: Body with a byte order mark is masked

- **GIVEN** masked body fields `[access_token]`
- **WHEN** a monitored call receives a JSON response that starts with U+FEFF
- **THEN** the stored body has `access_token` masked

### Requirement: A body labelled as a form is checked before it is trusted

A body labelled as a form that is not well formed (it starts with `{`, `[` or `<`) SHALL count as
not a form: JSON is masked by key and anything else follows the fail-closed rule. A form with an
unmasked entry whose decoded key or value still names a declared field SHALL NOT be stored, and that
verdict SHALL NOT be overridden by a check of the raw encoded text. An unmasked JSON string value
that names a declared field SHALL also make the body not stored.

#### Scenario: String body labelled as a form is not trusted as a form

- **GIVEN** masked body fields `[access_token]`
- **WHEN** a monitored call posts the string `{"access_token":"x"}` without a Content-Type, so axios labels it `application/x-www-form-urlencoded`
- **THEN** the request body is stored masked by key: `{"access_token":"[masked]"}`

#### Scenario: XML labelled as a form that names a declared field is omitted

- **GIVEN** masked body fields `[access_token]`
- **WHEN** a monitored call posts XML naming the field without a Content-Type
- **THEN** the request body is null, its size is recorded and the truncated flag is true

#### Scenario: Percent-encoded declared name in a form is omitted

- **GIVEN** masked body fields `[access_token]`
- **WHEN** a form body is `note=access%5Ftoken%3DSECRET` or `access%5Ftoken=SECRET&note=access%5Ftoken`
- **THEN** the body is null, its size is recorded and the truncated flag is true

#### Scenario: JSON value that names a declared field is omitted

- **GIVEN** masked body fields `[access_token]`
- **WHEN** a JSON body is `{"note":"access_token=SECRET"}` or holds stringified JSON naming the field in a value
- **THEN** the body is null, its size is recorded and the truncated flag is true

#### Scenario: Form whose unmasked entry still names a declared field is omitted

- **GIVEN** masked body fields `[access_token]`
- **WHEN** a form body has an entry that is not masked but whose key or value contains `access_token`
- **THEN** the body is null, its size is recorded and the truncated flag is true

### Requirement: The fetch capture stops reading at the ceiling

While reading a response body through `fetch`, the capture SHALL stop and cancel its branch once it
passes the 8 MiB ceiling, so memory stays bounded however long the caller takes to read the body.

#### Scenario: Fetch capture stops at the ceiling

- **WHEN** a monitored `fetch` response is a text stream far above 8 MiB and the caller reads it all
- **THEN** the caller receives every byte, the capture branch is cancelled once past the ceiling and the record has a null body with the truncated flag true

### Requirement: Calls can carry a business key

A caller SHALL be able to run code inside a business-key scope. Every monitored call made inside the
scope, including calls made inside an SDK, SHALL be recorded with that key. A call made outside any
scope SHALL have a null business key.

#### Scenario: Key applied to every call in the scope

- **WHEN** a caller runs a northwind push of shipment `2026/000123` inside a business-key scope with key `2026/000123`
- **THEN** every record written for calls inside that scope carries business key `2026/000123`

#### Scenario: Call outside a scope

- **WHEN** a monitored call is made outside any business-key scope
- **THEN** its record has a null business key

### Requirement: Recording never breaks or delays the real call

Capturing and writing a record SHALL run outside the real call. A capture or write failure SHALL be
logged and SHALL NOT be thrown into the caller. The caller SHALL NOT wait for the record to be
written. Records SHALL be written in batches, and the pending queue SHALL be bounded. When the queue
is full, new records SHALL be dropped and the drop SHALL be logged.

#### Scenario: Database unavailable for the log

- **GIVEN** the insert of communication records fails
- **WHEN** a monitored call completes
- **THEN** the caller receives the call's normal result
- **AND** the write failure is logged

#### Scenario: A failed write does not log the record content

- **GIVEN** the insert of a chunk fails with an error that embeds the statement and its parameters
- **WHEN** the failure is logged
- **THEN** the log line holds the record count and the driver's code and constraint, and none of the bodies or headers of the chunk

#### Scenario: A NUL character does not fail the batch

- **GIVEN** a monitored call whose body, URL or error text contains U+0000
- **WHEN** the record is built
- **THEN** each U+0000 is stored as U+FFFD and the batch holding the record is written

#### Scenario: Caller does not wait for the write

- **GIVEN** the record write takes longer than the external call
- **WHEN** a monitored call completes
- **THEN** the caller resumes as soon as the external response is complete, before the record is persisted

#### Scenario: Full queue drops records visibly

- **GIVEN** the pending queue holds its maximum number of records
- **WHEN** another monitored call completes
- **THEN** that record is dropped, a warning reporting the dropped count is logged, and the call result is unaffected

#### Scenario: Pending records are flushed on shutdown

- **GIVEN** records are pending in the queue
- **WHEN** the application closes through Nest's graceful shutdown (`app.close()`)
- **THEN** the pending records are written before the database connection closes

A SIGTERM that does not run Nest's shutdown hooks MAY lose the records buffered since the last flush, at most one flush interval.

### Requirement: The communication log is read-only through every transport

The `auditing/http-communication` module SHALL expose only read operations (find by id, find, get,
paginate, count) over REST and GraphQL. It SHALL NOT expose any create, insert, update, upsert,
increment or delete operation in its API or UI layers. Implements the immutability principle of PRD
doc-17.

#### Scenario: No write mutation exists in the GraphQL schema

- **WHEN** the generated GraphQL schema is inspected
- **THEN** it declares no mutation whose name starts with `auditingCreate`, `auditingInsert`, `auditingUpdate`, `auditingUpsert` or `auditingDelete` for the http-communication module

#### Scenario: No write route exists over REST

- **WHEN** a client sends a POST to `auditing/http-communication/create`, or a PUT or DELETE to any `auditing/http-communication` route
- **THEN** the backend answers that the route does not exist

### Requirement: Reading the communication log requires its own permission

Every read endpoint of `auditing/http-communication` SHALL require the permission
`auditing.httpCommunication.get`. Reads SHALL NOT be scoped by the caller's tenants.

#### Scenario: A caller without the permission is refused

- **GIVEN** an authenticated account without `auditing.httpCommunication.get`
- **WHEN** it paginates the communication records
- **THEN** the request is rejected with HTTP 403 and no record is returned

#### Scenario: A caller with the permission sees system records

- **GIVEN** an account holding `auditing.httpCommunication.get` and a record written by a system actor with no tenants
- **WHEN** it paginates the communication records
- **THEN** the system record is in the result

### Requirement: The log is searchable by business key and system

The `auditing/http-communication` table SHALL carry a sequential `rowId`, an index on the business key and a composite
index on `(system, startedAt)`. The admin application SHALL offer a read-only list that can be
searched by business key (a contains match, the only column of the free-text search) and filtered by system. It SHALL also offer a read-only detail showing the
headers, the bodies, their sizes and the truncated flags. Neither screen SHALL offer a new, edit or
delete action.

#### Scenario: Default order of the list

- **GIVEN** records written in a flush, with different `startedAt`
- **WHEN** a user opens the list without choosing a sort
- **THEN** the records are listed by `rowId` descending (write order), and `startedAt` is a visible, sortable column

#### Scenario: Search by business key

- **GIVEN** records with business keys `2026/000123` and `2026/000124`
- **WHEN** a user with `auditing.httpCommunication.get` searches the list for `2026/000123`
- **THEN** the records whose business key contains the term are listed, and no record matches through another column (the business key is the only column the list search covers)

#### Scenario: The indexes exist after migration

- **WHEN** the migrations of the change are applied
- **THEN** the database holds an index on `business_key` and one on `(system, started_at)` of the http-communication table

#### Scenario: Detail tells an omitted body from an uncaptured one

- **WHEN** a user opens a record whose body is null with the truncated flag true, and one of `METADATA` level
- **THEN** the first shows the body as "not stored" and the second as "not captured"

#### Scenario: Detail shows the masked payload

- **WHEN** a user opens the detail of a `PAYLOAD` record
- **THEN** the screen shows its request and response headers and bodies as stored, with `[masked]` values, the body sizes and the truncated flags, and offers no edit or delete action

### Requirement: Retention is configured through its own key-value key

The retention SHALL be read from the key-value key `auditing.httpCommunication.retentionDays` (type
`NUMBER`), seeded at boot with `30` and independent of `auditing.retentionDays`. A reboot SHALL NOT
overwrite a value an operator changed.

#### Scenario: First boot seeds the default

- **GIVEN** a database without `auditing.httpCommunication.retentionDays`
- **WHEN** the backend boots
- **THEN** the key exists with type `NUMBER` and value `30`

#### Scenario: An operator value survives a reboot

- **GIVEN** an operator set `auditing.httpCommunication.retentionDays` to `7`
- **WHEN** the backend boots again
- **THEN** the key still holds `7`

### Requirement: A daily purge deletes expired communication records in batches

Once a day the purge SHALL delete every record whose `createdAt` is older than the configured
retention. It SHALL work in bounded batches of ids selected and deleted inside the database, without
loading rows into the application, under an advisory lock. Mirrors `BR-TOOLS-ASSISTANT-CONVERSATION-001`.

#### Scenario: Expired records deleted, recent kept

- **GIVEN** retention `30` and records created 31 and 29 days ago
- **WHEN** the purge runs
- **THEN** the 31-day-old records no longer exist and the 29-day-old records still exist

#### Scenario: A second instance does not purge concurrently

- **GIVEN** one instance holds the communication purge advisory lock
- **WHEN** a second instance starts the purge
- **THEN** the second instance deletes nothing and ends

### Requirement: An unusable retention value deletes nothing

When `auditing.httpCommunication.retentionDays` is missing, inactive, not a number, not an integer
or lower than `1`, the purge SHALL delete nothing and SHALL log a warning naming the key.

#### Scenario: Zero value

- **GIVEN** `auditing.httpCommunication.retentionDays` holds `0`
- **WHEN** the purge runs
- **THEN** no record is deleted and a warning names `auditing.httpCommunication.retentionDays`

### Requirement: HTTP monitoring can be switched off with an environment variable

The backend SHALL read `AUDITING_HTTP_COMMUNICATION_ENABLED` once at boot. Absent or `true` enables
recording. `false` disables it and logs one boot line saying so. Any other value SHALL fail the boot,
naming the variable. When disabled, monitored clients SHALL still make the real call and SHALL record nothing.
The switch SHALL NOT affect data-change auditing or the retention purge. The backend SHALL accept no
other variable name for this switch. Implements BR-AUDITING-HTTP-COMMUNICATION-005.

#### Scenario: Disabled monitoring records nothing

- **GIVEN** a backend booted with `AUDITING_HTTP_COMMUNICATION_ENABLED=false`
- **WHEN** a monitored client makes a call
- **THEN** the call returns its normal result and no communication record is written

#### Scenario: Invalid value fails the boot

- **GIVEN** `AUDITING_HTTP_COMMUNICATION_ENABLED=yes`
- **WHEN** the backend boots
- **THEN** the boot fails with an error naming `AUDITING_HTTP_COMMUNICATION_ENABLED` and the value `yes`

#### Scenario: Data-change auditing is independent

- **GIVEN** `AUDITING_HTTP_COMMUNICATION_ENABLED=false` and `AUDITING_DATA_CHANGE_ENABLED` absent
- **WHEN** an audited entity is updated
- **THEN** a data-change record of the update exists

#### Scenario: The purge keeps running while disabled

- **GIVEN** `AUDITING_HTTP_COMMUNICATION_ENABLED=false`, retention `30` and records created 31 days ago
- **WHEN** the purge runs
- **THEN** the 31-day-old records no longer exist

### Requirement: The record holds nothing for future integrator pieces

The communication record SHALL hold no column for reprocessing, retries, tags, linked communications
or an external-system catalog. Implements principle 2 of PRD doc-17.

#### Scenario: Schema inspection

- **WHEN** the http-communication table is inspected
- **THEN** it has no column named `is_reprocessing`, `original_communication_id`, `tags`, `event`, `updated_at` or `deleted_at`
