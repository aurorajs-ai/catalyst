# Tasks

Every implementation task starts from its failing test. Runners: design.md D10.

## 1. Prove the platform

- [x] 1.1 Install JDK 21, Android platform 37 with build tools, and Xcode; verify with `npx cap doctor`, `adb devices` and `xcodebuild -version`
- [x] 1.2 Create `mobile/` (`aurora-mobile`) with Angular 22, Ionic 9, Capacitor 9, zoneless change detection, Vitest and Prettier, and add it to `pnpm-workspace.yaml`; verify that build and test pass
- [x] 1.3 Build a two-page spike with a Signal Form; verify in the browser, on Android and on iOS that a kept page refreshes, the back gesture works and live reload works; record the results in design.md
- [ ] 1.4 Verify on Android and iOS the return from the system browser to an associated `https` domain, and on both the loopback return; stop and review design.md D4 and D5 if one fails

## 2. Isolation from generated projects

- [x] 2.1 Write failing packager tests: the scaffold has no `mobile` workspace entry, script, MCP server or skill
- [x] 2.2 Extend `scripts/packager/monorepo.mjs`, regenerate the mirror and verify that 2.1 and the drift check pass

## 3. Shared code in core-front

- [x] 3.1 Write a failing boundary test that rejects Spartan, Ionic, Capacitor and `environment` imports in `packages/core-front`, then add the lint rule and verify it passes
- [x] 3.2 Write failing tests in the package for the helpers of design.md D2, move the helpers, leave re-exports in `frontend/src/@aurora`, and verify the package tests, the frontend tests and the frontend build
- [x] 3.3 Write a failing test for two consumers in the peer check, extend `scripts/check-peer-singleton.ts`, and verify `pnpm test:peer-singleton`
- [x] 3.4 With the approval of the owner, publish the new minor version of core-front, raise its minimum version in `scripts/packager/frontend/application.mjs` and regenerate the mirror; verify the scaffold build check on the pull request

## 4. Application shell

- [x] 4.1 Add the GraphQL client, type generation, time zone header and error handling; verify with tests for an API error and for a lost connection
- [x] 4.2 Add translations in Spanish and English; verify with a test that both catalogs have the same keys
- [x] 4.3 Write failing tests for the unsaved changes guard (link, back button, gesture), implement it and verify they pass
- [x] 4.4 Add `mobile:*` root scripts and a deterministic port per worktree; verify two worktrees run at the same time
- [x] 4.5 Add a CI workflow for unit tests and the web build; verify a green run on the pull request

## 5. Authentication

- [x] 5.1 Review the source of the secure storage plugin and record the result in design.md D6
- [x] 5.2 Write failing tests for the storage port (restart, reinstallation, no token in web storage), implement the adapters and verify they pass
- [x] 5.3 Write failing tests for sign-in (success, cancellation, wrong state, loopback rejected in production), implement the `AuthBrowser` adapters and verify they pass; cite `@rule BR-OAUTH-AUTHCODE-003`, `-004` and `-008` where the request is built
- [x] 5.4 Write failing tests for renewal (shared, rejected, no connection), implement it and verify they pass
- [x] 5.5 Write failing tests for sign-out, implement it citing `@rule BR-OAUTH-HUBSESSION-006`, and verify on a device that the next sign-in asks for credentials
- [ ] 5.6 Document the configuration of an environment (OAuth application, CORS origins, association files) in `mobile/README.md`; verify it by configuring the dev environment

## 6. Theming

- [x] 6.1 Write failing tests for the conversion of a palette (light, dark, derived forms) and for drift, implement the script and verify they pass
- [x] 6.2 Add the style tokens, their mapping to Ionic components, and the `soft` and `sharp` styles; verify with a test that components hold no fixed shape values
- [x] 6.3 Package the fonts; verify a first start without connection
- [ ] 6.4 Check contrast and target size in every shipped combination, on both platforms; attach screenshots to the pull request
- [x] 6.5 Document how a project selects and adds a palette or a style; verify it by adding a temporary palette

## 7. Reference process: backend

- [x] 7.1 Add `quantity` and `photo` to `blueprint/fixture/stateful-item.module.yaml`, regenerate, reconcile `.origin` files and create the migration; verify the backend build and the schema drift check
- [x] 7.2 Write failing tests for `resolve`: success, invalid quantity, invalid file, unauthorized role, changed state, and photo deleted on failure
- [x] 7.3 Implement the handler, resolver and controller, citing `@rule BR-AUTOMATION-STATE-MACHINE-003`, `-004` and `-011`; verify that 7.2 passes
- [x] 7.4 Sign the photo URL in the reads of the item; verify with a test that no read returns an unsigned URL
- [x] 7.5 Add an e2e test of the complete operation in `backend/test/acceptance/fixture` and verify it passes

## 8. Reference process: mobile

- [x] 8.1 Write failing tests for process access (none, one, several, direct link), implement the descriptors, menu and guard, and verify they pass
- [x] 8.2 Write failing tests for the photo port (camera, gallery, permission denied, size reduction), implement the adapters and verify they pass
- [x] 8.3 Write failing tests for the list, detail, form and confirmation, including a server rejection; implement `operator/item-resolution` and verify they pass
- [ ] 8.4 Complete the process in the browser, on Android and on iOS with both styles; attach the evidence to the pull request

## 9. Harness

- [x] 9.1 Review the source, permissions and telemetry of `mobile-mcp` and record the result in the Backlog task; the owner left it out of the scope (design.md D9)
- [x] 9.2 Write the `catalyst-mobile` skill from the verified behaviour and regenerate the skill registry; verify every command in it runs
- [x] 9.3 Add `mobile/CLAUDE.md` and update the project list of the root `CLAUDE.md`; verify the mirror drift check

## 10. Verification

- [x] 10.1 SPEC CONFORMITY: a fresh read-only verifier classifies every requirement and scenario as implemented, partial or missing, with file, line and test; gaps return to implementation
- [x] 10.2 Run `/security-review` in fresh context over the diff (session, sign-in, file upload) and fix the confirmed findings
- [x] 10.3 FINAL: run `judgment-day` with two blind judges and `/code-review high` in fresh context; verify each severe finding, fix it and judge the fixes once

## Open at archive (2026-12-16)

- 1.4: the loopback return works on Android and iOS. The return to an associated `https` domain is not verified: it needs a deployed environment and an Apple team. Verify it in the first deployment that includes the mobile application.
- 5.6: the guide is in `mobile/README.md` and was followed for local development only. Its steps for deployed environments are verified together with 1.4.
- 6.4 and 8.4: the checks pass on both platforms; the screenshots were not attached to pull request #868.
