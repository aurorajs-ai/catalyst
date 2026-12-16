# Design

## Context

See proposal.md for the motivation. These facts shape the approach:

- `frontend/` is zoneless Angular 22, built by `@angular/build` (Vite) and tested with Vitest. Most of its framework lives in `frontend/src/@aurora`; `packages/core-front` has only ten files.
- 129 frontend files read `route.snapshot.data` once. Ionic keeps pages alive in its outlet, so that pattern shows stale data on mobile.
- The web session uses `localStorage`, `sessionStorage`, `window.location` and `navigator.locks`.
- `/authorize` requires the registered redirect to be absolute `http(s)`, with an exact match except for the port of an `http` loopback registration (BR-OAUTH-AUTHCODE-008).
- Android exempts `localhost` from domain verification because its host pattern requires a dot (AOSP `DomainVerificationUtils`, android15/16). A real `https` host must be verified, or the browser opens it.
- Capacitor 9.2.0 requires Node 24, JDK 21, Android compile SDK 37 with minimum API 26, and iOS 16 (read from the published packages).
- The fixture state machine allows `ERROR` to `READY` as a manual transition, with no role assigned.

The behaviour on devices was measured before the rest was built; the results are in D3 and D4.

## Goals / Non-Goals

**Goals:**
- Reuse the architecture of `frontend/`, not its components.
- Keep every platform difference behind a port with a browser adapter, so the process runs and is tested without a device.

**Non-Goals:**
- A shared component library for Spartan and Ionic.
- Generic infrastructure for offline work, push or generated screens.

## Decisions

### D1. Structure by profile and process

```
mobile/
  src/@aurora/             framework: auth, graphql, theme, device ports, shared UI
  src/app/app.config.ts    bindings of ports to adapters
  src/app/processes/<profile>/<process>/
  src/themes/              palettes (generated) and styles (hand-written)
  android/  ios/           native projects, committed
```

Package name: `aurora-mobile`. A process exports its routes and one descriptor (`id`, title key, icon, required permissions, entry route). The list of descriptors feeds both the menu and the guard. Mirroring `admin/apps/<bc>` was rejected: a mobile process often crosses several bounded contexts.

### D2. Share only what two applications use now

Move a file to `packages/core-front` when `mobile` needs it and it has no UI, storage or `environment` dependency. Candidates: PKCE and state generation, JWT helpers, GraphQL error extraction, date formatting, `resolveI18nValue` with the language as a parameter. `frontend/src/@aurora` keeps its paths as re-exports, so no import of the web application changes. Dashboard, data table, command palette, manual and guided actions stay in the web application. Moving all of `@aurora` was rejected: a large diff with no second consumer.

Generated projects install `@aurorajs.dev/core-front` from npm, with a minimum version that `scripts/packager/frontend/application.mjs` sets. The re-exports need symbols that 2.0.1 does not have, so a generated frontend does not build until a new minor version is published and that minimum is raised.

### D3. Navigation and data

`ion-router-outlet` with lazy standalone pages. Pages read the route parameters as a signal (`route.paramMap` through `use-route-id.ts`) and refresh in `ionViewWillEnter`; they never read the snapshot once. Identifiers travel in the route. One `canDeactivate` guard protects forms, and the hardware back button and the iOS gesture go through it or are disabled while the form has changes. Forms use Signal Forms, as in the web application.

Measured with a two-page spike (task 1.3), zoneless, Signal Form bound with `[formField]`:

| Behaviour | Browser | Android 15 emulator | iOS 27.3 simulator |
| --- | --- | --- | --- |
| Kept page refreshes in `ionViewWillEnter` (same instance, new data) | Pass | Pass | Pass |
| Second record shows only its own data | Pass | Pass | Pass |
| Back with changes asks, and cancel keeps the form | Pass | Pass (hardware back) | Pass (toolbar button) |
| Back gesture without changes goes back | n/a | n/a | Pass |
| Back gesture with changes is blocked, and works again after saving | n/a | n/a | Pass |
| Live reload | Pass | Pass (`cap run android --url http://localhost:<port> --forwardPorts <port>:<port>`) | Pass (`cap run ios --url http://localhost:<port>`) |

Two router settings are required:

