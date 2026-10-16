## Context

`proposal.md` (Why, Architectural artifacts) gives the motivation, and `specs/cli-app-deployment/spec.md` gives the required behavior. The current state that shapes the approach:

- **Delivery 1 is in place.** `ProvisionService.provision` loops over the de-duplicated servers and calls `PlatformPort.ensurePlatform` (`services/provision.service.ts:79-110`). `CoolifyPlatformAdapter` runs the Ansible bundle over `RemoteShellPort`, and secrets travel on stdin only (`ports/remote-shell.port.ts:39-55`). The `coolify` role holds instance settings through `psql` in `coolify-db`. The auto-update task (`roles/coolify/tasks/main.yml:150-163`) is the pattern for a new setting. Port 8000 is closed from outside, and the audit probes it.
- **CI/CD.** `GithubCiCdAdapter` shells out to `gh` through `execSync` with a string. `setSecrets` puts the value in the argument list (`--body '<value>'`, `adapters/github-cicd.adapter.ts:16-18`). `setVariables` does the same without even quoting the value (`:34`).
- **SOPS.** `executeSops` resolves `.env.<env>[.enc]` against the current directory and writes its output to disk (`--output`, `domain/sops.ts:24-34,60-69`). The Plesk resolver locates the encrypted file at `<back.dir>/<back.dot_env_enc>`, with defaults `backend` and `.env.<env>.enc` (`plan-builder.ts:90-109`). The `catalyst new` backend scaffold ships no `.sops.yaml`: `packages/cli/src/templates/backend/application/` has none, while this monorepo's `backend/.sops.yaml` holds the age recipient.
- **OAuth keys.** The backend reads key *files* with `readFileSync(process.env.OAUTH_*_KEY_PATH)` (`packages/core-back/src/domain/shared/crypt.ts:50,80`). The Plesk resolver reads, or generates, `<back.dir>/oauth-{private,public}.key` (`plan-resolver.ts:29-47`).
- **`catalyst pipeline`.** It copies exactly one file, and it reads `<package>/src/templates/pipeline` (`commands/pipeline/index.ts:13-21,44-57`). `package.json#files` does not ship that path: `npm pack --dry-run --ignore-scripts` lists 0 files under `src/`. `build` already copies `src/templates` into `dist/templates`.
- **Application facts** (briefing, measured in this repository):
  - The backend builds to `dist/src/main.js`, listens on `APP_PORT` (default 3000), and answers `GET /api/health`, which reads `package.json` from the current directory.
  - GraphQL `typePaths: './**/*.graphql'` resolves against the current directory.
  - Uploads go to `public/` and `private/` relative to the current directory.
  - The frontend is an Angular SPA whose `environment.api` is a compile-time constant. Its `prebuild` runs `graphql-codegen` over the backend schema. Its output directory measured here is `frontend/dist/frontend/browser`.
  - The frontend build peaks at 2.65 GB RSS, and `catalyst provision` accepts servers from 1750 MB (`preflight.ts:4`).
- **Coolify v4.4.6 API facts** come from reading the tagged source (briefing), not from a run. Each one becomes a measurement below.

## Goals / Non-Goals

**Goals:**
- Add the application layer behind one intent-level port, and leave the server layer unchanged in behavior. Plesk code is out of scope and is not modified, except that the GitHub adapter it shares now delivers values on stdin.
- Fail on the laptop, before any remote change, for every declaration, file or credential the run needs.
- Unit-test the TypeScript side with fakes. Measure every Coolify behavior on a disposable server *before* writing the code that depends on it.

**Non-Goals:**
- An application-layer audit, DNS providers other than IONOS, restart-on-config-change, MySQL, other registries, and backups (see proposal Non-goals).
- Changes to `packages/core-back` or to the scaffold mirror (`templates/{backend,frontend,monorepo}`). The Dockerfiles live in the pipeline set.
- Deleting Coolify resources when a declaration is removed.

## Decisions

### 1. Configuration shape
```yaml
project:
  name: my-project               # Coolify project name
  repo: my-org/my-project        # GitHub repo; images ghcr.io/my-org/my-project/{backend,frontend}
deployment:
  provider: coolify              # + host/coolify blocks of delivery 1, unchanged
  dns:
    provider: ionos              # optional; without it the CLI never touches DNS
server:
  host: 203.0.113.10
  ssh: { user: root, private_key: ~/.ssh/project.pem }   # host + ssh.port are also where CI connects
environments:
  prod:
    source: main
    back:
      domain: api.my-domain.com  # optional; absent = Coolify-generated domain
      dns_zone: my-domain.com    # required only when deployment.dns.provider is declared
      dot_env_enc: .env.prod.enc # optional, default .env.<env>.enc, under back.dir (default backend)
      database: { type: postgresql, name: prod_db, user: prod_user }
      redis: true                # optional; absent = no Redis (D5)
    front:
      domain: app.my-domain.com
      dns_zone: my-domain.com
      env_configuration: prod    # optional, default = env name
```
- `resolveDeployment` gains the application validation for the selected environments:
  - `back` and `front` present (each `domain` optional);
  - `deployment.dns.provider` in `['ionos']` when present. It is checked first, together with `deployment.provider`, so an unknown value stops the run before any credential is read;
  - with a DNS provider: `dns_zone` on every target that has a `domain`, and `server.host` as an IPv4 address (the record is an A record to the host, by owner decision);
  - `dns_zone` without a DNS provider is a validation error, raised with the provider check before any credential is read: `environments.prod.back.dns_zone is declared, but deployment.dns.provider is not. Declare deployment.dns.provider, or remove dns_zone.` Ignoring it would hide the mistake until the domain fails to resolve and Let's Encrypt fails (golden rule 2);
  - `back.database.type === 'postgresql'` when `back.database` is present, plus a valid `name`/`user` (letters, digits, `_`);
  - `back.redis` is boolean;
  - environment names match `^[a-z][a-z0-9-]*$`, because they reach the forced command, the server's file names and the GitHub secret names;
  - `project.name` and `project.repo` (`owner/name`) are valid.
  It collects every error into the existing single error. It returns, per server, its environments as `CoolifyEnvironmentTarget`s. The image names are `ghcr.io/${project.repo.toLowerCase()}/backend|frontend`. GHCR requires lowercase, and the workflow lowercases `github.repository` the same way.
