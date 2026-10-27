# business-partner-portal-mailbox-ingestion Specification

## Purpose

Defines how a business-partner-portal legal entity receives supplier invoices from a mailbox of the platform's
mailbox catalog: the reference it holds, which legal entities the scheduled ingestion reads, how a rejected
credential is reported and notified, the legal entity's own connection check, and what the admin screens show.

## Requirements

### Requirement: A legal entity references a catalog mailbox and stores no connection

A legal entity SHALL reference at most one mailbox of the `tools` catalog by its id, and a mailbox SHALL be linked to
at most one legal entity (a unique index on the reference), because the ingestion files every mail of the Inbox
under the legal entity that reads it. The legal entity SHALL NOT store a mail provider, a mailbox address, credentials or a
configuration-complete flag; its API SHALL neither accept nor return them. The reference SHALL be a declarative
cross-bounded-context persistence relation (HR-BRIDGES-003, E1/E2) backed by a real foreign key that restricts
deletion, so a legal entity can never point at a mailbox that does not exist, and a read MAY request the related
mailbox's name, address and inbound status, and never its secrets. Implements the new legal-entity ingestion rule declared by
this change (successor of BR-BPP-LEGAL-ENTITY-003).

#### Scenario: A mailbox already linked to another legal entity cannot be linked again

- **WHEN** legal entity A is linked to a mailbox and legal entity B is saved (created or updated) with the same mailbox id
- **THEN** the save of B is rejected with the framework's unique-constraint conflict (409) naming the `mailbox_id` column, and nothing is written

#### Scenario: The old mailbox fields are gone

- **WHEN** a client sends `mailboxCredentials` or `isConfigurationComplete` in a legal-entity GraphQL create or update
- **THEN** the request is rejected by GraphQL validation because the input type no longer declares the field

#### Scenario: A legal entity cannot reference a mailbox that does not exist

- **WHEN** a legal entity is saved with a mailbox id that is not in the catalog
- **THEN** the save fails on the foreign key and nothing is written

#### Scenario: A linked mailbox cannot be deleted

- **WHEN** the catalog deletes a mailbox that a legal entity references
- **THEN** the delete is rejected as in use and both the mailbox and the legal entity are unchanged

#### Scenario: Reading the linked mailbox exposes no secret

- **WHEN** a legal entity is read with its mailbox relation requested
- **THEN** the mailbox's name, address and inbound status are returned and its secrets are absent

### Requirement: The form offers only mailboxes that can receive

The legal-entity form SHALL let the administrator choose the mailbox among catalog mailboxes that have an inbound
provider, and SHALL let the administrator leave it empty. A mailbox with only an outbound direction SHALL NOT be
offered.

#### Scenario: An outbound-only mailbox is not offered

- **WHEN** the catalog holds one mailbox with an inbound direction and one with only an outbound direction
- **THEN** the legal-entity mailbox selector offers only the first

### Requirement: The scheduler enqueues every active legal entity with a SAP code and a mailbox

Each ingestion tick SHALL enqueue one job per legal entity that is active, has an `externalId` and references a
mailbox, and SHALL NOT read the mailbox catalog to decide.

#### Scenario: A legal entity without a mailbox is not enqueued

- **WHEN** an active legal entity with an `externalId` has no mailbox
- **THEN** the tick enqueues no job for it

#### Scenario: A legal entity without a SAP code is not enqueued

- **WHEN** an active legal entity with a mailbox has no `externalId`
- **THEN** the tick enqueues no job for it

### Requirement: The ingestion job reads only a mailbox whose inbound direction is usable

The job SHALL re-check that the legal entity is still active, has an `externalId` and references a mailbox, and SHALL
resolve the mailbox's inbound connection through the `tools` inbound port. When the mailbox has no inbound
direction or is in `CONNECTION_ERROR`, the job SHALL end as skipped without reading any mail, writing
anything or notifying anyone. When the mailbox's secret cannot be decrypted, the job SHALL handle it as rejected
credentials. Otherwise it SHALL read the mailbox with the resolved connection through the mailbox reading port,
creating documents through the single reception service (BR-BPP-SUPPLIER-DOCUMENT-009 unchanged).

#### Scenario: A mailbox in CONNECTION_ERROR is skipped quietly

- **WHEN** the job runs for a legal entity whose mailbox's inbound status is `CONNECTION_ERROR`
- **THEN** no mail is read, nothing is written and no notice is sent

#### Scenario: A verified mailbox is read

- **WHEN** the job runs for a legal entity whose mailbox's inbound status is `VERIFIED`
- **THEN** the pending mails of its Inbox are ingested and moved to the processed folder

### Requirement: Rejected credentials mark the mailbox and notify the legal entity that uses it

When the provider rejects the mailbox's credentials, while listing or while fetching an attachment, the job SHALL
report it through the `tools` inbound port, which sets the mailbox's inbound status to `CONNECTION_ERROR`, and SHALL
end without failing other legal entities' jobs. Only the report that made the transition SHALL send the
`INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` notice, to the subscribed contacts of the active legal entity that
references that mailbox; later reports SHALL send nothing. A transient failure (mailbox unreachable, provider
unavailable, folder not found) SHALL write nothing, send no notice and fail only that job.

#### Scenario: A mailbox whose password changed

- **WHEN** the job of the legal entity that uses the mailbox gets rejected credentials, and the job runs again on the next tick
- **THEN** the mailbox becomes `CONNECTION_ERROR` once, and the subscribed contacts of that legal entity receive exactly one notice

#### Scenario: A provider outage

- **WHEN** the provider is unavailable while the job lists the Inbox
- **THEN** the mailbox status is unchanged, no notice is sent and the job fails

#### Scenario: Fixing the mailbox resumes ingestion

- **WHEN** a mailbox in `CONNECTION_ERROR` gets a new inbound secret in the catalog, or passes the catalog's inbound test
- **THEN** the next tick reads it for the legal entity that references it, with no change to the legal entity

### Requirement: The legal entity's connection test checks only its own folders

The legal entity SHALL keep a connection test that resolves its linked mailbox through the `tools` inbound port and
checks, with that connection, that the `Inbox` and the processed folder the ingestion moves mails to both exist,
without touching any message. The test SHALL write nothing to the legal entity or to the mailbox — the mailbox's
status belongs to the catalog's own test — and SHALL report success, the failure category, or the reason the mailbox
is not usable (no mailbox, no inbound direction, `CONNECTION_ERROR`), with no secret in the response.

#### Scenario: The processed folder is missing

- **WHEN** the legal entity's test runs and the linked mailbox has no processed folder
- **THEN** the response reports folder not found and nothing is written

#### Scenario: No mailbox linked

- **WHEN** the legal entity's test runs for a legal entity without a mailbox
- **THEN** the response reports that no mailbox is linked, without connecting

### Requirement: The admin screens derive the incomplete configuration from the linked mailbox

The legal-entity list and detail SHALL show a legal entity's configuration as incomplete when it has no `externalId`,
no linked mailbox, or a linked mailbox whose inbound status is neither `CONFIGURED` nor `VERIFIED`, and as complete
otherwise. The detail banner SHALL say which of those is missing or failing.

#### Scenario: A failing mailbox shows as incomplete

- **WHEN** a legal entity with an `externalId` links a mailbox whose inbound status is `CONNECTION_ERROR`
- **THEN** the list shows its configuration as incomplete and the detail banner names the mailbox connection error

#### Scenario: A complete configuration

- **WHEN** a legal entity with an `externalId` links a mailbox whose inbound status is `VERIFIED`
- **THEN** the list shows its configuration as complete
