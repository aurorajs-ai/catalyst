## Purpose

Widget permission gating lets dashboard authors declare which session permissions a widget requires
to appear, so a catalog or dashboard never shows a widget whose data the current user cannot read.
This capability defines the require-all semantics for single or multiple permissions, establishes
that this gating is a client-side visibility filter only — never a substitute for the server-side
`@Auth` check that actually protects the data — and documents the convention that a widget's
declared permission mirrors the permission(s) guarding the operations its data source consumes.

## Introduction

Widget permission gating allows dashboard authors to control which widgets appear for users based on their session permissions. This spec defines the permission model, the semantics of visibility (all-required), and the convention that widget permissions match the operations they consume for consistency.

## Requirements

### Requirement: Widget permission accepts one or many permissions with require-all semantics
A widget definition's `permission` SHALL accept either a single permission string or an array of strings, and the catalog SHALL show the widget only when the session holds ALL listed permissions.

#### Scenario: Single permission held
- **WHEN** a widget declares `permission: 'iam.account.get'` and the session holds it
- **THEN** the widget is shown in the catalog and dashboard

#### Scenario: Array requires all
- **WHEN** a widget declares `permission: ['invoice.sum', 'feature.premium']` and the session holds only `invoice.sum`
- **THEN** the widget is hidden

#### Scenario: Array, all held
- **WHEN** a widget declares `permission: ['invoice.sum', 'invoice.count']` and the session holds both
- **THEN** the widget is shown

#### Scenario: No permission declared
- **WHEN** a widget declares no `permission`
- **THEN** the widget is always shown (subject to the existing readiness gate)

### Requirement: Widget permission is a visibility filter, not a security boundary
The widget `permission` SHALL govern only catalog/dashboard visibility on the client, and SHALL NOT be relied upon to protect data; the server-side `@Auth` on the consumed operation is the security boundary.

#### Scenario: Hidden widget, data still protected
- **WHEN** a user lacks a widget's permission so the widget is hidden, but calls the underlying operation directly
- **THEN** the server `@Auth` rejects the call (403) independently of the widget's visibility

### Requirement: Widget permission mirrors the consumed operation permission by convention
A widget SHALL, by convention, set its `permission` to the `@Auth` permission(s) of the operation(s) its data source consumes, so visibility coincides with data access and no shown widget returns 403.

#### Scenario: Visibility coincides with access
- **WHEN** a widget consumes an operation guarded by `iam.account.get`
- **THEN** its `permission` is `iam.account.get`, so it is shown exactly to sessions that can read its data

#### Scenario: Multi-operation widget
- **WHEN** a widget consumes two operations guarded by different permissions
- **THEN** its `permission` lists both, so it is shown only to sessions that can read all of its sources
