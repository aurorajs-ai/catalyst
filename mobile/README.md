# Aurora Mobile

Ionic 9 and Capacitor 9 application on Angular 22 (zoneless). It signs users in through the system
browser with the authorization code and PKCE, keeps the session in the secure storage of the device,
and talks to the backend over GraphQL and the `/api/o-auth` REST endpoints.

Local development needs **no domain and no Apple developer team**: the sign-in returns to
`http://localhost`.

## How the sign-in returns to the application

| Environment                     | Return address (`environment.oAuth.returnAddress`)                   | How the operating system hands it to the application                                                                     |
| ------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Desktop browser                 | `http://localhost:<mobile dev port>/auth/callback` (the page itself) | full-page redirect, handled by the `auth/callback` route                                                                 |
| Android emulator, local backend | `http://localhost:8299/auth/callback`                                | intent filter for `http://localhost/auth/*`, declared in `android/app/src/debug/AndroidManifest.xml` (debug builds only) |
| iOS simulator, local backend    | `http://localhost:8299/auth/callback`                                | a listener on `127.0.0.1` that exists only in debug builds (`AuthSessionPlugin.swift`)                                   |
| dev, QA, production             | `https://<web domain of the environment>/mobile/auth/callback`       | verified app link (Android) and associated domain (iOS)                                                                  |

The backend accepts the loopback address because BR-OAUTH-AUTHCODE-008 ignores the port of an `http`
loopback registration. A production build that declares a loopback return address does not compile:
`defineEnvironment` in `src/environments/environment.type.ts` resolves `oAuth.returnAddress` to
`never`.

## Configure an environment

Each environment (local, dev, QA, production) needs the four things below.

### 1. An OAuth application and client in the backend

| Entity      | Field                      | Value                                                                                                         |
| ----------- | -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Application | code                       | `aurora-mobile` (it is the `client_id`; change it together with `environment.oAuth.applicationCode`)          |
| Application | token endpoint auth method | `NONE` (a public client: the installable package ships no secret)                                             |
| Client      | grant type                 | `AUTHORIZATION_CODE`                                                                                          |
| Client      | redirect                   | the return address of the table above; for a deployed environment `https://<web domain>/mobile/auth/callback` |
| Client      | active                     | yes, and linked to the application                                                                            |

`OAuthClient.redirect` holds one value, so register one mobile application per environment. The
post-logout address is `<redirect directory>/signed-out` and must be on the same origin as the
redirect (BR-OAUTH-HUBSESSION-006).

Signing out ends the browser session too, and the backend has no `prompt=login`. The application
therefore keeps a `logout-pending` mark from the moment the user signs out until the logout page
returns; while it exists, the next sign-in completes that logout first, and does not continue to
`/authorize` if the user cancels it.

The session and the first-run mark live in Android shared preferences, which are excluded from cloud
backup and device transfer (`data_extraction_rules.xml`, `backup_rules.xml`): encrypted values are
useless without the Keystore key of the device that wrote them.

On an empty database the bootstrap seeder can create the application and the client. Start the
backend with `BOOTSTRAP_OAUTH_APP_CODE=aurora-mobile` and
`OAUTH_SIGN_IN_FRONTEND_URL=http://localhost:<web port>`; the seeded redirect is
`<OAUTH_SIGN_IN_FRONTEND_URL>/auth/callback`, which matches the loopback return address because the
port is ignored. On a database that already holds applications nothing is seeded: create both
records in the administration panel.

The sign-in page itself is the web application (`OAUTH_SIGN_IN_FRONTEND_URL`), so the web
application must be reachable from the device browser.

### 2. CORS origins of the backend (`APP_CORS_ORIGIN`, comma separated)

The application calls the backend from the origin of its web view:

| Where the application runs                                                            | Origin to allow                      |
| ------------------------------------------------------------------------------------- | ------------------------------------ |
| Desktop browser, or live reload on a device (`cap run --url http://localhost:<port>`) | `http://localhost:<mobile dev port>` |
| Android, bundled build                                                                | `https://localhost`                  |
| iOS, bundled build                                                                    | `capacitor://localhost`              |

`pnpm dev` already adds the origin of the mobile dev server to the backend of a worktree. The main
checkout keeps the value of `backend/.env`: add the origins there. Deployed environments must allow
`https://localhost` and `capacitor://localhost`.