- `dns_record_type` and `dns_value` stay Plesk-only keys, and the Coolify path does not read them. The Plesk path's DNS wiring (hard-wired IONOS) is unchanged.
- **Alternatives:**
  - An explicit image key per target. Rejected under YAGNI: D1 fixes GHCR, and `project.repo` is already declared for the GitHub secrets.
  - The git remote as the image source. Rejected under golden rule 1: it would be inferred.
  - `deployment.coolify.redis`. Rejected: Redis varies per environment.

### 2. Run sequence
`provision` with provider `coolify`:
1. Validate (`resolveDeployment`). Then read every local input before any remote action:
   - decrypt each environment's encrypted file into memory (decision 6) and parse it with `dotenv.parse` (`dotenv` is already a dependency);
   - check it for CLI-owned keys (decision 6);
   - read or generate the OAuth pair;
   - read `CATALYST_GHCR_TOKEN`, and `IONOS_API_KEY` only when case 1 of decision 3b applies;
   - check `gh auth status`, and read the secret names and variables of `project.repo`.
   The admin-email check of delivery 1 stays where it is.
2. Per server, the deploy-key plan (decision 5). Read the deploy account's current `authorized_keys` over `RemoteShellPort` (the file may not exist yet). Decide per environment whether its key is kept or rotated, and generate the new pairs in memory.
3. Per server, as today: `ensurePlatform`, with the per-environment public keys as playbook variables:
   - the `coolify` role now also holds `is_api_enabled = true` through `psql`, with the same fact, change and check-mode report triple as auto-update;
   - the new `deploy` role holds the deploy account, the script and the exact `authorized_keys` entries (decision 11).
   `provision audit` passes the keys it reads from the server, so it judges the restriction options, the extra lines and the script, never the key material.
4. Per environment of that server: `ApplicationPort.ensureApplications(environmentTarget)`. Environments run in declaration order, and the first failure stops the command (spec).
5. Summary: changed items per layer, plus the line "configuration changed: applies at the next `catalyst deploy --env <env>`" when an already-deployed application's variables changed.

### 3. `ApplicationPort` and the Coolify application adapter
- **Port** (`ports/application.port.ts`): `ensureApplications(target: CoolifyEnvironmentTarget): Promise<ApplicationResult>`, where `ApplicationResult = { changed: PlatformItem[]; configChangedOnDeployed: boolean }`. The JSDoc carries the delivery-1 secret contract: secrets come in through the constructor, and no secret is ever part of a result or an error.
- **Adapter** (`adapters/coolify-application.adapter.ts`), built with `{ remoteShell, cicd, logger, secrets }`, where `secrets = { ghcrToken?, runtime: Map<env, Record<string,string>>, oauth: { privateKey, publicKey }, deployKeys: Map<env, { privateKey, fingerprint }> }`. `deployKeys` holds one *candidate* pair per selected environment, generated in memory by the composition root, so the private half reaches the adapter only through its constructor. The service's plan (decision 2, step 2) marks which environments rotate. Only those candidates are used: their public half goes to the playbook, and their private half goes to `CiCdPort`. The other candidates are discarded. Inside one call:
  1. open the per-run API session (decision 5);
  2. ensure the registry credential;
  3. ensure the project and the environment;
  4. ensure PostgreSQL and the declared Redis;
  5. ensure both applications (image, tag, domains, ports, health check, volume);
  6. ensure the variables;
  7. ensure the deploy trigger (decision 5);
  8. close the session in `finally`.
- **Desired state is pure.** `domain/coolify-desired-state.ts` turns a `CoolifyEnvironmentTarget` into the request bodies. `domain/coolify-diff.ts` compares what the API returns against them and yields the PATCH bodies and the `PlatformItem`s. The adapter only sequences the calls. Every field the CLI sets is compared, and fields it does not set are left alone. This is what makes a second run report zero changes.
- **Resource identity is by name inside the scope.** The project by `project.name`. The environment by name inside the project. The databases by `<env>-postgres` and `<env>-redis`. The applications by `<env>-backend` and `<env>-frontend`. The CLI never deletes a resource.
- **The backend application:** type docker image, `ghcr.io/<repo>/backend:<env>`, `ports_exposes: "3000"`, health check `GET /api/health` on 3000, and `instant_deploy: false`. Its domain follows decision 3b: `domains: "https://<back.domain>"` with `autogenerate_domain: false` when a domain is declared; otherwise the generation parameter that M8 measures.
- **The frontend application:** the same shape with `:80` and `GET /`.
- **The uploads volume:** a persistent volume mounted at `/app/backend/public` and `/app/backend/private`. The API shape is to be measured (M3).
- **Harness rules:** no active HR governs `packages/cli/**`. The port/adapter split mirrors `src/deploy/`.
- **Alternatives:**
  - A third method on `PlatformPort`. Rejected (proposal A3): the target types differ, and it would break the ensure/audit symmetry.
  - One port per brainstorm intent (four ports). Rejected: the service would hard-code Coolify's step order, and every call would carry a session token across ports.