- `canceledNavigationResolution: 'computed'`. With the default value, a back navigation cancelled by the guard replaces the history entry, and the next back leaves the application.
- `IonicRouteStrategy` as `RouteReuseStrategy`.

The iOS back gesture is disabled while a form has changes. Ionic ends the animation before it asks the router, so a guard that rejects leaves the previous page on screen while the route is still the form (seen on the simulator).

On Android, the first hardware back closes the keyboard when it is open. This is the platform behaviour.

### D4. Return address: loopback locally, associated `https` domain elsewhere

| Environment | Return address |
| --- | --- |
| Browser, Android emulator and iOS simulator, local backend | `http://localhost:<port>/auth/callback` |
| dev, QA, production | `https://<web domain of the environment>/mobile/auth/callback` |

BR-OAUTH-AUTHCODE-008 stays as it is. A custom scheme was rejected: it needs a rule change, and any application can claim it. Each deployed environment serves `/.well-known/assetlinks.json` and `/.well-known/apple-app-site-association` from its web domain. Each environment registers one public OAuth application for mobile, because `OAuthClient.redirect` holds one value.

On the Android emulator, `adb reverse` makes `localhost` reach the backend of the Mac. Measured on an Android 15 emulator with `@capacitor/browser` (task 1.4): the loopback return reaches `appUrlOpen` with `code` and `state` and shows no application chooser, after a form submit and after an immediate redirect. The iOS simulator shares the network of the Mac. Measured on iOS 27.3: the application listens on `127.0.0.1` during the sign-in, receives the callback request and closes `ASWebAuthenticationSession`, after a form submit and after an immediate redirect. Local development therefore needs no domain and no Apple team.

The associated `https` domain is needed only in deployed environments. Its return is not measured yet: it needs a deployed web domain, and an Apple team for iOS.

### D5. Browser session behind a port

`AuthBrowser` has one operation: open a URL and resolve with the callback URL or a cancellation.

- Browser: full-page redirect, as in the web application.
- Android: `@capacitor/browser` plus the `appUrlOpen` event of `@capacitor/app`.
  The adapter never calls `Browser.close()`: after the redirect it starts a new `BrowserControllerActivity` that stays in front. `browserFinished` can arrive before the callback of its own session or after it, so the adapter waits before it reports a cancellation and before it opens the next session.
- iOS: a small local plugin over `ASWebAuthenticationSession` with an `https` callback. This API needs iOS 17.4, which sets the minimum version. For a loopback return address, the same plugin opens the local listener. The listener exists only in debug builds.

Sign-out revokes the token, deletes the local session and opens `/o-auth/logout` through the same port, with a post-logout address on the origin of the registered redirect (BR-OAUTH-HUBSESSION-006). The user can cancel that page, or have no connection, and the browser session then survives. A persistent mark records the unfinished logout, and the next sign-in completes it before it asks for authorization.

### D6. Session storage and renewal

A `SessionStorage` port, asynchronous, hydrated before the first navigation. Device adapter: Keychain and Keystore through a plugin that passes the source review below. The browser adapter uses `sessionStorage` and is excluded from native builds. iOS keeps Keychain entries after removal, so a first-run mark in application preferences triggers a cleanup. One in-memory promise shares the renewal: a device has one instance of the application, so `navigator.locks` is not needed. Only the refusal of the OAuth server (`400 invalid_grant`) ends the session; a network error or any other answer keeps it. Android backup and device transfer exclude the session data, because its key stays on the device.

Source review (task 5.1):

| Package | Result | Reason |
| --- | --- | --- |
| `capacitor-secure-storage-plugin` 0.15.0 | Rejected | On Android, if the Keystore fails to start, it stores values in `SharedPreferences` with Base64 only and gives no signal. A failed write still resolves with `true`. |
| `@aparajita/capacitor-secure-storage` 8.0.1 | Accepted | AES-GCM with a Keystore key, no unencrypted fallback, errors reject the call, and iOS accepts `ThisDeviceOnly` access. It declares Capacitor 8 as a regular dependency, so scoped overrides in `pnpm-workspace.yaml` keep one copy of `@capacitor/core`. Proven on Capacitor 9: both native builds, restart and reinstallation on Android 15 and iOS 27.3. |

### D7. Theme: palette and style