### 3. Return address and API addresses in the application

Edit `src/environments/environment.<name>.ts` and declare it with `defineEnvironment`. A deployed
environment sets `production: true`, absolute `api.graphql` and `api.rest` URLs and an `https`
`oAuth.returnAddress` on the web domain of the environment.

### 4. Association files (deployed environments only)

The web domain serves two files. Replace the placeholders; nothing here is verified yet because it
needs a deployed domain and an Apple team.

`/.well-known/assetlinks.json`, one fingerprint per signing certificate (development, store):

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "dev.aurorajs.mobile",
      "sha256_cert_fingerprints": ["<SHA-256 fingerprint of the signing certificate>"]
    }
  }
]
```

`/.well-known/apple-app-site-association` (no extension, `application/json`):

```json
{
  "applinks": {
    "details": [
      { "appIDs": ["<TEAM_ID>.dev.aurorajs.mobile"], "components": [{ "/": "/mobile/auth/*" }] }
    ]
  },
  "webcredentials": { "apps": ["<TEAM_ID>.dev.aurorajs.mobile"] }
}
```

In the application:

- Android: build with `-PauthCallbackHost=<web domain> -PauthCallbackPathPrefix=/mobile/auth/`.
  Without them the manifest uses `app.example.invalid`, which matches no address.
- iOS: replace `app.example.invalid` in `ios/App/App/App.entitlements`. The file is applied to
  Release builds only, which need a signing team.

## Run it

Prerequisites: Node 24, pnpm, JDK 21 (`JAVA_HOME`), the Android SDK (`ANDROID_HOME`) with an
emulator, Xcode with an iOS 17.4 or later simulator. From the repository root:

```sh
pnpm dev          # backend and web application; the sign-in page is the web application
pnpm mobile:dev   # serves this application and prints its port and the backend it talks to
```

Both commands print their ports. In a worktree they differ from the main checkout.

### Desktop browser

Open the URL that `pnpm mobile:dev` prints. The sign-in redirects the page itself and returns to
`/auth/callback`. Tokens go to `sessionStorage`; this adapter is refused on a device.

### Android emulator

```sh
export JAVA_HOME=/opt/homebrew/opt/openjdk@21
export ANDROID_HOME=/opt/homebrew/share/android-commandlinetools
adb reverse tcp:<backend port> tcp:<backend port>     # the emulator reaches the Mac through localhost
adb reverse tcp:<web port> tcp:<web port>             # the sign-in page
adb reverse tcp:<mobile port> tcp:<mobile port>       # live reload
pnpm --filter aurora-mobile cap run android --url http://localhost:<mobile port> --forwardPorts <mobile port>:<mobile port>
```

### iOS simulator

The simulator shares the network of the Mac, so nothing needs forwarding. The port `8299` of the
return address must be free while a sign-in is open.

```sh
pnpm --filter aurora-mobile cap run ios --url http://localhost:<mobile port>
```

### Bundled build (no live reload)

```sh
pnpm --filter aurora-mobile exec ng build --configuration local --define AURORA_BACKEND_PORT=<backend port>
pnpm --filter aurora-mobile cap sync
```

Then run from Android Studio or Xcode, and allow `https://localhost` or `capacitor://localhost` in
`APP_CORS_ORIGIN`.

`pnpm --filter aurora-mobile cap sync` rewrites `android/capacitor.settings.gradle` and
`ios/App/CapApp-SPM/Package.swift` with paths inside the pnpm store (they contain package versions).
Commit them with the dependency change that caused them.

## Session storage

- Device: Keychain (iOS) and Keystore (Android) through `@aparajita/capacitor-secure-storage`.
  Tokens are never written to web storage or to a log.
- iOS keeps Keychain entries after the application is removed. A mark in the application
  preferences, which do go with the application, detects a new installation and clears the entries
  before the session is read.
- `@aparajita/capacitor-secure-storage` declares Capacitor 8 as regular dependencies. The root
  `pnpm-workspace.yaml` overrides them to the versions of this application so that the install holds
  one copy of `@capacitor/core`. Check it with `pnpm --filter aurora-mobile why @capacitor/core`.
