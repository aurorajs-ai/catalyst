# Proposal

## Why

A process step names a screen (`screen: fiscal.tax`) while the guided action of that screen names it with
another identifier (`route: /fiscal/tax`), and the step does not say whether the user creates or opens. A
process therefore cannot be read as a sequence of actions, which is what the ontological layer
(doc-18) needs. Measured on 2026-12-12: 32 of the 41 steps of catalyst match an action on the same route;
9 have no action at all.

## What Changes

- **BREAKING**: a process step declares `action: <id>`, the id of a guided action of
  `blueprint/<bc>/actions.yaml` of the same bounded context, and MAY declare `optional: true`. The key
  `screen` is removed; `processes:validate` rejects it with an error that names the migration.
- `processes:validate` checks every step of an `active` process against the action ids of its bounded
  context. A `planned` or `retired` process only needs a kebab-case id, as today it only needs a shaped
  screen. The validator no longer reads the navigation tree: `manual:compile` already validates the route
  of every action.
- The process reader (`scripts/processes/catalog.ts`) and the manual dossier expose `action` instead of
  `screen`.
- Nine new `open` actions, labelled in `es` and `en`, cover the steps that had none:
  `automation`: `state-machine-state`, `rules-engine-entity`, `rules-engine-field`,
  `rules-engine-operator`, `rules-engine-action-type`; `business-partner-portal`: `extraction-field`;
  `sap-integration`: `sap-pull-record`; `tools`: `custom-field-entity`, `custom-field-option`.
- Every `blueprint/<bc>/processes.yaml` of catalyst is migrated.
- The skill `catalyst-processes-guard`, the commands `/processes:*` and `docs/processes/README.md` describe
  a step as a reference to an action.
- The CLI template receives the same change through `scripts/packager/monorepo.mjs`, and
  `packages/cli/CHANGELOG.md` carries a BREAKING entry with the migration of a project's `processes.yaml`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `bc-process-catalog`: a step references a guided action instead of a screen; the reference check moves
  from the navigation tree to the action catalog of the bounded context.

## Processes affected

Every step of these processes changes its reference from a screen to the action of that screen; the goal,
the order of the steps, `optional`, `rules` and `status` stay the same:

- `automation.shape-lifecycle` — changes
- `automation.author-decision-table` — changes
- `business-partner-portal.configure-extraction-profile` — changes
- `business-partner-portal.onboard-supplier` — changes
- `business-partner-portal.set-up-legal-entity` — changes
- `business-partner-portal.review-supplier-invoice` — changes
- `common.complete-country-geography` — changes
- `fiscal.configure-tax` — changes
- `hub.register-app` — changes
- `iam.grant-access` — changes
- `o-auth.register-application` — changes
- `sap-integration.extract-business-object` — changes
- `tools.set-up-custom-field` — changes

## Business rules affected

- `BR-TOOLS-ASSISTANT-USAGE-004` — mantiene. The nine new `open` actions are declared actions of their
  screens, so the assistant offers them under the same rule: only to an account that may open the screen,
  and it never submits a form.

## Harness rules applicable

None. No active harness rule has a `byPath` pattern that matches `scripts/processes/`, `scripts/manual/`,
`blueprint/<bc>/*.yaml`, `.claude/`, `docs/processes/` or `packages/cli/`.

## Impact

- Code: `scripts/processes/validate.ts`, `scripts/processes/catalog.ts`, their tests; `scripts/manual/`
  only through the reader it imports.
- Data: 9 `processes.yaml` files (13 processes) and 4 `actions.yaml` files (`automation`, `business-partner-portal`,
  `sap-integration`, `tools`).
- Harness: `.claude/skills/catalyst-processes-guard/`, `.claude/commands/processes/`, `docs/processes/`.
- CLI: the mirrored copy under `packages/cli/src/templates/monorepo/` and `packages/cli/CHANGELOG.md`. An
  installed project fails `processes:validate` after the upgrade until it migrates its `processes.yaml`.
