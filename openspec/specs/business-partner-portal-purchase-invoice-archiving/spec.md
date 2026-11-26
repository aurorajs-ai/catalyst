# business-partner-portal-purchase-invoice-archiving Specification

## Purpose

Defines how a legal entity of the business partner portal chooses the file storage its purchase invoices are
archived to.

## Requirements

### Requirement: A legal entity references the file storage it archives to

A legal entity SHALL carry an optional `archiveFileStorageId` that references a file storage of the `tools`
catalog with a real foreign key that restricts deletion. A value that is not an existing file storage SHALL be rejected.
There SHALL be no uniqueness: one file storage MAY serve several legal entities. A null value SHALL mean the legal entity
has no archive file storage configured. The legal entity create and update inputs and its reads SHALL expose the field.

#### Scenario: Linking a file storage

- **WHEN** a legal entity is updated with the id of an existing file storage
- **THEN** the legal entity reads back that `archiveFileStorageId`

#### Scenario: A file storage shared by two legal entities

- **WHEN** two legal entities are saved with the same `archiveFileStorageId`
- **THEN** both are accepted

#### Scenario: An unknown file storage

- **WHEN** a legal entity is saved with an `archiveFileStorageId` that is not in the catalog
- **THEN** the save is rejected and the legal entity is unchanged

#### Scenario: A linked file storage cannot be removed

- **WHEN** an administrator deletes a file storage referenced by a legal entity
- **THEN** the deletion is rejected as in use and the link is unchanged
