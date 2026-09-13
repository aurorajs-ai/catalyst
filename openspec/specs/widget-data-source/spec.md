## Purpose

A widget data source is the pluggable contract that supplies a widget archetype with the data it
renders, without the archetype ever importing bounded-context code to obtain it. This capability
defines the two supported source kinds — a declarative GraphQL source whose operation is visible
and auditable at the definition site, and a raw Observable escape hatch for cases a single GraphQL
operation cannot express — plus the constraint that sources return small, server-aggregated results
rather than raw rows, and the normalized loading/value/error state the runner exposes so every
archetype renders those states consistently.

## Introduction

Widget data sources are the pluggable contracts that supply data to archetypes. This spec defines how data sources are declared, the types of sources supported (GraphQL and Observable), and how the framework exposes normalized state (loading, value, error) to ensure consistent rendering across all archetypes.

## Requirements

### Requirement: A widget data source is a BC-supplied port
A widget data source SHALL be supplied by the consuming bounded context as widget config, and an archetype in `@aurora` SHALL NOT import bounded-context code to obtain its data.

#### Scenario: Archetype stays BC-agnostic
- **WHEN** a BC publishes a widget that reads its own data
- **THEN** the BC provides the data source in the widget config and the archetype consumes it without importing the BC

### Requirement: The declarative data source exposes the operation explicitly
The framework SHALL support a declarative GraphQL data source that names its document, variables, and a mapper, so the operation and its cost are visible and auditable at the definition site.

#### Scenario: Declarative GraphQL source
- **WHEN** a widget declares a `graphql` data source with a document, variables, and a `map` function
- **THEN** the runner executes that operation and the archetype renders the mapped result

#### Scenario: Operation is inspectable
- **WHEN** a reviewer reads a widget definition that uses a declarative source
- **THEN** the underlying operation (e.g. paginate, count, sum) is visible in the definition without reading the archetype

### Requirement: A raw observable escape hatch is supported
The framework SHALL support an `observable` data source that connects to an arbitrary `Observable`, for sources that are not a single GraphQL operation.

#### Scenario: Observable source
- **WHEN** a widget declares an `observable` data source whose `connect` returns an Observable
- **THEN** the runner subscribes to it and the archetype renders its emissions

### Requirement: Data sources return bounded, server-aggregated results
A widget data source SHALL return scalars or small bounded series produced by server-side aggregation, and SHALL NOT fetch raw rows or use a large page limit to compute results on the client.

#### Scenario: Server-side count, no rows shipped
- **WHEN** a Stat widget needs a total count
- **THEN** its data source obtains the count via a server-side aggregation (e.g. paginate with limit 0) rather than fetching all rows to count on the client

#### Scenario: Table preview is bounded
- **WHEN** a Table widget previews rows
- **THEN** its data source requests at most the preview's N rows, never the full set

### Requirement: The runner exposes normalized loading, value, and error states
The data-source runner SHALL expose normalized loading, value, and error states that archetypes render uniformly, so every archetype handles those states the same way.

#### Scenario: Loading then value
- **WHEN** a data source is executing and then resolves
- **THEN** the archetype shows a loading state during execution and the value once resolved

#### Scenario: Error state
- **WHEN** a data source fails
- **THEN** the archetype shows an error state rather than a broken or empty render
