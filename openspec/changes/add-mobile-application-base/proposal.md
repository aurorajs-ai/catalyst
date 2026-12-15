# Proposal

## Why

Catalyst has no base for mobile applications, so every solution with field users would build sign-in, navigation, theming and camera access from zero. The trigger is the migration of Orion, whose Flutter application (`avvale/orion-app`) serves drivers and loaders through guided processes. Backlog task: T-497.

## What Changes

- Add `mobile/`, an Ionic 9 + Angular 22 + Capacitor 9 workspace for Android and iOS, with the layering of `frontend/` and a structure organized by user profile and process instead of by entity.
- Sign users in through the system browser with authorization code + PKCE, and keep the session in the secure storage of the device.
- Show each user only the processes their permissions allow; a user with one process lands directly on it.
- Let a project choose a palette (colours, fonts) and a style (shape: radius, height, border, shadow) by configuration, without editing components. Ship two example styles.
- Add a reference process over `fixture/stateful-item`: list pending items, resolve one with a quantity and a photo, confirm, and see the new state.
- Move to `packages/core-front` only the UI-free code that both applications use.
- Add a pinned `mobile-mcp` server to the harness, after reviewing it, and a `catalyst-mobile` skill written from what the implementation proves.

Out of scope: CLI, `catalyst new` and screen generation for mobile; offline mode; push notifications; GPS; scanner; store publication.

## Capabilities

### New Capabilities

- `mobile-application-shell`: the mobile workspace, its supported platforms, its navigation and data freshness, and its isolation from generated projects.
- `mobile-authentication`: sign-in, session storage, renewal and sign-out on a device.
- `mobile-theming`: per-project palette and style selection.
- `mobile-guided-process`: access to processes by permission, and the behaviour of a guided process, with its reference implementation.

### Modified Capabilities

- `core-front-workspace-package`: the package serves two applications, so it must stay free of UI and resolve shared dependencies once for each consumer.

## Processes affected

None

## Business rules affected

- `BR-OAUTH-AUTHCODE-008` — mantiene. It already accepts an `http` loopback redirect on any port (local development) and an exact `https` redirect (dev, QA, production). No custom URL scheme is introduced.
- `BR-OAUTH-AUTHCODE-003`, `BR-OAUTH-AUTHCODE-004` — mantiene. The application redeems the code with the same `redirect_uri` and its PKCE verifier.
- `BR-OAUTH-APPLICATION-002` — mantiene. The mobile application is a public client (`NONE`); no credential ships inside it.
- `BR-OAUTH-HUBSESSION-006` — mantiene. Sign-out returns to the origin of the registered redirect.
- `BR-AUTOMATION-STATE-MACHINE-003`, `BR-AUTOMATION-STATE-MACHINE-004`, `BR-AUTOMATION-STATE-MACHINE-011` — mantiene. The reference process changes state only through the port, as a manual transition that requires an authorized role.

## Harness rules applicable

- `HR-BARRELS-005` — COMPLY: `mobile/src` follows the same barrel convention, and backend imports go through barrels.
- `HR-BRIDGES-004` — COMPLY: the fixture reaches `automation` and `storage-account` only through existing `@bridges/` ports.
- `HR-CODEGEN-001` — COMPLY: the fixture YAML changes first; generated files are reconciled through `.origin`.
- `HR-FLOWS-001` — COMPLY: the resolve operation is one composite handler.
- `HR-MODULES-001` — COMPLY: the operation lives in the existing `stateful-item` module.
- `HR-PERSISTENCE-001` — COMPLY: the update goes through the existing update service.
- `HR-PORTS-001` — COMPLY: framework code in `mobile/` depends on ports; the application binds the adapters.
- `HR-ACL-001` — COMPLY: canonical types, no double cast.
- `HR-ARTIFACTS-001` — COMPLY: the generated theme files have a drift test.

## Impact

- **New**: `mobile/`, `.claude/skills/catalyst-mobile/`, one CI workflow, one entry in `.mcp.json`.
- **Changed**: `packages/core-front/`, the matching files of `frontend/src/@aurora/` (re-exports, same public surface), `blueprint/fixture/stateful-item.module.yaml` and its generated code with one migration, root `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml`, `scripts/theme/`, `scripts/check-peer-singleton.ts`, and `scripts/packager/monorepo.mjs` (to keep mobile out of generated projects).
- **Configuration per environment**: one public OAuth application, the Capacitor origins in `APP_CORS_ORIGIN`, and two association files on the web domain.
- **Developer machine**: JDK 21, Android platform 37 with build tools, and Xcode for iOS.