`environment.appearance = { palette, style }`, both typed as unions, so an unknown value fails the build.

- **Palette**: generated from the web palettes. A script in `scripts/theme/` reads `frontend/src/styles.css` and writes the Ionic colour variables, including the `-rgb`, `-contrast`, `-shade` and `-tint` forms that OKLCH tokens do not give. A drift test compares the output (HR-ARTIFACTS-001). Fonts are packaged files. Fills keep the web colour. Text painted with a brand or muted colour uses a derived form, moved toward the text colour only as far as 4.5:1 needs, because several web palettes do not reach it. Dark mode follows the system setting.
- **Style**: hand-written tokens (`--au-radius-control`, `--au-radius-card`, `--au-control-height`, `--au-border-width`, `--au-shadow-card`), mapped once to each Ionic component. Ionic has no global radius variable.

Examples: `soft` (round, shadow) and `sharp` (square, border). Ionic runs in `md` mode on both platforms for an equal shape, with `swipeBackEnabled` for iOS. Layout is plain CSS in each component, over the same tokens; the application has no Tailwind.

### D8. Reference process

`operator/item-resolution` over `fixture/stateful-item`. The YAML gains `quantity` (integer, nullable) and `photo` (jsonb, nullable), both `readOnly`. A hand-written `resolve` operation receives `{ id, quantity, photo }` and requires the existing `fixture.statefulItem.update` permission:

1. Validate the quantity, the size and the real type of the file from its bytes.
2. Store the photo as private.
3. In one transaction: resolve `READY` through the reader port, call the transitioner port with the stored state, and save the fields.
4. If the transaction fails, delete the stored photo.

The generic `transition` operation does not change. Reads return the photo with a signed URL, as `supplier-document` does. The client finds the `ERROR` state by code through the existing `automation` query, so the operator role also needs that read permission. Rules: BR-AUTOMATION-STATE-MACHINE-003, -004, -011; HR-FLOWS-001, HR-PERSISTENCE-001, HR-BRIDGES-004.

### D9. Harness

- `mobile-mcp`: reviewed at version 1.0.22 and left out by decision of the owner (2026-12-16). The review found no malicious code. Its only gain today is to tap and read the iOS screen without an XCUITest; `adb` and `simctl` cover the rest, simulated GPS included. It brings a native binary that could not be audited. Consider it again when mobile screens are built often and the iOS tests slow the work down.
- `catalyst-mobile` skill: written last, from verified behaviour.
- The packager removes `mobile` from the workspace file, the root scripts and the skills of the scaffold.

### D10. Test strategy

- `pnpm --filter aurora-mobile test`: Vitest, with ports replaced by in-memory adapters.
- `pnpm --filter aurora-back test src/@app/fixture/stateful-item/`, plus one e2e in `backend/test/acceptance/fixture`.
- `pnpm --filter @aurorajs.dev/core-front test`, `pnpm test:peer-singleton`, `pnpm test:boundary`.
- Device behaviour (return from the browser, camera, back gesture) is checked on an emulator and recorded in the pull request. CI builds the web bundle and runs unit tests; it does not build native packages.

## Risks / Trade-offs

- [Ionic 9 on Angular 22 zoneless is proven only by documentation] → Task group 1 runs it on a device first. If it fails, stop and review the design.
- [The secure storage plugin is a community package] → Source review and a port, so one adapter changes.
- [iOS cannot be tested without Xcode] → The change does not close without it; Android and browser work continue.
- [A third consumer can fork a peer dependency] → The peer check runs for each consumer.
- [A photo can stay in storage if the process stops between the upload and the cleanup] → Accepted: it is private and nothing references it.
- [The signing fingerprint differs between development and store builds] → `assetlinks.json` lists every fingerprint of its environment.

## Migration Plan

Before the merge: publish the new minor version of `@aurorajs.dev/core-front` and raise the minimum version in the packager. Otherwise the scaffold build check fails.

1. Deploy the backend: one additive migration with two nullable columns.
2. In each environment, register the OAuth application, add the Capacitor origins to `APP_CORS_ORIGIN`, and publish the association files.
3. Assign a role to the `ERROR` to `READY` manual transition.

Rollback: remove the workspace and the `resolve` operation. The columns can stay.