### 3b. Public URLs and DNS
The three cases are chosen only by the declarations (spec "Public URL and DNS follow the declarations").

1. **`domain` + `deployment.dns.provider: ionos`.** The service calls `DnsPort.upsertRecord({ domain, type: 'A', value: server.host, zone: dns_zone })` for each such target, before `ensureApplications`, so the record exists before Traefik asks Let's Encrypt for the certificate.
   - The port and `IonosDnsAdapter` are reused unchanged. `upsertRecord` is idempotent (`created | updated | unchanged`), and `unchanged` is not a changed item.
   - `IONOS_API_KEY` is read only in this case. The same message shape as `domain/credentials.ts:13` names the missing variable before any remote action.
2. **`domain`, no DNS provider.** The domain is set on the application. No DNS port exists in that run.
3. **No `domain`.** Coolify generates the domain. **Open link: M8.** Which create parameter makes Coolify 4.4.6 generate the domain for a docker-image application (`autogenerate_domain` per the source reading, unconfirmed), the generated shape (expected `<uuid>.<ip>.sslip.io`), its scheme, its stability across redeploys and PATCHes, whether Let's Encrypt issues a certificate for it, and which response field returns it. Until M8 is recorded, the design asserts none of these.

- **Wiring, with no runtime guard.** The resolver returns `dnsProvider: 'ionos' | undefined`. `createCoolifyAdapters` builds `IonosDnsAdapter(readIonosCredentials())` only for `'ionos'`. `ProvisionPorts` is typed so that targets carrying a `dnsZone` come with a `DnsPort`, so a missing wire is a type error, not a silent skip (golden rule 2). `createAdapters` (Plesk) is untouched.
- **Printing the URLs.** After `ensureApplications`, the run prints each application's public URL: `https://<domain>` in cases 1 and 2, and the value read from the application in case 3 (the field comes from M8).
- **The frontend's backend URL.** `environment.api` must be an absolute URL fixed at build time, and the workflow builds the frontend with `--configuration=<ENV>_FRONT_ENV_CONFIGURATION`. The workflow therefore never computes the backend URL: it comes from the developer's environment file.
  - In cases 1 and 2 the developer writes `https://<back.domain>` there, and `https://<front.domain>` in `APP_CORS_ORIGIN`, before the first deploy.
  - In case 3 the URLs exist only after the first `provision` creates the applications. The guide's order is `provision` → copy the printed URLs into the environment file and the encrypted `APP_CORS_ORIGIN` → `env encrypt` → `provision` (applies the variable) → `deploy`.
  - This holds only if M8 shows that the generated domain is stable across redeploys and PATCHes. If it is not, case 3 cannot feed a compile-time URL, and the owner is asked before task 6.6.
- **Alternatives:**
  - Injecting the backend URL into the frontend build from a GitHub variable that provision sets. Rejected: it needs a build-time hook in the scaffold's environment files, which is outside the pipeline set and regenerated by the packager.
  - Using `dns_record_type`/`dns_value`. Rejected: the owner fixed an A record to the host.

### 4. Transport: `curl` on the server, request on stdin
Every API call is one `RemoteShellPort.run`:
- `argv`: `curl --silent --show-error --config - --write-out '\n%{http_code}' http://localhost:8000/api/v1/<path>` (a CLI constant plus a validated path).
- `stdin`: a curl config holding `header = "Authorization: Bearer <token>"`, `header = "Content-Type: application/json"`, `request = "<METHOD>"` and `data = "<json>"`.

A pure builder (`domain/curl-config.ts`) escapes `\` and `"` per curl's config syntax. It is tested with multiline PEM values and with every special character. The status code is parsed from the last stdout line. The response body is never logged, because env responses carry values.
- **Why:** port 8000 stays closed (delivery 1), no new transport port is needed, `RemoteShellPort` is reused unchanged, and the token and body never reach an argument list.
- **Cost:** one SSH session per call, about 30 calls on a first run. Measure it in M1, and switch to OpenSSH `ControlMaster` in the adapter only if the time is a problem.
- **Alternatives:**
  - `ssh -L` tunnel plus `fetch`. Rejected: it opens a local port that any local user can use while the run lasts, and the free-port selection races.
  - `ssh -W` per request. Workable, but it needs a custom HTTP agent for a gain M1 may not justify.
  - Calling a public Coolify domain from the laptop. Rejected: there is none (Q1, option b).

### 5. Credentials and the deploy trigger
- **Per-run token.** The run creates the token over SSH as a CLI constant (no secret in argv): `docker exec coolify php artisan tinker --execute '<php>'`. The PHP sets `session(['currentTeam' => Team::find(0)])` and calls `User::find(0)->createToken('catalyst-provision-<random>', ['root'])`, and the plain token returns on stdout. The run revokes it in `finally` by the token id, and a revoke failure is reported and fails the run. The session ability is `root`, because environment values are returned only to `read:sensitive`/`root`. M1 measures it, including `GET /api/v1/teams/current` with the token.
- **Deploy token (never leaves the server).** Named `catalyst-deploy-<env>`, with abilities `['deploy']`, plus `'read'` only if M2 shows that `deploy` cannot read `GET /deployments/{uuid}`.
  - It is created and stored in one server-side command: the tinker output is piped into `install -m 0400 -o catalyst-deploy -g catalyst-deploy /dev/stdin /var/lib/catalyst-deploy/<env>.token`. The command is built from constants and the validated environment name, and it returns nothing on stdout. The token travels only inside the server's pipe, never back over SSH.
  - Beside it, `<env>.apps` (`0400`, same owner) holds `BACKEND_UUID=<uuid>` and `FRONTEND_UUID=<uuid>`. The uuids are validated as `^[a-z0-9]+$` before they are written.
  - A new token is issued when the Coolify token named `catalyst-deploy-<env>` or its file is missing. Every older token with that name is revoked first. The app file is rewritten only when it differs.
- **Deploy key pair (CI → server).**
  - **Generation:** in memory on the laptop with `node:crypto` `generateKeyPairSync('ed25519')`. Pure functions then serialize the public half as an OpenSSH line and compute its `SHA256:` fingerprint.
  - **Private half format:** PKCS#8 PEM if `ssh-add -` on `ubuntu-latest` accepts it (M7). Otherwise it is serialized as an unencrypted `openssh-key-v1` block by a pure function.
  - **Why not the existing generator:** `SshKeygenAdapter` writes the private key to a temporary directory (`adapters/ssh-keygen.adapter.ts:11-24`), so it is not reused. The private half exists only in memory and in `gh secret set`'s stdin.
  - **Idempotence, given that a GitHub secret cannot be read back.** The fingerprint is stored as the GitHub variable `<ENV>_DEPLOY_SSH_KEY_FINGERPRINT`. A pair is kept when three things hold together:
    - the server has an entry for `<env>`;
    - the secret `<ENV>_DEPLOY_SSH_KEY` exists;
    - the variable equals the server entry's fingerprint.
    Otherwise the pair is rotated.
  - **Write order on rotation:** (1) the playbook writes the new public entry, replacing the old one, so the old private key stops working at once; (2) `setSecrets` writes the private half; (3) `setVariables` writes the fingerprint last. The fingerprint is the commit marker. A run that stops between (1) and (3) leaves a mismatched or absent fingerprint, and the next run rotates again. No state can pass as "kept" with a key GitHub does not hold.
  - **Manual rotation:** delete the GitHub secret and run `provision` (guide).
- **GitHub variables per environment**, set only when they differ (`gh variable list --json name,value`):
  - `<ENV>_DEPLOY_SSH_HOST` and `<ENV>_DEPLOY_SSH_PORT`, from `server.host` and `server.ssh.port`;
  - `<ENV>_DEPLOY_SSH_KNOWN_HOSTS`: `[host]:port`-qualified lines built from `/etc/ssh/ssh_host_*_key.pub`, read over the CLI's own connection. That connection's host key was recorded with `accept-new` (delivery 1), so CI inherits the laptop's trust decision instead of trusting on first use itself;
  - `<ENV>_DEPLOY_SSH_KEY_FINGERPRINT`;
  - `<ENV>_FRONT_ENV_CONFIGURATION`.
  The only secret is `<ENV>_DEPLOY_SSH_KEY`.
- **`GithubCiCdAdapter` fix.** It switches to `execFile('gh', ['secret', 'set', name, '--repo', repo])`, with the value on stdin (`gh` reads stdin when `--body` is absent), and to `execFile` with an argument array for variables. It adds `listSecretNames` and `listVariables` to `CiCdPort`. The Plesk service calls only `setSecrets`, `setVariables` and `verifyAuth`, with the same names and order.
- **Registry credential.** The run executes `docker login ghcr.io --username <u> --password-stdin` over `RemoteShellPort`, with the token on stdin, when `CATALYST_GHCR_TOKEN` is set. When the variable is unset, it checks `/root/.docker/config.json` for a `ghcr.io` entry. M4 measures whether Coolify's pulls use it, and which `--username` GHCR accepts. The guide asks for a classic PAT with `read:packages` (M4 confirms that fine-grained tokens are refused).

### 6. Runtime configuration
- `domain/sops.ts` gains `decryptToString({ file, keyFile, runner })`. It runs `sops --decrypt --input-type binary --output-type binary <file>` with `SOPS_AGE_KEY_FILE` in the child's environment, which is sops's documented input. It returns stdout and writes nothing to disk. The key file is resolved as `SOPS_AGE_KEY_FILE`, then `<back.dir>/.keys/age.txt`. `executeSops` is unchanged.
- **CLI-owned keys.** `OAUTH_PRIVATE_KEY`, `OAUTH_PUBLIC_KEY`, `DATABASE_{HOST,PORT,USER,PASSWORD,SCHEMA}` when `back.database` is declared, and `REDIS_{HOST,PORT,PASSWORD}` when `back.redis: true`. A collision with the decrypted file is an error naming the key and the file. That error is golden rule 2: the mistake is born in the file, and silently overriding it would hide it.
  - **Alternative:** "the resource wins". Rejected: the developer would believe their value is used.
- **Values.**
  - `DATABASE_HOST` and `REDIS_HOST` are the resource uuids (Coolify's internal host name on network `coolify`).
  - The ports are 5432 and 6379.
  - `DATABASE_SCHEMA` is `back.database.name` (the backend reads it as the database name, `drizzle-config.module.ts`).
  - The passwords are generated by the CLI with `crypto.randomBytes(24).toString('base64url')` only when the resource is created, sent in the create body, and read back from the resource with the session token on later runs. They are never written on the laptop.
- **Exact set.** The application holds exactly the CLI-owned keys plus the decrypted keys. Other keys are deleted and reported, the same "exactly the declared rules" stance delivery 1 took for the firewall. Variables are runtime-only (`is_buildtime: false`) and literal (`is_literal: true`, so Coolify does not interpolate `$`), and the PEM values are `is_multiline: true`. M3 verifies the flags.
- **Variables the developer owns in the encrypted file** (the guide lists them): `APP_CORS_ORIGIN` (the frontend's public URL, decision 3b), `TRUST_PROXY` (Traefik is one hop), `DATABASE_MIGRATE_ON_BOOT=true` (migrations on boot, orchestrator default), the `MAILER_*` settings that `identity` requires, `NODE_ENV=production`, and `APP_TIMEZONE`/`TZ`.

### 7. OAuth key pair
The CLI reads or generates `<back.dir>/oauth-{private,public}.key` with the existing read-or-generate logic. It extracts a shared function from `plan-resolver.ts:29-47` and does not copy it. It sends both keys as `OAUTH_PRIVATE_KEY`/`OAUTH_PUBLIC_KEY`, which are multiline, literal and runtime-only.

The backend image's entrypoint (inline in the Dockerfile) writes them with `umask 077` to `"$OAUTH_PRIVATE_KEY_PATH"` and `"$OAUTH_PUBLIC_KEY_PATH"`, defaulting to `/app/backend/.keys/oauth-*.key`. It then `unset`s both content variables and `exec`s PM2, so the backend process never sees the contents.
- **Alternatives:**
  - A Coolify file mount. The API is unconfirmed, and the content would sit in clear under `/data/coolify/applications/…`. Revisit if M3 shows a stored-encrypted file API.
  - Keys inside the SOPS file. That would mean pasting a multiline PEM into dotenv, which is error-prone; the key files beside the backend (gitignored `*.key`) already exist.
  - Reading the key contents from an environment variable in the backend. That needs a `core-back` change (supervised-only).

### 8. Images (`github/coolify` set, plain files)
- **Build context.** The repository root (lockfile and workspace) and `-f backend/Dockerfile`. BuildKit reads `backend/Dockerfile.dockerignore` beside the Dockerfile.
- **The backend Dockerfile:**
  - The `build` stage on `node:24-bookworm-slim` (pinned digest) runs `corepack enable`, `pnpm install --frozen-lockfile --filter aurora-back...`, `pnpm --filter aurora-back build`, and copies `src/**/*.graphql` beside `dist`, preserving their path, as the Plesk workflow does. It then runs `pnpm --filter aurora-back deploy --prod /out`. M5 measures `deploy` under pnpm 12 (`--legacy` or `inject-workspace-packages`).
  - The `runtime` stage on the same base installs `pm2@<pinned>` globally and sets `WORKDIR /app/backend`. It copies `/out` (`package.json` + `node_modules`), `dist`, and the `.graphql` files. It sets `ENV NODE_ENV=production APP_PORT=3000 OAUTH_PRIVATE_KEY_PATH=… OAUTH_PUBLIC_KEY_PATH=…`, runs as user `node`, and uses `ENTRYPOINT ["/usr/local/bin/catalyst-entrypoint"]` and `CMD ["pm2-runtime", "start", "dist/src/main.js"]`.
- **AC2 wording.** The acceptance criterion says `pm2 start dist/src/main.js`. `pm2 start` daemonizes, so the container's PID 1 would exit. `pm2-runtime start` is PM2's foreground mode for containers. This is the orchestrator default, and it is revisable. M5 records the listening line under it.
- **The frontend Dockerfile.** The `build` stage installs, runs `pnpm --filter aurora-front build --configuration=$CONFIGURATION` (a build arg from `<ENV>_FRONT_ENV_CONFIGURATION`), and its `prebuild` codegen reads the backend schema in the same context. The `runtime` stage is `nginx:<pinned>-alpine` with an inline `default.conf`: SPA fallback to `index.html`, and static caching as in the Plesk `nginx.conf`. It copies the measured output directory (M5).
- **Product-agnostic.** The Dockerfiles name only `aurora-back`, `aurora-front`, `backend/` and `frontend/` (AC4).

### 9. Workflow (`github/coolify/.github/workflows/deploy.yml`)
- A `resolve` job derives the environment from the branch name (`environments/<env>`), and a `changes` job detects which half changed (all on the first push).
- Per changed half:
  1. checkout;
  2. pnpm and node, then the backend unit tests (`pnpm --filter aurora-back test`, backend only);
  3. `docker/login-action` to `ghcr.io` with `GITHUB_TOKEN` (`permissions: packages: write`);
  4. `docker/build-push-action` with tags `<image>:<sha>` and `<image>:<env>`;
  5. the last step:
     - `ssh-agent` starts, and `printf '%s\n' "$KEY" | ssh-add -` loads the secret from stdin, so no key file is written on the runner;
     - `known_hosts` is written from `<ENV>_DEPLOY_SSH_KNOWN_HOSTS` (public data);
     - then `ssh -o StrictHostKeyChecking=yes -o UserKnownHostsFile=$RUNNER_TEMP/known_hosts -o BatchMode=yes -p "$PORT" catalyst-deploy@"$HOST" backend` (or `frontend`).
     The job's result is the deploy command's exit code.
- The image runs from the environment tag, which moves. The sha tag keeps every build addressable for a rollback by re-tagging. M2 measures that a redeploy re-pulls the moving tag.
  - **Alternative:** a write-ability token that PATCHes the tag to the sha before deploying. Rejected unless M2 forces it: it widens the server-held credential, and the deploy command would need to accept a tag argument.
- The workflow's only secret is `<ENV>_DEPLOY_SSH_KEY`. No runtime secret and no Coolify token is read (D4).

### 10. `catalyst pipeline`
- `templatesDir` becomes `dist/templates/pipeline`, resolved like `getBaseTemplatesDir()`.
- A set's files are laid out as they land in the project. The Plesk file moves to `github/plesk/.github/workflows/deploy.yml`.
- The command lists every file of the chosen set (dotfiles included). It checks all destinations first, refusing with the full list unless `--force`. Then it writes them all.
- `npm pack --dry-run` must list `dist/templates/pipeline/github/coolify/.github/workflows/deploy.yml`, because npm's default ignore list could drop dot-directories. Task 8 measures it.

### 11. Deploy trigger over SSH (owner decision on Q1: option b)
The owner rejected a Coolify instance domain, so the dashboard and API stay private. GitHub-hosted runners reach the server over SSH instead, with a key that can do exactly one thing.

- **Account: a dedicated `catalyst-deploy`, not root.**
  - **Why not root:** delivery 1 allows root login by key (`PermitRootLogin prohibit-password`, `roles/ssh/tasks/main.yml:18-20`). A root forced command would turn any flaw in the script, or in the `authorized_keys` options, into root on the server.
  - **What the account is:** a system user with a locked password (`!`), so the global `PasswordAuthentication no` and the lock both refuse passwords. It has no sudo entry and is not in the `docker` group, since Docker access is root-equivalent. Its home is `/var/lib/catalyst-deploy` (`0700`).
  - **Why it still gets `/bin/sh`:** sshd runs a forced command through the account's login shell (`<shell> -c <command>`). With `/usr/sbin/nologin` the command never runs. M7 verifies both the failure with `nologin` and the success with `/bin/sh`.
  - **Interaction with the T-160.1 hardening:** key-only SSH applies to every account. There is no `AllowUsers` list (`roles/ssh/tasks/main.yml:17-20`), so no sshd change is needed. fail2ban's `sshd` jail on the declared port counts failed authentications only (`maxretry 5` in `findtime 10m`). A runner offering one correct key succeeds on its first attempt. M7 checks this from a real runner.
- **`authorized_keys` entry, one per environment:**

  ```
  restrict,command="/usr/local/lib/catalyst/catalyst-deploy <env>" ssh-ed25519 AAAA… catalyst-deploy-<env>
  ```

  - `restrict` (OpenSSH ≥ 7.2; Ubuntu 22.04 ships 8.9) disables port, agent and X11 forwarding, PTY allocation and `~/.ssh/rc`. It also covers any restriction a future OpenSSH adds.
  - `command=` replaces whatever the client asks for. `scp` and `sftp` requests also arrive as the forced command, so they are rejected by the argument check below.
  - The file is `/var/lib/catalyst-deploy/.ssh/authorized_keys`, owned by root (`0644`, directory `0755`, owner root). The account cannot rewrite its own entries. M7 confirms that sshd's `StrictModes` accepts root ownership.
  - The playbook writes exactly the given entries, and `--check` reports any other line as drift.
- **The deploy script `catalyst-deploy`:**
  - It is shipped in the bundle (`roles/deploy/files/catalyst-deploy`), installed `0755 root:root` in `/usr/local/lib/catalyst/`, and written in POSIX `sh`.
  - `$1` is the environment fixed by the entry. It is validated again as `^[a-z][a-z0-9-]*$`.
  - `$SSH_ORIGINAL_COMMAND` must be exactly `backend` or `frontend`; anything else exits 2 before any file is read. The one free word is justified: the workflow deploys only the half that changed (decision 9). It is an allowlist of two constants, never interpolated, and it selects a line of `<env>.apps`.
  - **Image tag:** there is no tag argument. The application always pulls `:<env>`, and CI moves that tag (decision 9).
  - It reads the token from `<env>.token` with the shell's `read`, a builtin, so the token never reaches an argument list. It writes the curl config to curl's stdin: `printf 'header = "Authorization: Bearer %s"\n' "$token" | curl --config - …` (`printf` is a `sh` builtin).
  - It calls `POST http://localhost:8000/api/v1/deploy?uuid=<uuid>&force=true` and parses `deployment_uuid` with `python3 -c` (the JSON travels on stdin; Python is present for Ansible). It then polls `GET /api/v1/deployments/<deployment_uuid>` every 5 s, up to a bounded timeout (15 min), and prints status transitions.
  - It exits 0 on `finished`, and 1 on `failed`, `cancelled-by-user`, a timeout or an HTTP error, after printing the status. It never prints the token or a response body that could carry values.
  - **Reaching port 8000:** a process on the host connecting to `localhost:8000` does not cross `DOCKER-USER`. Delivery 1 measured this for the SSH tunnel, as root. M7 measures it for `catalyst-deploy`.
- **Where it lives (gate A4):** a new role `deploy` in the existing `coolify-server` bundle, tagged and run after `coolify`. It is a role rather than tasks in `ssh` or `coolify` because it is its own concern: an account, a script and per-environment entries. The token and app files are written by the application adapter, not by the playbook. They depend on Coolify resources that exist only after the application layer, so the audit does not judge them.
- **Known limit:** if the provider's firewall or a VPN restricts the SSH port, the runners cannot connect. The CLI does not rely on the provider layer (T-160.1), and the guide states it.
- **Alternatives:**
  - Root plus a forced command: rejected above.
  - One key per half (no free word): it doubles keys and secrets for no security gain over a two-word allowlist.
  - Deploying both halves always (no free word): it restarts an unchanged application on every push.
  - A self-hosted runner on the server: rejected, because it puts the whole CI workload, and its secrets, on the production host.

### 12. Secret inventory
| Secret | Where it lives | How it travels | Who can read it |
|---|---|---|---|
| Decrypted runtime variables | Only encrypted in the repo (`.env.<env>.enc`). In clear, in CLI memory, and in Coolify's encrypted store | sops stdout → memory → curl config on stdin over SSH | The developer with the age key; Coolify root/`read:sensitive` tokens; the container process |
| Age key | `SOPS_AGE_KEY_FILE` or `<back.dir>/.keys/age.txt` on the laptop (gitignored `/.keys`) | Path in the sops child's env (sops's documented input); content never read by the CLI | The developer |
| OAuth key pair | `<back.dir>/oauth-*.key` on the laptop (gitignored `*.key`); Coolify store; key files inside the container (`umask 077`) | Memory → curl stdin; the entrypoint writes the files | The developer; Coolify root; the container user |
| Per-run Coolify token (`root`) | CLI memory for one run; revoked in `finally` | Tinker stdout over SSH → curl stdin | The CLI process |
| Deploy token (`deploy`[+`read`]) | `/var/lib/catalyst-deploy/<env>.token` (`0400 catalyst-deploy`); hashed in Coolify | Tinker stdout → `install /dev/stdin` in one server-side pipe; read by the deploy script with the `read` builtin → curl config on stdin | The deploy account (through the forced command); root |
| Private deploy key | GitHub secret `<ENV>_DEPLOY_SSH_KEY` only | `node:crypto` in laptop memory → `gh secret set` stdin; in CI → `ssh-add -` stdin | Workflow runs of the repository |
| Database and Redis passwords | Coolify's database (resource) and app variables | `randomBytes` → curl stdin at creation; read back with the session token | Coolify root; the container |
| Registry token (`read:packages`) | `CATALYST_GHCR_TOKEN` on the laptop; `/root/.docker/config.json` on the server (Docker's own clear store, root-only) | Env var → `docker login --password-stdin` over SSH | The developer; root on the server |
| `GITHUB_TOKEN` (CI push) | Issued by GitHub per run | `docker/login-action` | The workflow run |

Nothing is logged: the adapter logs only resource names and changed-item labels, and `RemoteShellPort` results with bodies are never passed to the logger.

### 13. Recorded defaults (orchestrator, revisable by the owner)
- PM2 via `pm2-runtime` (decision 8).
- The API is enabled and tokens are created over SSH (decision 5).
- The registry credential comes from a developer-supplied env var, followed by `docker login` (decision 5).
- Declared domains get https through Traefik and Let's Encrypt. DNS is managed by the CLI only with `deployment.dns.provider: ionos` (owner decision, decision 3b).
- Migrations run on boot (`DATABASE_MIGRATE_ON_BOOT`, decision 6).
- Uploads live on a persistent volume (decision 3).
- **Dashboard domain:** out of scope. The dashboard stays behind the SSH tunnel (Q1, option b).

### 14. Test strategy
TDD with mocha + chai, runner `pnpm cli:test`, scoped as `pnpm --dir packages/cli exec mocha --forbid-only "test/deploy/<file>.test.ts"` (after `pnpm --dir packages/cli install`). Pure, unit-tested modules:
- the application validation in `resolveDeployment` (DNS provider values, `dns_zone` rules, the IPv4 host, the error for a zone without a provider);
- the DNS case selection and the URL printout (fake `DnsPort`: case 1 calls it once per target with `A` → host, cases 2 and 3 never; `unchanged` is not a changed item);
- `decryptToString` (fake runner; nothing written);
- the runtime-configuration builder (union, collisions, exact set);
- the curl config builder (escaping, no secret in argv);
- the desired-state and diff builders, from captured API responses (fixtures from M1–M3);
- the tinker command builders: the session token, and the server-side token-to-file pipe whose stdout is empty (the argv holds no secret);
- the deploy-key builder (OpenSSH public line, fingerprint, private format) and the keep/rotate plan (every combination of entry, secret and fingerprint);
- the `known_hosts` line builder (port qualification);
- the playbook vars for the deploy role (public keys only);
- the GitHub adapter argv/stdin split;
- the pipeline copy rule (destinations from the set layout, overwrite refusal).

The adapter is tested with a fake `RemoteShellPort` and a fake `CiCdPort`: call order, session revoked on failure, idempotent second run, the private deploy key reaching only `setSecrets`, and the secret-then-fingerprint order. The service and command are tested with fake ports. The deploy script is checked with `sh -n` and `shellcheck`, and run against a fake `curl` on the PATH: argument allowlist, exit codes, no token in argv. Ansible, images, workflow, sshd behavior and Coolify behavior are verified on real servers (task group 10), since mocha cannot exercise them.

## Risks / Trade-offs

- [Coolify API facts were read, not run] → Measurement tasks M1–M5 run before the dependent code, and the fixtures come from real responses.
- [Tinker token creation is not a public Coolify interface and may change across versions] → Coolify's version is pinned (delivery 1). A bump is a reviewed YAML edit, and the measurement is repeated then. The failure is visible (no token, so the run fails).
- [The moving environment tag means the image that runs is not the sha in Coolify's view] → The sha tag is pushed too, and the workflow log ties each deploy to its sha.
- [GitHub holds a key that logs in to the server] → `restrict` plus a forced command, a non-root account without Docker, a two-word allowlist, and a token limited to deploying. The worst case of a leaked key is a redeploy of the current image of one environment. Rotation means deleting the secret and running `provision`.
- [A shared GitHub runner IP banned by fail2ban after someone else's failures] → It blocks deployments for `bantime` (10 min). This is accepted, measured in M7, and documented. Widening `ignoreip` to GitHub's ranges was rejected, because they also host attackers.
- [SSH restricted at the provider (VPN)] → The runners cannot connect. This is the known limit in the proposal and the guide.
- [Let's Encrypt needs public DNS and inbound 80, and the GitHub runner needs a reachable server] → Neither can be measured on Multipass. Both need the public server of Q2. Case 3 needs no owned domain; case 1 with IONOS is measured only if the owner supplies a zone (optional evidence).
- [A generated domain that changes, or has no certificate] → The frontend's compile-time URL would break. M8 measures this before task 6.6, and the owner is asked if it fails (decision 3b).
- [The frontend build OOM on small servers] → Avoided by D1: images build on GitHub runners.
- [`gh` variables are visible to anyone with repository read access] → Only non-secret values are variables: host, port, host keys, fingerprint and configuration name.
- [Docker's `config.json` holds the registry token in clear] → Docker's own design, root-only, a read-only scope. Listed as an allowed clear-text copy in the spec.

## Migration Plan

- Existing Coolify projects (delivery 1 only) add `back`/`front` and an optional `back.redis`. The next `provision` creates the deploy account and the application layer, and the next `provision audit` covers the deploy account.
- Rollback: the change is additive in the CLI. Coolify resources are never deleted by the CLI, so they are removed by hand in the dashboard when needed.

## Open Questions

Owner questions:
- **Q1 [DECIDED 2026-10-16, option b].** CI reaches the server over SSH with a restricted deploy key and a forced command. There is no Coolify instance domain (decision 11).
- **Q2 (blocking for tasks 1.8, 1.9 and 10.5).** Multipass VMs cannot obtain Let's Encrypt certificates or be reached by GitHub-hosted runners. Case 3 (generated domain) needs only a public server and a throwaway GitHub repository, not an owned domain. An IONOS zone is optional evidence for case 1. Measurements M1–M5, most of M7, and acceptance criteria 1–4 run on Multipass. TLS, the run from a real runner, fail2ban under real runner traffic, and acceptance criterion 5 need a public server with DNS names under a domain the owner controls, plus a throwaway GitHub repository. Which server, domain and repository?

Measurements. They are deferrable, because each one is a task scheduled before the code that depends on it. Results are recorded here as [ANSWERED].
- **M1. API session.** On a VM provisioned by delivery 1's CLI, measure:
  - setting `is_api_enabled` through `psql` takes effect without a restart;
  - the tinker token with `currentTeam` 0 authenticates (`GET /api/v1/teams/current`), and revocation by id;
  - `curl --config -` with a multiline body on stdin over SSH;
  - the duration of 30 sequential calls.
- **M2. Deploy token.** Measure:
  - abilities `['deploy']` vs `['deploy','read']` for `POST /deploy` and `GET /deployments/{uuid}`;
  - a PATCH with the deploy token is refused;
  - a redeploy of a docker image application re-pulls a moved tag.
- **M3. Resources.** Measure:
  - the create/list/PATCH bodies and responses for projects, environments, PostgreSQL (with a given password), Redis, docker image applications (domains, `ports_exposes`, health check, `autogenerate_domain`);
  - the env bulk upsert and read with `root`, and the delete;
  - the `is_literal`/`is_multiline`/`is_buildtime` behavior with `$` and a PEM;
  - the persistent storage API for applications (does it exist, its fields, whether the content is encrypted);
  - the restart policy after a reboot.
- **M4. Registry.** Measure:
  - `docker login ghcr.io --password-stdin` with a classic PAT `read:packages`, and the accepted `--username`;
  - a fine-grained token is refused;
  - Coolify's pull of a private image uses `/root/.docker/config.json`;
  - Coolify's registry route (`api.php:197`) as an alternative.
- **M5. Images.** On a fresh `catalyst new` + `catalyst add identity` project, measure:
  - `pnpm deploy --prod` under pnpm 12;
  - the `.graphql` files needed at runtime;
  - the frontend output directory;
  - the image sizes;
  - `pm2-runtime start dist/src/main.js` reaching the listening line;
  - `/api/health` 200;
  - the entrypoint writing the keys with `0600`.
- **M7. Deploy account and forced command.** On Multipass, except the last two points, which need Q2's server. Measure:
  - with the entry of decision 11, `ssh` with no command, `ssh … sh`, `ssh … 'backend; id'`, `ssh -L 9000:localhost:8000 …`, `ssh -R …`, `ssh -A …`, `scp` and `sftp` each get no shell, no forward and no copy, and Coolify logs no call;
  - `/usr/sbin/nologin` as the login shell prevents the forced command, and `/bin/sh` runs it;
  - a root-owned `authorized_keys` passes `StrictModes`;
  - `catalyst-deploy` reaches `localhost:8000` with the firewall of delivery 1 active;
  - `ps -eo args` sampled during a deploy never shows the token;
  - `ssh-add -` on `ubuntu-latest` accepts the `node:crypto` PKCS#8 ed25519 key (otherwise the `openssh-key-v1` serializer is used);
  - from a real GitHub-hosted runner: the deploy step succeeds with strict host-key checking, and the runner's IP is absent from `fail2ban-client status sshd` after 10 consecutive deploys.
- **M8. Generated domain (case 3).** On Q2's public server, for a docker-image application created without `domains`, measure:
  - which create parameter or field makes Coolify 4.4.6 generate the domain;
  - the exact shape and scheme of the generated domain;
  - which response or GET field returns it;
  - whether it stays the same across redeploys and PATCHes of unrelated fields;
  - whether Let's Encrypt issues a certificate for it.
  Until recorded, case 3 asserts only that Coolify generates a domain and the CLI prints it.
