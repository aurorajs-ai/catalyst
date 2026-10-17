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
  - environment names and `project.name` match `^[a-z][a-z0-9-]*$`, because together they form the deploy identity `<project>.<env>` that reaches the forced command, the server's file names, the Coolify token name and the key comment (decision 5, "Deploy identity"); the GitHub secret names use the environment name only;
  - `project.repo` (`owner/name`) is valid.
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
5. Summary: changed items per layer, plus a line that names each already-deployed application whose configuration changed (variables, or a PATCHed field such as its domain) and says it applies at that application's next deployment: a push to `environments/<env>` that changes its folder, or a redeploy from the Coolify dashboard. The exception is `front.env_configuration` (the GitHub variable `<ENV>_FRONT_ENV_CONFIGURATION`): it is built into the frontend image, so for it the line says that only a push that changes `frontend/` applies it, and offers no dashboard redeploy. `provision` deploys nothing.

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
- **API shapes the diff relies on (M3).**
  - **Domains.** `POST`/`PATCH` take `domains`, but `GET /applications/{uuid}` returns the domain as `fqdn`. The diff compares the desired `domains` with the comma-split `fqdn`.
  - **Variables.** `GET …/envs` returns every key twice: once with `is_preview: false` and once with `is_preview: true`. The diff reads only the `is_preview: false` rows. Deleting an undeclared key deletes every row with that key (both uuids), because `DELETE …/envs/{env_uuid}` removes one row only. An identical bulk body changes nothing (same uuids, same `updated_at`), and only differing keys are sent.
  - **Deployed.** An application counts as deployed once `GET /deployments/applications/{uuid}` lists a deployment with status `finished`. Neither `status` nor `last_online_at` proves it: Coolify sets `last_online_at` on an application that was never deployed (measured: `08:29:43`, before the application's own `created_at`). The CLI reads the list only when a variable changed.
  - **Port.** A `PATCH` of `ports_exposes` is not applied by the proxy: the next deployment kept the old `loadbalancer.server.port`, and the application answered `502` (M3). The port is therefore set only at creation. A differing `ports_exposes` on an existing application is an error naming the application, Coolify's limitation, and the remedy (delete the application in the dashboard, then run `provision`). The CLI never recreates on its own. The ports are template constants (3000 and 80), so this fires only after a hand edit.
  - **Domain change.** Whether a `PATCH` of `domains` followed by a deployment regenerates the Traefik labels is **not measured** (task 1.11). If 1.11 shows the port's limitation, a domain change gets the same rule.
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
- **Printing the URLs.** After `ensureApplications`, the run prints each application's public URL: `https://<domain>` in cases 1 and 2, and the value read from the application in case 3 (`http://`, per M8).
- **The frontend's backend URL.** `environment.api` must be an absolute URL fixed at build time, and the workflow builds the frontend with `--configuration=<ENV>_FRONT_ENV_CONFIGURATION`. The workflow therefore never computes the backend URL: it comes from the developer's environment file.
  - `environment.api` is an object: `graphql` is the backend URL plus `/graphql`, and `rest` is the backend URL plus `/api`.
  - In cases 1 and 2 the developer writes `https://<back.domain>` there, and `https://<front.domain>` in `APP_CORS_ORIGIN`, before the first deploy.
  - In case 3 the URLs exist only after the first `provision` creates the applications, and they are `http://` (M8: no certificate for the generated domain; HTTPS needs a declared domain). The guide's order, in "Commands, in order", is `provision` → copy the printed URLs into the environment file and the encrypted `APP_CORS_ORIGIN` → `env encrypt` → commit and push → `provision` (applies the variable) → `deploy`.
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
- **Per-run token.** The run creates the token over SSH as a CLI constant (no secret in argv): `docker exec coolify php artisan tinker --execute '<php>'`. The PHP sets `session(['currentTeam' => Team::find(0)])` and calls `User::find(0)->createToken('catalyst-provision-<random>', ['root'])`, and the PHP prints `TOKEN=<plain token>` as its last line. **Success is judged by that stdout marker, never by the exit code:** tinker and ssh exit 0 even when the PHP throws (M1: a `QueryException` with exit 0). A run without the marker fails with the remote output's first line, with any token removed. Revocation prints the deleted row count, and anything but `1` is a failure. The run revokes the token in `finally` by its id, and a revoke failure is reported and fails the run. The session ability is `root`, because environment values are returned only to `read:sensitive`/`root`. M1 measures it, including `GET /api/v1/teams/current` with the token.
- **Deploy identity.** The server-side deploy state is keyed by project AND environment, `<project>.<env>`, because one server can host several projects that each have a `prod` (measured on the owner's server: `aurora-catalyst-test` and `catalyst-final` overwrote each other's `prod` files, token and key). Both names match `^[a-z][a-z0-9-]*$`, so the dot cannot appear in either and the pair is unambiguous. The identity names the files (`<project>.<env>.apps`, `<project>.<env>.token`), the Coolify deploy token, the `authorized_keys` comment and the forced-command argument. The GitHub secret and variable names stay `<ENV>_DEPLOY_SSH_*`: they live in the project's own repository.
- **Deploy token (never leaves the server).** Named `catalyst-deploy-<project>.<env>`, with abilities `['deploy','read']`. Measured: `['deploy']` gets `403` on `GET /deployments/{uuid}`, and `['deploy','read']` gets `200` on both calls (M2, partial). `read` excludes sensitive values.
  - It is created and stored in one server-side command: the tinker output is piped into `install -m 0400 -o catalyst-deploy -g catalyst-deploy /dev/stdin /var/lib/catalyst-deploy/<project>.<env>.token.tmp`, then `mv -f` over `<project>.<env>.token` (uutils `install`, Ubuntu 26.04, fails on an existing destination from `/dev/stdin`; a new temp file works on both coreutils, and the rename is atomic). The pipe is `tinker … | sed -n 's/^TOKEN=//p' | install … && mv -f …`, then `test -s <file> && echo CATALYST_OK`, so the marker follows the rename. When the PHP throws, the file is empty, the marker is missing, and the run fails. The command is built from constants and the validated environment name, and its only stdout is the marker. The token travels only inside the server's pipe, never back over SSH.
  - Beside it, `<project>.<env>.apps` (`0400`, same owner, written the same way) holds `BACKEND_UUID=<uuid>` and `FRONTEND_UUID=<uuid>`. The uuids are validated as `^[a-z0-9]+$` before they are written.
  - A new token is issued when the Coolify token named `catalyst-deploy-<project>.<env>` or its file is missing. Every older token with that name is revoked first. The app file is rewritten only when it differs.
- **Deploy key pair (CI → server).**
  - **Generation:** in memory on the laptop with `node:crypto` `generateKeyPairSync('ed25519')`. Pure functions then serialize the public half as an OpenSSH line and compute its `SHA256:` fingerprint.
  - **Private half format:** an unencrypted `openssh-key-v1` block, written by a small pure-JS serializer. Measured (M7): `ssh-add -` and `ssh-keygen -y` refuse the `node:crypto` PKCS#8 PEM on OpenSSH 10.3p1 and on 9.6p1 (the Ubuntu 24.04 package). The serialized block is accepted by both, and its fingerprint equals `ssh-keygen -lf`. The `ubuntu-latest` runner image is still checked in task 1.8.
  - **Why not the existing generator:** `SshKeygenAdapter` writes the private key to a temporary directory (`adapters/ssh-keygen.adapter.ts:11-24`), so it is not reused. The private half exists only in memory and in `gh secret set`'s stdin.
  - **Idempotence, given that a GitHub secret cannot be read back.** The fingerprint is stored as the GitHub variable `<ENV>_DEPLOY_SSH_KEY_FINGERPRINT`. A pair is kept when three things hold together:
    - the server has an entry for `<project>.<env>`;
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
- **Registry credential.** One per server, shared by every project on it (a later project's token replaces it): see "Several projects on one server" in decision 11. The run executes `docker login ghcr.io --username <u> --password-stdin` over `RemoteShellPort`, with the token on stdin, when `CATALYST_GHCR_TOKEN` is set. When the variable is unset, it checks `/root/.docker/config.json` for a `ghcr.io` entry. M4 measures whether Coolify's pulls use it, and which `--username` GHCR accepts. The guide asks for a classic PAT with `read:packages` (M4 confirms that fine-grained tokens are refused).

### 6. Runtime configuration
- `domain/sops.ts` gains `decryptToString({ file, keyFile, runner })`. It runs `sops --decrypt --input-type binary --output-type binary <file>` with `SOPS_AGE_KEY_FILE` in the child's environment, which is sops's documented input. It returns stdout and writes nothing to disk. The key file is resolved as `SOPS_AGE_KEY_FILE`, then `<back.dir>/.keys/age.txt`. `executeSops` is unchanged.
- **CLI-owned keys.** `OAUTH_PRIVATE_KEY`, `OAUTH_PUBLIC_KEY`, `DATABASE_{HOST,PORT,USER,PASSWORD,SCHEMA}` when `back.database` is declared, and `REDIS_{HOST,PORT,PASSWORD}` when `back.redis: true`. A collision with the decrypted file is an error naming the key and the file. That error is golden rule 2: the mistake is born in the file, and silently overriding it would hide it.
  - **Alternative:** "the resource wins". Rejected: the developer would believe their value is used.
- **Values.**
  - `DATABASE_HOST` and `REDIS_HOST` are the resource uuids (Coolify's internal host name on network `coolify`).
  - The ports are 5432 and 6379.
  - `DATABASE_SCHEMA` is `back.database.name` (the backend reads it as the database name, `drizzle-config.module.ts`).
  - **Passwords.** The CLI generates both passwords with `crypto.randomBytes(24).toString('base64url')`, only when the resource is created, and sends them in the create body.
    - Measured: `POST /databases/postgresql` accepts `postgres_password`, and `GET` returns the same value.
    - Measured: `POST /databases/redis` accepts `redis_password` (`201`), but `GET` has no such field. The password appears only inside `internal_db_url` (`redis://default:<pw>@<uuid>:6379/0`), and its length there (32) matches the generated value.
    - The database resource is the single source of its password (D4: `DATABASE_*` and `REDIS_*` come from the created resources). On every run, the desired `DATABASE_PASSWORD` and `REDIS_PASSWORD` are derived from the resource: `postgres_password` for PostgreSQL, and the password of the parsed `internal_db_url` for Redis. They then go through the same diff as every other variable. There is one path, with no branch on a missing variable.
    - Nothing is written on the laptop.
- **Exact set.** The application holds exactly the CLI-owned keys plus the decrypted keys. Other keys are deleted and reported, the same "exactly the declared rules" stance delivery 1 took for the firewall. Variables are runtime-only (`is_buildtime: false`) and literal (`is_literal: true`). Measured: a `$` value reaches the container unchanged, while with `is_literal: false` it is interpolated. The PEM values are `is_multiline: true`. Coolify trims a value's trailing newline (M3), so the diff compares values with the trailing newline stripped, and the entrypoint writes each key with a final newline.
- **Where Coolify keeps the values (M3).** Coolify encrypts the values in its database. **It also writes all of them in clear to `/data/coolify/applications/<uuid>/.env` on every deployment** (`0644 root`, PEM included), and `docker inspect` shows them. The parent `/data/coolify/applications` is `0700`, owned by uid 9999, so only root and Coolify read it, and the `catalyst-deploy` account cannot. This is Coolify's behavior, and the change does not fight it (YAGNI). AC3 concerns the repository, where the values exist only encrypted. The guide's security notes state the on-disk copy.
- **Variables the developer owns in the encrypted file** (the guide lists them): `APP_CORS_ORIGIN` (the frontend's public URL, decision 3b), `TRUST_PROXY` (Traefik is one hop), `DATABASE_MIGRATE_ON_BOOT=true` (migrations on boot, orchestrator default), the `MAILER_*` settings that `identity` requires, `NODE_ENV=production`, `APP_TIMEZONE`/`TZ`, and `LOGGER_ERROR_LOG_PATH`/`LOGGER_CONSOLE_LOG_PATH`.
  - The backend dies at boot without the logger paths (M5: `Cannot log to file without filename or stream.`, and `EACCES` under the root-owned `WORKDIR`). The guide gives them values under the image's log directory, `/app/backend/logs/`.
  - The CLI does not inject them: they are application variables like any other.
  - The scaffold ships no `.env.example`-style file that names them. Its only env template is `templates/backend/env/.env`, which this change neither reads nor edits.

### 7. OAuth key pair
The CLI reads or generates `<back.dir>/oauth-{private,public}.key` with the existing read-or-generate logic. It extracts a shared function from `plan-resolver.ts:29-47` and does not copy it. It sends both keys as `OAUTH_PRIVATE_KEY`/`OAUTH_PUBLIC_KEY`, which are multiline, literal and runtime-only.

The backend image's entrypoint (inline in the Dockerfile) writes them with `umask 077` to `"$OAUTH_PRIVATE_KEY_PATH"` and `"$OAUTH_PUBLIC_KEY_PATH"`, defaulting to `/app/backend/.keys/oauth-*.key`. It then `unset`s both content variables and `exec`s PM2, so the backend process never sees the contents.
- **Alternatives:**
  - A Coolify file mount. The API exists (M3: storage `type: file`). It is rejected on simplicity, not secrecy. Its content is written in clear under `/data/coolify/applications/<uuid>/` and bind-mounted, which is no worse than the variables, since those land in clear in that directory's `.env` too (decision 6). The variable plus `0600` entrypoint approach is kept because it is measured working: the keys are written `-rw------- node node`, byte-equal to the source, and the backend process environment holds neither content variable (M5). It also reuses the variable diff instead of adding a second, storage diff.
  - Keys inside the SOPS file. That would mean pasting a multiline PEM into dotenv, which is error-prone; the key files beside the backend (gitignored `*.key`) already exist.
  - Reading the key contents from an environment variable in the backend. That needs a `core-back` change (supervised-only).

### 8. Images (`github/coolify` set, plain files)
- **Build context.** The repository root (lockfile and workspace) and `-f backend/Dockerfile`. BuildKit reads `backend/Dockerfile.dockerignore` beside the Dockerfile.
- **The backend Dockerfile:**
  - The `build` stage on `node:24-bookworm-slim` (pinned digest) runs `corepack enable`, `pnpm install --frozen-lockfile --filter aurora-back...`, `pnpm --filter aurora-back build`, and copies `src/**/*.graphql` beside `dist`, preserving their path, as the Plesk workflow does. It then runs `pnpm --filter aurora-back deploy --prod /out`. Measured under pnpm 12.5.1: it works as is (M5).
  - The `runtime` stage on the same base installs `pm2@<pinned>` globally and sets `WORKDIR /app/backend`. It copies `/out` (`package.json` + `node_modules`), `dist`, and the `.graphql` files. It installs `curl`, pinned, with `apt-get install --no-install-recommends`, and keeps `/bin/sh`: Coolify runs the health check inside the container through `/bin/sh` with `curl` or `wget` (M3), and the slim base has neither (M5). It creates `/app/backend/logs/` owned by `node` for the logger paths (decision 6). It sets `ENV NODE_ENV=production APP_PORT=3000 OAUTH_PRIVATE_KEY_PATH=… OAUTH_PUBLIC_KEY_PATH=…`, runs as user `node`, and uses `ENTRYPOINT ["/usr/local/bin/catalyst-entrypoint"]` and `CMD ["pm2-runtime", "start", "dist/src/main.js"]`.
- **AC2 wording.** The acceptance criterion says `pm2 start dist/src/main.js`. `pm2 start` daemonizes, so the container's PID 1 would exit. `pm2-runtime start` is PM2's foreground mode for containers. This is the orchestrator default, and it is revisable. **AC2 evidence (M5):** the scaffold prints no line with the port. The listening line is evidenced by PM2's `App [main:0] online`, followed by `[NestApplication] Nest application successfully started`, plus `GET /api/health` → `200`.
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
- **`authorized_keys` entry, one per project and environment:**

  ```
  restrict,command="/usr/local/lib/catalyst/catalyst-deploy <project>.<env>" ssh-ed25519 AAAA… catalyst-deploy-<project>.<env>
  ```

  - **Several projects on one server.** The registry credential is not per project: the server holds ONE `ghcr.io` login (`/root/.docker/config.json`), so a second project's `provision` with its own `CATALYST_GHCR_TOKEN` replaces it. Projects that share a server therefore need a token that can read the packages of all of them (an organization-level classic token, for example). The playbook writes exactly the entries it is given, so the CLI carries over every entry that is not the running project's (`chooseDeployKeys` keeps other projects' entries untouched) and keeps or rotates only its own. Provisioning project B therefore leaves project A's entry, files and token alone, and A still deploys its own applications.
  - **Old format.** An entry of the earlier `<env>`-only shape (`command="… catalyst-deploy <env>"`, comment `catalyst-deploy-<env>`) belongs to no project: it is not parsed as an entry, so the next `provision` of any project on that server drops it, and `provision audit` reports it as an extra line until then. Consequence, stated plainly: the key of that old entry stops logging in, so the CI of the project that held it fails at its deploy step until that project runs `provision` again (which issues it a new key). No server in production holds such an entry; only the test server did.

  - `restrict` (OpenSSH ≥ 7.2; Ubuntu 22.04 ships 8.9) disables port, agent and X11 forwarding, PTY allocation and `~/.ssh/rc`. It also covers any restriction a future OpenSSH adds.
  - `command=` replaces whatever the client asks for. `scp` and `sftp` requests also arrive as the forced command, so they are rejected by the argument check below.
  - The file is `/var/lib/catalyst-deploy/.ssh/authorized_keys`, owned by root (`0644`, directory `0755`, owner root). The account cannot rewrite its own entries. M7 confirms that sshd's `StrictModes` accepts root ownership.
  - The playbook writes exactly the given entries, and `--check` reports any other line as drift.
- **The deploy script `catalyst-deploy`:**
  - It is shipped in the bundle (`roles/deploy/files/catalyst-deploy`), installed `0755 root:root` in `/usr/local/lib/catalyst/`, and written in POSIX `sh`.
  - `$1` is the deploy identity fixed by the entry. It is validated again as two names joined by one dot, `^[a-z][a-z0-9-]*\.[a-z][a-z0-9-]*$`, and the script builds `<project>.<env>.apps` and `<project>.<env>.token` from it.
  - `$SSH_ORIGINAL_COMMAND` must be exactly `backend` or `frontend`; anything else exits 2 before any file is read. The one free word is justified: the workflow deploys only the half that changed (decision 9). It is an allowlist of two constants, never interpolated, and it selects a line of `<project>.<env>.apps`.
  - **Image tag:** there is no tag argument. The application always pulls `:<env>`, and CI moves that tag (decision 9).
  - It reads the token from `<project>.<env>.token` with the shell's `read`, a builtin, so the token never reaches an argument list. It writes the curl config to curl's stdin: `printf 'header = "Authorization: Bearer %s"\n' "$token" | curl --config - …` (`printf` is a `sh` builtin).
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
| Decrypted runtime variables | Only encrypted in the repo (`.env.<env>.enc`). In clear in CLI memory. Encrypted in Coolify's database, and in clear in `/data/coolify/applications/<uuid>/.env` on every deploy (root and Coolify only) | sops stdout → memory → curl config on stdin over SSH | The developer with the age key; Coolify root/`read:sensitive` tokens; the container process |
| Age key | `SOPS_AGE_KEY_FILE` or `<back.dir>/.keys/age.txt` on the laptop (gitignored `/.keys`) | Path in the sops child's env (sops's documented input); content never read by the CLI | The developer |
| OAuth key pair | `<back.dir>/oauth-*.key` on the laptop (gitignored `*.key`; the private key is written `0600`); Coolify store; key files inside the container (`umask 077`) | Memory → curl stdin; the entrypoint writes the files | The developer; Coolify root; the container user |
| Per-run Coolify token (`root`) | CLI memory for one run; revoked in `finally` | Tinker stdout over SSH → curl stdin | The CLI process |
| Deploy token (`deploy`[+`read`]) | `/var/lib/catalyst-deploy/<project>.<env>.token` (`0400 catalyst-deploy`); hashed in Coolify | Tinker stdout → `install /dev/stdin` in one server-side pipe; read by the deploy script with the `read` builtin → curl config on stdin | The deploy account (through the forced command); root |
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

- [On Ubuntu 26.04 the system Python is 3.14.4, while the pinned `ansible-core 2.17.14` declares controller support for Python 3.10-3.12 only] → Measured working with 0 warnings across every run (M9). The pin stays: 2.17 is the last line that supports Python 3.10, which Ubuntu 22.04 ships. If a later `ansible-core` bump is needed for 3.14, it must keep 3.10 working or drop 22.04.
- [Coolify writes every runtime variable in clear to `/data/coolify/applications/<uuid>/.env` (`0644 root`, under a `0700` uid-9999 parent), and `docker inspect` shows them] → Coolify's own behavior, readable by root and Coolify only, and accepted (YAGNI). The repository holds the values only encrypted (AC3). The guide's security notes state it, and no artifact claims "encrypted at rest" without this qualifier.
- [Coolify does not apply a `PATCH` of `ports_exposes` to its proxy labels] → The port is set at creation only, and a difference is an error with the remedy (decision 3). The same question for domains is measured in task 1.11.

- [Coolify API facts were read, not run] → Measurement tasks M1–M5 run before the dependent code, and the fixtures come from real responses.
- [Tinker token creation is not a public Coolify interface and may change across versions] → Coolify's version is pinned (delivery 1). A bump is a reviewed YAML edit, and the measurement is repeated then. The failure is visible (no token, so the run fails).
- [The moving environment tag means the image that runs is not the sha in Coolify's view] → The sha tag is pushed too, and the workflow log ties each deploy to its sha.
- [GitHub holds a key that logs in to the server] → `restrict` plus a forced command, a non-root account without Docker, a two-word allowlist, and a `deploy`/`read` token that stays on the server. The worst case of a leaked key is a redeploy of the current image of one environment, because the forced command sends only `POST /deploy`. M2 measured that the `deploy` ability also allows `restart` and `stop` of an application; only a process that reads the token file (root or the deploy account) can use them. Coolify has no narrower ability. Rotation means deleting the secret and running `provision`.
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
- **Q2 [DECIDED 2026-10-17]: the owner's server 194.164.160.215 (Ubuntu 26.04, amd64) and the throwaway repository avvale/aurora-catalyst-test; no owned domain (case 3).** Original question, blocking for tasks 1.8, 1.9 and 10.5:** Multipass VMs cannot obtain Let's Encrypt certificates or be reached by GitHub-hosted runners. Case 3 (generated domain) needs only a public server and a throwaway GitHub repository, not an owned domain. An IONOS zone is optional evidence for case 1. Measurements M1–M5, most of M7, and acceptance criteria 1–4 run on Multipass. TLS, the run from a real runner, fail2ban under real runner traffic, and acceptance criterion 5 need a public server with DNS names under a domain the owner controls, plus a throwaway GitHub repository. Which server, domain and repository?

Measurements. They are deferrable, because each one is a task scheduled before the code that depends on it. Results are recorded here as [ANSWERED].
- **M1. API session.** On a VM provisioned by delivery 1's CLI, measure:
  - setting `is_api_enabled` through `psql` takes effect without a restart;
  - the tinker token with `currentTeam` 0 authenticates (`GET /api/v1/teams/current`), and revocation by id;
  - `curl --config -` with a multiline body on stdin over SSH;
  - the duration of 30 sequential calls.

  **[ANSWERED 2026-10-16, task 1.3]** Multipass VM `t1602`, Ubuntu 24.04 arm64, 2 CPU / 4 GB / 20 GB, provisioned by the built delivery-1 CLI (`provision` exit 0, 17 items, 135 s). Raw responses (secrets redacted) are in the session scratchpad `fixtures/m1-*`, outside the repository.
  - API state after delivery 1: `select is_api_enabled from instance_settings` → `f`. With a valid token, `GET /api/v1/teams/current` → `403 {"success":true,"message":"API is disabled."}`; a bogus token → `401 {"message":"Unauthenticated."}`. `GET /api/v1/health` → `200 OK` without a token.
  - `update instance_settings set is_api_enabled = true` through `docker exec coolify-db psql` takes effect at once, with no restart: the next call → `200`.
  - Token: `ssh … "sudo docker exec coolify php artisan tinker --execute '<php>'"`, with `session(["currentTeam" => App\Models\Team::find(0)]); $t = App\Models\User::find(0)->createToken("catalyst-provision-…", ["root"]); echo "TOKEN=".$t->plainTextToken.PHP_EOL;`. Stdout is exactly one line; the token is `<id>|<48 chars>`. The row in `personal_access_tokens` has `team_id 0`, `abilities ["root"]`.
  - `GET /api/v1/teams/current` with it → `200 {"id":0,"name":"Root Team",…}`.
  - Without `currentTeam` in the session, tinker prints a `QueryException` (not-null violation on `team_id`) and **ssh/tinker still exit 0**. The CLI must judge success by a stdout marker (here `TOKEN=`), never by the exit code.
  - Revocation: `tinker --execute 'echo App\Models\User::find(0)->tokens()->where("id", <id>)->delete();'` prints `1`; the same token then gets `401`.
  - Transport: `curl --silent --show-error --config - --write-out '\n%{http_code}' '<url>'` over SSH, with the `Authorization` header, method and JSON body on stdin. A body with `"`, `'`, `&` and `()` round-trips exactly (`POST /projects`, then `GET`). A body holding a newline, `$` or `\` arrives intact, and is refused by the project `description` validator (`422`, "may only contain letters … and common punctuation"); the multiline round-trip is measured with environment variables in M3. The URL must reach the remote shell quoted: an unquoted `…/deploy?uuid=<u>&force=true` is cut at `&` by the remote shell (the call ran in the background with no stdin and got `401`).
  - 30 sequential calls, one SSH session each: 5.3 s (0.18 s per call). No `ControlMaster` is needed.
- **M2. Deploy token.** Measure:
  - abilities `['deploy']` vs `['deploy','read']` for `POST /deploy` and `GET /deployments/{uuid}`;
  - a PATCH with the deploy token is refused;
  - a redeploy of a docker image application re-pulls a moved tag.

  **[ANSWERED 2026-10-16, task 1.6]** VM `t1602`, the private-image application `prod-m4probe` of M4 (`ghcr.io/avvale/aurora-catalyst-test/probe:m4`), tokens created with tinker (`currentTeam` 0) and revoked by id after use. Fixtures `m2-*` in the scratchpad.

  | Call | `["deploy"]` | `["deploy","read"]` |
  | --- | --- | --- |
  | `POST /deploy?uuid=<u>&force=true` | `200`, deployment queued | `200`, deployment queued |
  | `GET /deployments/{uuid}` | `403 {"message":"Missing required permissions: read"}` | `200` (`status`, no `logs` field) |
  | `GET /deployments/applications/{uuid}` | `403` | `200` |
  | `GET /applications/{uuid}` | `403` | `200` |
  | `GET /applications/{uuid}/envs` | `403` | `200` (`[]` for this application) |
  | `PATCH /applications/{uuid}` | `403 {"message":"Missing required permissions: write"}` | `403`, same message |
  | `POST /applications/{uuid}/restart` | `200 "Restart request queued."` | `200` |
  | `POST /applications/{uuid}/stop` | `200 "Application stopping request queued."` | `200` |

  - `deploy` also grants restart and stop. The forced command never sends them (decision 11 allowlist), but the server-held token could.
  - **Moved tag:** a second `m4-probe` run pushed `probe:m4` to a new digest (revision `cc7127e…`, image `sha256:71a2f0b7…`, from `911788a…`, `sha256:14b4aa37…`). With a `["deploy","read"]` token, `POST /deploy?uuid=<u>` **without** `force` re-pulled it: `finished`, and the new container served the new revision. `force=true` then redeployed the same digest. The moving environment tag of decision 9 works without a tag-PATCH token.
  - The 1.7 observation stands: the deploy script needs `read` to poll, so `["deploy","read"]` (decision 5) is confirmed.
- **M3. Resources.** Measure:
  - the create/list/PATCH bodies and responses for projects, environments, PostgreSQL (with a given password), Redis, docker image applications (domains, `ports_exposes`, health check, `autogenerate_domain`);
  - the env bulk upsert and read with `root`, and the delete;
  - the `is_literal`/`is_multiline`/`is_buildtime` behavior with `$` and a PEM;
  - the persistent storage API for applications (does it exist, its fields, whether the content is encrypted);
  - the restart policy after a reboot.

  **[ANSWERED 2026-10-16, task 1.4]** Same VM, root session token, transport of M1. Fixtures `m3-*` in the scratchpad (passwords, URLs and variable values redacted).
  - **Server:** `GET /servers` → `[{"uuid":…}]`, the seeded `localhost` server.
  - **Project:** `POST /projects {name, description}` → `201 {"uuid"}`; it comes with an environment `production`. `GET /projects` lists `{id, uuid, name, description}`. `PATCH /projects/{uuid} {description}` → `201 {uuid, name, description}`.
  - **Environment:** `POST /projects/{uuid}/environments {name}` → `201 {"uuid"}`. `GET /projects/{uuid}/environments` → `[{id, uuid, name}]`. `GET /projects/{uuid}/{name}` returns the environment with its `applications`, `postgresqls`, `redis` arrays. `PATCH /projects/{uuid}/environments/{name} {description}` → `200`.
  - **PostgreSQL:** `POST /databases/postgresql {server_uuid, project_uuid, environment_name, name, postgres_user, postgres_password, postgres_db, instant_deploy: true}` → `201 {uuid, internal_db_url}`. The internal URL is `postgres://<user>:<pw>@<uuid>:5432/<db>`, and `GET /databases/{uuid}` returns `postgres_password` equal to the one sent, plus `postgres_user`, `postgres_db`, `image` (`postgres:16-alpine`), `is_public: false`, `status`. `PATCH /databases/{uuid} {description}` → `200 {"message":"Database updated."}`.
  - **Redis:** `POST /databases/redis {…, name, redis_password, instant_deploy: true}` → `201 {uuid, internal_db_url}`, image `redis:7.2`. **`GET /databases/{uuid}` has no `redis_password` field**: the password is only inside `internal_db_url` (`redis://default:<pw>@<uuid>:6379/0`). `PATCH` → `200`.
  - Both databases resolve by uuid from an application container on network `coolify` (`getent hosts <uuid>`).
  - **Docker image application:** `POST /applications/dockerimage {project_uuid, server_uuid, environment_name, name, docker_registry_image_name, docker_registry_image_tag, ports_exposes, domains, autogenerate_domain: false, is_force_https_enabled, health_check_enabled, health_check_path, health_check_port, instant_deploy: false}` → `201 {uuid, domains}`. **`GET /applications/{uuid}` returns the domain as `fqdn`**, not `domains`, plus `docker_registry_image_name`/`_tag`, `ports_exposes`, `health_check_*` (defaults: `interval 5`, `retries 10`, `start_period 5`, `timeout 5`, `scheme http`, `host localhost`), `build_pack: dockerimage`, `status`.
  - `PATCH /applications/{uuid}` with an unknown field → `422 {"errors":{"unknown_field":["This field is not allowed."]}}`; with the same domain → `200`; with a domain another application holds → `409 {"message":"Domain conflicts detected. Use force_domain_override=true to proceed.","conflicts":[…]}`.
  - A PATCH of `ports_exposes` (3000 → 80) left the Traefik labels of the next deployment at `loadbalancer.server.port = 3000` (`custom_labels` are not regenerated), so that application answered `502` through the proxy.
  - **Health check:** Coolify runs it inside the container through `/bin/sh` with `curl` or `wget`. With `traefik/whoami` (no shell) every deployment failed: `exec: "/bin/sh": stat /bin/sh: no such file or directory`, then "New container is unhealthy … rolling back". With `nginx:1.27-alpine` it passed.
  - **Variables:** `PATCH /applications/{uuid}/envs/bulk {"data":[{key, value, is_literal, is_multiline, is_buildtime: false, is_runtime: true}]}` → `201 [{key, uuid}]`. `GET /applications/{uuid}/envs` returns `uuid, key, value, real_value, is_literal, is_multiline, is_buildtime, is_runtime, is_preview, is_shown_once, is_shared, is_required, comment, order, version, …`.
    - **Each key comes back twice**: one row with `is_preview: false` and one with `is_preview: true`. `DELETE /applications/{uuid}/envs/{env_uuid}` → `200 {"message":"Environment variable deleted."}` and removes only that row; the preview copy stays.
    - The same bulk body again changes nothing: same uuids, same `updated_at`.
    - A `$` value with `is_literal: true` (`a$HOME b${PATH} c$$d \back "q"`) reaches the container unchanged (`docker exec … printenv`). With `is_literal: false` it is interpolated (`a/root b/usr/local/sbin:…`). `real_value` of a literal is the value wrapped in single quotes.
    - A 28-line PEM with `is_multiline: true` reaches the container intact, **but Coolify trims its trailing newline**: the value read back is the sent value without the final `\n`.
    - Values are encrypted in Coolify's database (`environment_variables.value` starts `eyJpdiI6`). **At deploy time Coolify writes every variable in clear to `/data/coolify/applications/<uuid>/.env`** (`0644 root`, the PEM included), beside `docker-compose.yaml`; `/data/coolify/applications` is `0700`, owner uid 9999. `docker inspect` of the container shows them as well.
  - **Persistent storage exists:** `GET /applications/{uuid}/storages` → `{"persistent_storages":[],"file_storages":[]}`. `POST /applications/{uuid}/storages {"type":"persistent","name":"uploads-public","mount_path":"/app/backend/public"}` → `201`, stored as name `<app uuid>-uploads-public` and mounted on the next deployment as Docker volume `<app uuid>-uploads-public` at that path. Same for `/app/backend/private`. `type` is required (`persistent` | `file`; another value → `422`).
  - **File storage:** `POST … {"type":"file","mount_path":"/app/probe.txt","content":"…"}` → `201`; the content is encrypted in the database (`local_file_volumes.content`), returned in clear by `GET …/storages`, and written in clear to `/data/coolify/applications/<uuid>/app/probe.txt` (`755 root`), bind-mounted into the container.
  - **Deploy:** `POST /deploy?uuid=<u>&force=true` → `200 {"deployments":[{message, resource_uuid, deployment_uuid}]}`; `POST /applications/{uuid}/start` → `200 {message, deployment_uuid}`. `GET /deployments/{uuid}` → `{…, status: finished}`; `GET /deployments/applications/{uuid}` lists them with `logs`.
  - **Restart policy:** applications and databases run with `unless-stopped`; Coolify's own containers with `always`. After `multipass restart`, SSH answered in 24 s, and all 9 containers (2 applications, PostgreSQL, Redis, proxy, sentinel, coolify, coolify-db, coolify-redis) were running and healthy at 34 s, with no action.
  - **TLS on Multipass:** with `https://` domains, Traefik serves `CN=TRAEFIK DEFAULT CERT` (Let's Encrypt cannot reach a private IP), and `http://` redirects `302` to `https://`.
  - **M3 addendum, domain change [ANSWERED 2026-10-16, task 1.11].** Same VM. A `PATCH /applications/{uuid} {"domains":"https://front-changed.t1602.test"}` returned `200`, and `GET` returned that value as `fqdn`. After `POST /deploy?uuid=<u>&force=true` (status `finished`), the container's Traefik labels carried the new host in both routers (`Host(`front-changed.t1602.test`) && PathPrefix(`/`)`), and the proxy answered the new host with `302` (to https) and the old host with `404`. A domain change therefore follows a redeploy with no special rule; the port limitation does not extend to domains, and task 6.6 PATCHes `domains` like any other field.
- **M4. Registry.** Measure:
  - `docker login ghcr.io --password-stdin` with a classic PAT `read:packages`, and the accepted `--username`;
  - a fine-grained token is refused;
  - Coolify's pull of a private image uses `/root/.docker/config.json`;
  - Coolify's registry route (`api.php:197`) as an alternative.

  **[ANSWERED 2026-10-16, task 1.6, except the fine-grained token]** VM `t1602`. Private test repository `avvale/aurora-catalyst-test`, branch `scratch/m4`: workflow `m4-probe` built `probe/Dockerfile` (`nginx:1.27-alpine` plus a `revision.txt` holding the commit sha) for `linux/amd64,linux/arm64` with buildx and pushed it with the workflow's `GITHUB_TOKEN` (`packages: write`) as `ghcr.io/avvale/aurora-catalyst-test/probe:m4` and `:<sha>`. The package is private: the VM's anonymous `docker pull` → `unauthorized`, and an anonymous token request to `ghcr.io/token` → `401`. The classic PAT (`read:packages` only) is read from its file inside the command that uses it and reaches the server on stdin only.
  - **`--username`:** `docker login ghcr.io --username <u> --password-stdin` with the classic PAT answers `Login Succeeded`, and a `docker pull` of the private image then succeeds, for `avvale` (the owner in `project.repo`), `carlospalacin` (the PAT's user) and `catalyst-arbitrary-x`. GHCR authenticates the token and ignores the username. The adapter's rule, the lowercased owner of `project.repo`, therefore works. A wrong token with `avvale` → `denied: denied`.
  - **Fine-grained token: not measured** (none available).
  - **Where Coolify's pull reads the credential.** Coolify's host record is `localhost`, `host.docker.internal`, user `root`, port 22. A deployment pulls inside the `coollabsio/coolify-helper:1.0.17` container (`docker exec <helper> bash -c 'docker compose … pull'`), not with the host's `docker` client:
    - with no `/root/.docker/config.json` on the host, the helper starts with only `-v /root/.docker/buildx:/root/.docker/buildx -v /var/run/docker.sock:…`, and the pull fails: `Error error from registry: unauthorized`, "Deployment failed";
    - after a root login, the helper starts with `-v /root/.docker/config.json:/root/.docker/config.json:ro`, and the same deployment pulls the private image (`Image ghcr.io/avvale/aurora-catalyst-test/probe:m4 Pulled`, status `finished`, container serving the expected revision).
    The credential must live in **root's** `/root/.docker/config.json` on the host, with no credential store: the login writes it `0600 root`, `auths: ['ghcr.io']`, `credsStore: None`. Docker warns that the token is stored unencrypted.
  - **The built adapter's registry step** (`CoolifyApplicationAdapter.ensureRegistryCredential`, driven by a scratch script against the built `dist`, user `ubuntu` with sudo):
    - with `CATALYST_GHCR_TOKEN` unset and no stored credential: `sudo -n grep -q "ghcr.io" /root/.docker/config.json` exits 2, and the step throws `192.168.252.20 has no ghcr.io credential. Set CATALYST_GHCR_TOKEN to a classic token with read:packages.`;
    - with the variable set from the file in the same command: one remote call, `["sudo","-n","docker","login","ghcr.io","--username","avvale","--password-stdin"]`, with the token only on stdin → `Login Succeeded`. A `ps -eo args` sampler ran during it on the laptop (400 samples, 21 showing the `docker login` ssh line) and on the VM (4387 samples, 363 showing `docker login`); both found 0 matches of the token;
    - unset again, with the credential stored: the `grep` exits 0 and the step passes.
  - **Coolify's registry route** (`api.php:197`) was not needed and is not measured: the host login is enough.
  - **arm64 images for the Multipass VM (group 10).** `t1602` is arm64, and `ubuntu-latest` builds amd64. Scratch workflow `m4-arch` built the task 1.5 project (`catalyst new` + `add identity`, draft Dockerfiles, unpacked from an archive) for `linux/arm64` only. Duration of the build-and-push step:

    | Image | `ubuntu-24.04-arm` (native) | `ubuntu-latest` + QEMU |
    | --- | --- | --- |
    | backend | 1 min 24 s | 5 min 27 s |
    | frontend | 56 s | 9 min 36 s |

    The arm runner was available to this private repository. Both native images (`backend:arm64-native`, `frontend:arm64-native`) pull on the VM with the root credential, `Architecture arm64`. The product workflow is unchanged; this is a test-setup choice only.
- **M5. Images.** On a fresh `catalyst new` + `catalyst add identity` project, measure:
  - `pnpm deploy --prod` under pnpm 12;
  - the `.graphql` files needed at runtime;
  - the frontend output directory;
  - the image sizes;
  - `pm2-runtime start dist/src/main.js` reaching the listening line;
  - `/api/health` 200;
  - the entrypoint writing the keys with `0600`.

  **[ANSWERED 2026-10-16, task 1.5]** Laptop (Docker 29.8.2, arm64). Project built with the built CLI outside the repository: `catalyst new app`, `catalyst add identity`, `pnpm db:generate --name init`, `catalyst keys --out <dir>`. Draft Dockerfiles and the logs live in the session scratchpad (`m5/`), not in the repository.
  - **Draft shape that worked:** backend build stage on `node:24-bookworm-slim@sha256:a5f4366e…`: `corepack enable`, `pnpm install --frozen-lockfile --filter aurora-back...`, `pnpm --filter aurora-back build`, `pnpm --filter aurora-back deploy --prod /out`, then the `src/**/*.graphql` files copied with their paths. Runtime stage on the same base: `pm2@7.0.4` global, `WORKDIR /app/backend`, `/out/package.json` + `/out/node_modules` + `dist` + the `.graphql` tree, user `node`, the inline entrypoint of decision 7, `CMD ["pm2-runtime","start","dist/src/main.js"]`. BuildKit read `backend/Dockerfile.dockerignore` (`**/node_modules`, `**/dist`, `**/.env`, `**/.env.*`, `**/.keys`, `**/*.key`, `.git`, …).
  - **`pnpm deploy --prod` under pnpm 12.5.1:** works as is, with neither `--legacy` nor `inject-workspace-packages` (the backend has no workspace dependency). 7.1 s; the install step 15.6 s; the whole backend build 39 s.
  - **`.graphql` at runtime:** the 28 files under `backend/src` are needed (`typePaths: ['./**/*.graphql']` from the working directory); `dist` holds none. The production `node_modules` holds 0 `.graphql` files (the dev tree holds one, `@nestjs/schematics`, absent after `deploy --prod`).
  - **Migrations:** `dist/src/database/migrations/drizzle/<ts>_init` is in `dist` (nest-cli `database/**` asset); with `DATABASE_MIGRATE_ON_BOOT=true` the boot created 26 tables in an empty PostgreSQL 16.
  - **Image sizes (`docker image ls`):** backend 571 MB (`node_modules` 399 MB, `dist` 24 MB); frontend 54.6 MB.
  - **Listening line:** PM2 prints `PM2 log: Launching in no daemon mode`, `App [main:0] starting in -fork mode-`, `App [main:0] online`; the backend's last line is `LOG [NestApplication] Nest application successfully started`. The scaffold prints **no line with the port**. PID 1 is `node /usr/local/bin/pm2-runtime start dist/src/main.js`.
  - **`/api/health`:** `200 {"status":"ok","version":"0.0.1",…}` 2 s after start, against a local `postgres:16-alpine`, with `MAILER_ENABLED=true` pointed at a local SMTP sink (identity does not boot without the mailer).
  - **Logger paths are required:** with `LOGGER_ERROR_LOG_PATH`/`LOGGER_CONSOLE_LOG_PATH` unset the backend dies at boot (`Error: Cannot log to file without filename or stream.`); with a relative `logs/…` under the root-owned `WORKDIR` it dies with `EACCES: permission denied, mkdir 'logs'`. It boots with them under a path the `node` user can write (`/tmp/*.log` in the measurement). Neither variable is in decision 6's list.
  - **Health check tooling:** `node:24-bookworm-slim` has neither `curl` nor `wget`, and Coolify's health check needs one of them inside the container (M3). The draft installs `curl` with apt in the runtime stage. `nginx:1.27-alpine` ships both.
  - **Key files:** the entrypoint wrote `.keys/oauth-private.key` and `.keys/oauth-public.key` as `-rw------- node node`, byte-equal to the source files. `/proc/<pid>/environ` of PID 1 (pm2-runtime) and of the `node dist/src/main.js` child hold 0 `OAUTH_P*_KEY` variables. A `docker exec` shell does hold both, because `docker exec` starts from the container's configured environment (also visible to `docker inspect`).
  - **Frontend:** `pnpm install --frozen-lockfile --filter aurora-front...` (15.6 s) then `pnpm --filter aurora-front build --configuration=prod` (10.1 s). `prebuild` ran `graphql-codegen` over `../backend/src/**/*.graphql` in the same context. The scaffold's configurations are `prod`, `qa`, `dev`, `local` (default `prod`); the output directory is `frontend/dist/frontend/browser`. The prod bundle holds `http://localhost:8080` from `environment.prod.ts`.
  - The scaffold's `frontend/package.json` pins `"packageManager": "pnpm@10.32.1"` (the root pins 12.5.1), so corepack downloaded pnpm 10.32.1 inside the build to run `prebuild`. `msgpackr-extract`'s optional native build fails during the install (no Python in the slim image) without failing the install.
  - Nginx runtime with the inline `default.conf` (SPA fallback): `GET /` → `200`, `GET /iam/account` → `200 text/html`.
- **M7. Deploy account and forced command.** On Multipass, except the last two points, which need Q2's server. Measure:
  - with the entry of decision 11, `ssh` with no command, `ssh … sh`, `ssh … 'backend; id'`, `ssh -L 9000:localhost:8000 …`, `ssh -R …`, `ssh -A …`, `scp` and `sftp` each get no shell, no forward and no copy, and Coolify logs no call;
  - `/usr/sbin/nologin` as the login shell prevents the forced command, and `/bin/sh` runs it;
  - a root-owned `authorized_keys` passes `StrictModes`;
  - `catalyst-deploy` reaches `localhost:8000` with the firewall of delivery 1 active;
  - `ps -eo args` sampled during a deploy never shows the token;
  - `ssh-add -` on `ubuntu-latest` accepts the `node:crypto` PKCS#8 ed25519 key (otherwise the `openssh-key-v1` serializer is used);
  - from a real GitHub-hosted runner: the deploy step succeeds with strict host-key checking, and the runner's IP is absent from `fail2ban-client status sshd` after 10 consecutive deploys.

  **[PARTIALLY ANSWERED 2026-10-16, task 1.7]** VM `t1602` (OpenSSH 9.6p1 Ubuntu-3ubuntu13.19, delivery-1 `ufw` active), set up by hand: `useradd --system --home-dir /var/lib/catalyst-deploy --create-home`, `passwd -l`, home `0700 catalyst-deploy`, `.ssh` `0755 root:root`, `authorized_keys` `0644 root:root` holding `restrict,command="/usr/local/lib/catalyst/catalyst-deploy prod" ssh-ed25519 … catalyst-deploy-prod`, a draft POSIX `sh` script (`0755 root:root`, decision 11 behaviour), `prod.token` and `prod.apps` (`0400 catalyst-deploy`). The deploy token was created with one server-side pipe, `tinker … | install -m 0400 -o catalyst-deploy -g catalyst-deploy /dev/stdin /var/lib/catalyst-deploy/prod.token`, with empty stdout. Script and setup scripts are in the scratchpad (`m7/`, `scripts/m7*.sh`).
  - **Private key format: PKCS#8 is refused.** A `node:crypto` `generateKeyPairSync('ed25519')` private key exported as PKCS#8 PEM fails with `Error loading key "(stdin)": invalid format` in `ssh-add -` on the laptop (OpenSSH 10.3p1, LibreSSL) and on the VM (OpenSSH 9.6p1, the Ubuntu 24.04 package), and `ssh-keygen -y` refuses it too. The same key material serialized by a pure function as an unencrypted `openssh-key-v1` block is accepted by `ssh-add -` on both (`Identity added: (stdin)`). The node fingerprint (`SHA256:` + base64 of the SHA-256 of the public blob, no padding) equals `ssh-keygen -lf`.
  - **`/usr/sbin/nologin`:** key auth is accepted (`Accepted publickey for catalyst-deploy` in the journal), then every request prints `This account is currently not available.` and exits 1; the forced command never runs.
  - **`/bin/sh`:** the forced command runs. No command, `sh`, `'backend; id'`, `id` and `database` all exit 2 with `catalyst-deploy: expected exactly 'backend' or 'frontend'`. `ssh -tt` → `PTY allocation request failed`. `scp` (SFTP protocol) and `sftp` → `Connection closed`; `scp -O` to and from the server → the script's rejection; no file landed on the server and none was copied out.
  - **Forwarding:** `-L 9000:localhost:8000` and `-D 9002` → `channel 2: open failed: administratively prohibited`, and curl through them gets nothing; `-R 9001:localhost:22` → `remote port forwarding failed`, no listener on the server. With `-A`, a temporary `command="/usr/bin/env"` entry under the same `restrict` showed no `SSH_AUTH_SOCK`.
  - **Coolify calls:** `application_deployment_queues` held the same row count before and after each rejection battery (3 / 3); only the real deploys added rows.
  - **`StrictModes yes`** (`sshd -T`) accepts the root-owned `.ssh` and `authorized_keys` under the account's `0700` home.
  - **`localhost:8000` from the account** with the firewall active: `ssh … catalyst-deploy@vm frontend` → `deployment … queued`, `status: in_progress`, `status: finished`, exit 0 in 10 s; `backend` → exit 0 in 15 s.
  - **Token never in argv:** during a `backend` deploy, a logging `curl` wrapper placed first on the PATH recorded all 5 invocations (`curl --silent --show-error --max-time 30 --config - --write-out \n%{http_code} http://localhost:8000/api/v1/deploy?uuid=<u>&force=true` and `…/deployments/<uuid>`): 0 matches of the token. A continuous `ps -eo args` sampler (4587 samples, 44 of them showing curl) also found 0 matches.
  - **[ANSWERED 2026-10-17, task 1.8] From real GitHub-hosted runners**, on the owner's server (`194.164.160.215`, Ubuntu 26.04.1 amd64), provisioned by this change's `provision`. The runs used the product workflow from `catalyst pipeline` (coolify set) in `avvale/aurora-catalyst-test`, through its `deploy-frontend` job: the first run, then reruns of that job.
    - **`ssh-add -` on `ubuntu-latest`** (`Image: ubuntu-24.04`, provisioner `20261012.601`) accepted the `openssh-key-v1` private half from the secret, read on stdin: `Identity added: (stdin) (catalyst-deploy-prod)`.
    - **Consecutive deploys:** the first run plus 10 consecutive job reruns all succeeded, each with `StrictHostKeyChecking=yes` against `PROD_DEPLOY_SSH_KNOWN_HOSTS`. Each printed `deployment … queued`, `status: in_progress`, `status: finished`. A rerun takes 1 min 40 s to 1 min 57 s (image build, push and deploy).
    - Coolify's queue holds 11 `finished` deployments, and sshd logged 11 `Accepted publickey for catalyst-deploy` from 11 distinct runner addresses (Azure ranges `20.x`, `74.x`, `128.x`, `135.x`).
    - **fail2ban:** none of the 11 runner addresses was ever banned (`fail2ban-client status sshd`, and the fail2ban journal for the window), and there are 0 failed authentications for `catalyst-deploy`. The jail meanwhile counted 17 failures and banned 3 unrelated internet hosts.
    - **Changed host key:** I replaced the variable with another host's key for the same address. The deploy step failed with `WARNING: REMOTE HOST IDENTIFICATION HAS CHANGED!` and `Host key for 194.164.160.215 has changed and you have requested strict checking.`, and the job failed. With the original value restored, the next rerun succeeded.
- **M8. Generated domain (case 3).** On Q2's public server, for a docker-image application created without `domains`, measure:
  - which create parameter or field makes Coolify 4.4.6 generate the domain;
  - the exact shape and scheme of the generated domain;
  - which response or GET field returns it;
  - whether it stays the same across redeploys and PATCHes of unrelated fields;
  - whether Let's Encrypt issues a certificate for it.
  Until recorded, case 3 asserts only that Coolify generates a domain and the CLI prints it.

  Partial observation from task 10.1 (2026-10-16, private VM `t1602`; M8 stays open for task 1.9): with no `domain` declared, the CLI printed `http://<app uuid>.81.33.67.187.sslip.io` for both applications. `81.33.67.187` is the public address of the network the VM reaches the internet through, not the VM's own `192.168.252.20`, so the URL routes only from the VM itself (curl with that `Host` header to `127.0.0.1`). The scheme is `http`. Two `provision` runs and one deployment left both domains unchanged.

  **[ANSWERED 2026-10-17, task 1.9]** The owner's public server, with applications created by the CLI from a declaration with no `domain`.
  - **Parameter:** the create body carries `autogenerate_domain: true` and no `domains` (`coolify-desired-state.ts`). `GET /applications/{uuid}` has no `autogenerate_domain` field.
  - **Shape and scheme:** `http://<application uuid>.<server public IPv4>.sslip.io`, for example `http://42lnyckv1xc6jjpr0iszfvfa.194.164.160.215.sslip.io`. The scheme is `http`.
  - **Field:** `fqdn` of `GET /applications/{uuid}`, which the CLI prints.
  - **Stability:** the value was identical after:
    - an unrelated `PATCH {"description":…}` of both applications (`200`);
    - the first deployment, then 12 more deployments of the frontend;
    - two more `provision` runs;
    - a server reboot.
  - **Let's Encrypt: no certificate.** The container's Traefik labels define only an `http` router (`entryPoints = http`) for that host, and no `https` router or certificate resolver. `http://…sslip.io/` answers `200`. `https://…sslip.io/` serves `CN=TRAEFIK DEFAULT CERT` (curl exit 60, certificate not trusted).
  - Case 3 therefore yields stable public URLs over plain HTTP only. Decision 3b's condition (a stable domain) holds, so task 6.6 stands. The guide states that case 3 is HTTP only and that HTTPS needs a declared domain, and its case-3 examples use `http://`.

- **Real-server verification (tasks 10.1–10.4) [MEASURED 2026-10-16].**
  - **Setup.**
    - VM `t1602`, the delivery-1 server already provisioned. The test repository is `avvale/aurora-catalyst-test`.
    - The CLI was built from this branch, packed (`oclif manifest`, `npm pack --ignore-scripts`) and installed from the tarball into a scratch prefix outside the repository. `catalyst add identity` ran from it without the earlier `typescript` import failure.
    - Project `g10`: `catalyst new g10app`, `catalyst add identity`, `pnpm db:generate --name init`, `catalyst pipeline` (github → coolify), age key, `backend/.sops.yaml` and `backend/.env.prod`, encrypted with `catalyst env encrypt`.
    - `aurora.yaml` declares `prod` with `back.database` (postgresql) and `back.redis: true`, and no domain (case 3). The SSH user is `ubuntu` with passwordless sudo.
    - A mail sink (`axllent/mailpit`) runs on the VM's `coolify` network, because `identity` needs a mailer.
    - The images were built natively for arm64 with the set's own Dockerfiles. A scratch workflow `g10-images` on `ubuntu-24.04-arm` pushed `ghcr.io/avvale/aurora-catalyst-test/{backend,frontend}:prod` (backend 1 min 28 s, frontend 52 s).
  - **10.1, first `provision --env prod`** (run with `CATALYST_GHCR_TOKEN` set): exit 0 in 23 s.
    - Server layer: 2 items (`packages: Refresh the package index`, `deploy: Write the deploy authorized_keys`).
    - Application layer: 51 items.
      - Created: project `g10`, environment `prod` (next to Coolify's automatic `production`), `prod-postgres`, `prod-redis`, `prod-backend` (`backend:prod`, port 3000, health check `/api/health`) and `prod-frontend` (`frontend:prod`, port 80, `/`). The backend also got the `/app/backend/public` and `/app/backend/private` volumes.
      - 36 variables, each with its preview copy: 26 from the file, the 2 OAuth keys, 5 `DATABASE_*` and 3 `REDIS_*`.
      - The trigger's apps file.
      - GitHub: the variables `PROD_DEPLOY_SSH_{HOST,PORT,KNOWN_HOSTS}` and `PROD_FRONT_ENV_CONFIGURATION`, then the secret `PROD_DEPLOY_SSH_KEY`, then `PROD_DEPLOY_SSH_KEY_FINGERPRINT` last. It equals the server entry's `ssh-keygen -lf` fingerprint.
    - The known-hosts lines are unbracketed for port 22.
    - The deploy account: `/bin/sh`, home `0700`, `.ssh` and `authorized_keys` root-owned, one `restrict,command=…` entry, the `prod.token` and `prod.apps` files `0400 catalyst-deploy`.
    - The deploy token is the existing `catalyst-deploy-prod` (`["deploy","read"]`, from task 1.7): its name and file both existed, so it was kept.
    - After the run, `personal_access_tokens` holds no `catalyst-provision-*` row, so the session token was revoked.
  - **10.2, second run (no token variable):** 0 server items, 0 application items.
    - GitHub calls: `auth status` and the list calls only, no `set`.
    - Every container start time is unchanged, and the token table and the key fingerprint are unchanged.
    - **Rotation:** I deleted the secret `PROD_DEPLOY_SSH_KEY` and ran `provision`.
      - Result: 1 server item (`deploy: Write the deploy authorized_keys`) and 2 application items (`set secret`, then `set variable …FINGERPRINT`).
      - The old private key now gets `Permission denied (publickey)`, and the new one reaches the forced command. The server and GitHub fingerprints match.
    - **A hand-added unrestricted key:** it logged in with a shell (`uid=999(catalyst-deploy)`).
      - `provision audit` reported `drift in deploy: Write the deploy authorized_keys` and exited non-zero.
      - `provision` removed the line (1 item), and the key then got `Permission denied`. A second audit reported `No drift`.
    - **One encrypted value changed** (`APP_CORS_ORIGIN`, the case-3 frontend URL; later `MAILER_FROM` after the deployment): exactly `1 application item(s) changed` (`variable … updated`), plus `Configuration changed: it applies at the next "catalyst deploy --env prod".`
      - The line also appeared before the first deployment, while both applications were still `exited`.
      - Container start times stayed unchanged.
  - **10.3, negative checks.**
    - **Stopped before any remote call:** cases a, b, d, e, f and g below all exit 2, with 0 `ssh`, `scp` and `gh` invocations each (logging shims on the PATH).
      - (a) `DATABASE_HOST` in the file → `backend/.env.prod.enc declares DATABASE_HOST, which the CLI sets itself for this environment. Remove it from the file.`
      - (b) no age key → `Age key not found. Set SOPS_AGE_KEY_FILE, or place the key at backend/.keys/age.txt.`
      - (d) `mysql` → `… is not supported by the coolify provider. Accepted value: postgresql.`
      - (e) `cloudflare` → `deployment.dns.provider "cloudflare" is not valid. Accepted values: ionos.`
      - (f) case 1 without `IONOS_API_KEY` → `Missing environment variables: IONOS_API_KEY` (followed by `Export it in your shell before running provision.`)
      - (g) `dns_zone` without a provider → the exact message of decision 1.
    - **(c) No `ghcr.io` credential and the variable unset** (root's `config.json` moved aside to recreate a fresh VM): the server layer ran (0 items), then `environment prod failed: 192.168.252.20 has no ghcr.io credential. Set CATALYST_GHCR_TOKEN to a classic token with read:packages.`, exit 2. The applications table count was unchanged (7 → 7).
    - **(h) An environment `stage` without `back.redis`:** `stage-postgres` and the two applications were created, with no Redis and no `REDIS_*` among its 33 variables. The `prod` deploy entry was kept beside the new `stage` one.
    - **AC3:** I sampled `ps -eo args` every 50 ms on the laptop during every run (7 runs, about 960 000 lines) and on the VM during the first run (381 samples). Together with every console output, `aurora-deploy.log` and the shims' argv logs, they were checked against these secrets:
      - the mailer password;
      - an OAuth private key line;
      - both deploy private keys;
      - the GHCR token;
      - the PostgreSQL and Redis passwords.

      0 occurrences.
  - **10.4, deployment through the forced command:**
    - `ssh -i <prod deploy key> catalyst-deploy@vm backend` → `queued`, `in_progress`, `finished`, exit 0 in 20 s. `frontend` → exit 0 in 16 s.
    - **AC2:** the backend log shows `PM2 log: Launching in no daemon mode`, `App [main:0] starting in -fork mode-`, `App [main:0] online`, then `LOG [NestApplication] Nest application successfully started`.
    - Health and status:
      - `/api/health` → `200 {"status":"ok",…}` inside the container and through Traefik (`Host:` of the generated domain); the frontend → `200`;
      - Coolify shows both applications as `running:healthy`, with restart policy `unless-stopped`.
    - Redis: the application's `REDIS_PASSWORD` authenticates (`PONG` from `redis-cli` with `REDISCLI_AUTH`). `REDIS_HOST` and `DATABASE_HOST` are the resource uuids.
    - Key files: `.keys/oauth-*.key` are `-rw------- node`, and the PM2 and Node processes hold 0 `OAUTH_P*_KEY` variables. The logs land in `/app/backend/logs/`.
    - **Guide and packaging defects found** (evidence for AC5; I fixed them only in the scratch project):
      1. **The packed CLI scaffolds no `.gitignore` and no `.npmrc`.** `npm pack` drops the `.gitignore` files under `templates/{monorepo,backend/application,frontend/application}` and the root `.npmrc`, so the installed CLI's `catalyst new` leaves none at the root, in `backend/` or in `frontend/`. The guide's `git add -A` would then commit `backend/.env`, `backend/.env.prod`, `backend/.keys/age.txt` and `backend/oauth-*.key`. A CLI run from the repository's `dist` does write them (task 1.5). I copied the three `.gitignore` files from the templates. The missing `.npmrc` (`shamefully-hoist`) did not break the image builds.
      2. **"Commands, in order" omits `pnpm db:generate --name init`.** The `add identity` banner requires it, and the backend's first migration comes from it.
      3. **A stale provisional note.** The registry-token prerequisite still says the accepted `--username` "is not yet recorded (task 1.6)"; M4 recorded that any username works.
      4. **The pipeline step wording.** "choose github → coolify": `github` is the only CI platform, so `catalyst pipeline` asks only for the hosting platform.
    - **AC1, reboot:** after `multipass restart t1602`, SSH answered in 25 s. Backend, frontend, PostgreSQL and Redis were all healthy at 38 s, with no action. The backend log showed `App [main:0] online` and `Nest application successfully started` again, `/api/health` answered 200, and `provision audit` exited 0 with `No drift`.
- **Public-server run, task 10.5 [PARTIAL 2026-10-17: the backend half is blocked by a scaffold defect].**
  - **Setup.**
    - The owner's fresh server `194.164.160.215` (Ubuntu 26.04 amd64, root, port 22) and the repository `avvale/aurora-catalyst-test`, whose `main` held a README.
    - The CLI was packed from this branch and installed from the tarball. The guide's `npm install -g @aurorajs.dev/catalyst-cli` would install the stale published 2.0.0, so the guide needs the next release.
    - I followed the guide from an empty directory: `catalyst new app`, `catalyst add identity`, `pnpm db:generate --name init`, the age key and `backend/.sops.yaml`, a `backend/.env.prod` holding only the guide's table, the guide's `aurora.yaml` (`back.redis: true`, no domain), `catalyst pipeline` (coolify), `env encrypt`, commit and push, `provision`, the case-3 URLs, `env encrypt`, commit, `provision`, then `catalyst deploy --env prod`.
  - **Scaffold dotfiles:** the scaffold had `.gitignore`, `backend/.gitignore`, `frontend/.gitignore` and `.npmrc`. The first project commit holds all 4.
  - **AC3:**
    - `git log --all --name-only` holds no `.env`, `.env.<env>`, `age.txt`, `*.key` or `.keys/` path.
    - The commit history, the console outputs, the laptop `ps` samples (about 1.46 M lines over 4 runs), the server `ps` sample, the shims' argv logs and the full workflow log were checked against these secrets: the mailer password, an OAuth private key line, the GHCR token, the Coolify admin password, and the PostgreSQL and Redis passwords. 0 occurrences.
  - **First `provision`:** exit 0 in 114 s, 23 server items and 39 application items. GitHub:
    - the variables `PROD_DEPLOY_SSH_HOST` and `PROD_DEPLOY_SSH_KNOWN_HOSTS` were rewritten for the new server;
    - `PROD_DEPLOY_SSH_PORT` (22) and `PROD_FRONT_ENV_CONFIGURATION` (`prod`) already held the declared values from the VM run, so they were left alone;
    - the secret `PROD_DEPLOY_SSH_KEY` existed but no server entry did, so the key rotated: secret, then fingerprint;
    - a new deploy token was issued.
  - **Second `provision`**, after the case-3 URLs: exactly `variable APP_CORS_ORIGIN updated`. No "applies at the next deploy" line, since nothing had deployed yet.
  - **`catalyst deploy --env prod`:** pushed `main → environments/prod`, and the product workflow started.
    - `deploy-frontend` succeeded: amd64 image build, GHCR push, `ssh-add -`, the forced command, `finished`. The frontend answers `200` at its public URL `http://42lnyckv1xc6jjpr0iszfvfa.194.164.160.215.sslip.io/`.
    - **`deploy-backend` failed at "Unit testing", so no backend image was built or deployed**: `Test Files 3 failed | 211 passed`, `Tests 7 failed | 2496 passed`. The three failing specs come from the scaffold:
      - `src/@aurora/modules/health/app-version.provider.spec.ts` (5 tests): it writes a fixture to `/private/tmp/fake-package.json`, a macOS-only path (`ENOENT` on the Linux runner);
      - `src/@aurora/modules/pdf/pdfmake/pdfmake-renderer.service.spec.ts` (1 test): it references the asset `pdf/bipdrive-logo.jpg`, which the scaffold does not ship. That file name also names a product (AC4);
      - `src/@aurora/modules/authentication/authentication.module.spec.ts` (1 test, `aurora-hub` mode): `OAUTH_APPLICATION_CODE is required`, a value the developer's untracked `backend/.env` provides locally.
  - **Not yet measured, because the backend never deployed:** AC2 (PM2 and Nest lines, `/api/health` through the public URL), the `identity` login, a deployment whose health check fails, and AC1 with the backend. AC1 was measured for everything else: a reboot brought back the frontend, PostgreSQL, Redis, Coolify and the mail sink by themselves (all healthy at 33 s), and the audit was clean.
  - **Guide defects found (AC5):**
    1. **The install line installs the stale 2.0.0.** It needs the next release.
    2. **"Commands, in order" assumes a git repository with a remote.** `catalyst new` creates neither, so `git init -b main` and `git remote add origin <repo>` are missing before `git add -A`.
    3. **The guide asks for "a working mailer" and gives no test option.** I ran `axllent/mailpit` by hand on the `coolify` network, with `MAILER_HOST=<its name>`.
    4. **"copy the URLs into `environment.api`" is imprecise.** `environment.api` is an object with `graphql` and `rest`, which need the backend URL plus `/graphql` and `/api`.
    5. **"Commands, in order" is linear.** Case 3 needs `provision` → URLs → `env encrypt` → commit → `provision` → `deploy`; that order lives only in "Domains and DNS".
    6. **Case 3 is plain HTTP** (M8), while the guide's examples and its `APP_CORS_ORIGIN` row use `https://`.
  - **Re-run [MEASURED 2026-10-17, after 8fcc465fc and 3fc00daac]. The deployment works end to end; AC5 still lists two guide gaps, so 10.5 stays open.**
    - **Setup.**
      - A new `npm pack` of this branch, installed from the tarball.
      - A new project, built following only the updated guide: `catalyst new`, `add identity`, `git init -b main`, `db:generate`, the age key and `.sops.yaml`, a `backend/.env.prod` with exactly the guide's table and its "A mailer for testing" block, `catalyst pipeline` (coolify), `env encrypt`, commit, `git remote add origin git@github.com:…`, `git push -u origin main`, `provision`, then "Case 3: the URLs come second" (both URLs written, `env encrypt`, commit and push, `provision`), then `catalyst deploy --env prod`.
      - The server layer had already been provisioned by the first run, so the first-run server evidence (23 items, 114 s) comes from it. This run's `provision` reported 0 server items, and its application layer reused the existing resources by name (same uuids, so the same URLs) and updated 8 variables.
      - The mailer is `docker run -d --name mailpit --restart unless-stopped --network coolify axllent/mailpit`, with the guide's five `MAILER_*` values (port 1025, `MAILER_SECURE=false`, `MAILER_IGNORE_TLS=true`, no user, no password, no `MAILER_FROM`). It works: the backend boots and initializes its mailer modules.
    - **Two steps came from the test repository's history, not from the guide:**
      - its `main` already had commits, so the new tree went on top as one normal commit (`fetch`, mixed `reset origin/main`, `add -A`; no force push);
      - the old `environments/prod` branch made `catalyst deploy` fail as non-fast-forward (`Updates were rejected because the remote contains work that you do not have locally`). I deleted that branch once, and the deploy then pushed.
    - **The whole workflow ran green** from GitHub-hosted runners:
      - `deploy-backend` "Unit testing": `Test Files 214 passed (214)`, `Tests 2503 passed (2503)`;
      - both halves loaded the key with `ssh-add -` and reached `status: finished`;
      - the 5 runner addresses of this run were never banned by fail2ban.
    - **AC2:**
      - the backend log shows `PM2 log: Launching in no daemon mode`, `App [main:0] starting in -fork mode-`, `App [main:0] online`, then `LOG [NestApplication] Nest application successfully started`;
      - `GET http://<backend uuid>.194.164.160.215.sslip.io/api/health` from the laptop → `200 {"status":"ok",…}`; Coolify shows both applications `running:healthy`;
      - the frontend answers `200` at `/` and at the SPA route `/sign-in`, and a CORS preflight from the frontend origin gets `Access-Control-Allow-Origin` with that origin;
      - the app's `REDIS_PASSWORD` gets `PONG`; the OAuth key files are `0600 node`, and the PM2 and Node processes hold 0 key-content variables;
      - port 8000 is closed from outside, and the dashboard is reachable only through the tunnel.
    - **A failing health check fails the run.** I removed `LOGGER_ERROR_LOG_PATH` from the encrypted file, ran `provision`, then committed a backend change and ran `catalyst deploy`.
      - The deploy step printed `status: failed` and `Process completed with exit code 1`, and the run's conclusion was `failure`.
      - Coolify kept the previous container: it stayed healthy, and the public `/api/health` kept answering `200`.
      - After I restored the value, the next run was green.
    - **Identity login: it succeeded only with two variables the guide does not name.**
      - With only the guide's variables, `iam_user` held 0 rows. The bootstrap seeders do not run under `NODE_ENV=production` unless `BOOTSTRAP_SEED=true` (`bootstrap-gate.ts`).
      - With `BOOTSTRAP_SEED=true`, `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` added, the seeders created the OAuth application, the Administrator role (133 permissions), the account and the user.
      - `POST /api/o-auth/sign-in` then answered `500`; the backend logged `token issuance disabled while OAUTH_STRATEGY=none`.
      - With `OAUTH_STRATEGY=local-provider` added, `POST /api/o-auth/sign-in` through the public backend URL, with the frontend's `Origin` and the same body the frontend's adapter sends, answered `204` and set the `hub_session` cookie. A wrong password got `403`.
    - **Product defect found (AC3):** `IamBootstrapSeeder` writes the admin password in clear to the container's stdout: `IamBootstrapSeeder done — admin login ready: <email> / <password>`. Docker and Coolify keep that log. The container that logged it was replaced by the next deployment, and the seeders skip non-empty tables, so the current container's log no longer holds it.
    - **AC1:** after `systemctl reboot`, SSH answered at 21 s, and all 11 containers were healthy at 33 s: Coolify's five, PostgreSQL, Redis, the backend, the frontend and two mail sinks. The backend log showed `App [main:0] online` and `Nest application successfully started` again. The public `/api/health` answered `200`, the frontend `200`. The audit exited 0 with `No drift`, and a `provision` reported 0 and 0 items.
    - **AC3:**
      - The new project's history (`git log --all`) holds no `.env`, `.env.<env>`, `age.txt`, `*.key` or `.keys/` path. The remote `main` tree holds `.gitignore`, `backend/.gitignore`, `frontend/.gitignore` and `.npmrc`.
      - Checked against an OAuth private key line, the GHCR token, the Coolify admin password, the PostgreSQL, Redis and bootstrap-admin passwords, with 0 occurrences: the history content, every console output (7 runs), about 1.46 M laptop `ps` lines, the server `ps` sample, the shims' argv logs, the logs of every `environments/prod` workflow run (12 848 lines) and the current backend container log.
    - **Guide gaps found (AC5), closed in 56ce078a6:** the run measured both settings working (sign-in 204 with `local-provider` and the bootstrap admin); the guide now documents them. The password log line found in the same run is fixed in 0df02532c.
      1. The guide names no way to create the first user. Under `NODE_ENV=production` it needs `BOOTSTRAP_SEED=true`, `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD`, at least for the first deployment.
      2. The guide's variable table lacks `OAUTH_STRATEGY`. Its default `none` refuses every sign-in (`500`), and `identity` needs `local-provider`.
  - **Final run [MEASURED 2026-10-17 on `95a02cade`, after the 26.04 stop recorded below was fixed in f77a19913]. Items 1–8 pass.**
    - **Setup.**
      - The CLI: a new `npm pack` of `95a02cade`, installed from the tarball.
      - The project: the same `catalyst-final` project as the stopped attempt (case 2: `api-final.194.164.160.215.sslip.io` and `app-final.194.164.160.215.sslip.io`, no DNS provider). `catalyst pipeline --force` took the HEAD set (with `concurrency`), committed on top of `main`.
      - The project's Coolify resources from the stopped attempt were reused by name. The earlier project `aurora-catalyst-test` was left running beside them.
    - **Resume `provision`:** exit 0.
      - Server layer: 3 items (`packages: Refresh the package index`, `deploy: Write the deploy authorized_keys`, `deploy: Install the deploy script`).
      - Application layer: 4 items (`trigger: wrote the application uuids of prod`, `trigger: issued the deploy token of prod`, `github: set secret PROD_DEPLOY_SSH_KEY`, `github: set variable PROD_DEPLOY_SSH_KEY_FINGERPRINT`).
      - The server now holds `catalyst-final.prod.apps`, `catalyst-final.prod.token`, the Coolify token `catalyst-deploy-catalyst-final.prod` and the entry `restrict,command="/usr/local/lib/catalyst/catalyst-deploy catalyst-final.prod" … catalyst-deploy-catalyst-final.prod`. No temp file is left.
      - The old env-only entry (`… catalyst-deploy prod`) is gone from `authorized_keys`. **The old `prod.apps`, `prod.token` and the Coolify token `catalyst-deploy-prod` remain**, and `provision audit` does not report them. Decision 11 promises only that the old entry is dropped.
    - **1. Following the guide:** no step outside the guide, apart from the test-repository artefacts: the commit on top of `main`'s history, and `pipeline --force` to refresh a set copied by an older CLI.
      - `catalyst deploy` pushed `environments/prod` fast-forward, and the whole workflow was green (backend and frontend).
      - The boot log holds `IamBootstrapSeeder done — admin login ready: carlos.rodriguez@avvale.com`: 1 line with the email, **0 lines with the password**.
      - `POST https://api-final…/api/o-auth/sign-in` with the bootstrap admin, the frontend's `Origin` and the body the frontend's adapter sends → `204` and a `hub_session` cookie. The cookie came without the `Secure` attribute over HTTPS; the guide names no `OAUTH_SESSION_COOKIE_SECURE`.
    - **2. Case 2 with HTTPS: Let's Encrypt issued valid certificates.**
      - `curl` without `-k`: `https://api-final…/api/health` → `200 {"status":"ok",…}` and `https://app-final…/` → `200`, verify result 0.
      - Issuers: `C=US, O=Let's Encrypt, CN=YR2` (api, valid 2026-10-17 to 2027-01-15) and `CN=YR1` (app).
      - `http://` → `302` to `https://`.
      - CORS preflight from `https://app-final…`: `access-control-allow-origin` with that origin and `access-control-allow-credentials: true`.
    - **3. JWKS:** `GET https://api-final…/.well-known/jwks.json` → `200`, one key (`RSA`, `RS256`, `use: sig`, `kid eb4ea07eaab36323`), whose `n` and `e` equal those of `backend/oauth-public.key`. On the laptop, `oauth-private.key` is `0600`.
    - **4. Uploads survive a deployment.** The scaffold offers no simple anonymous upload endpoint, so I wrote a file into the mount with `docker exec` (`/app/backend/public/probe-upload.txt`, volume `<backend uuid>-uploads-public`). It was still there after two backend redeployments through the workflow (new containers `…T075824` and `…T080703`). The file is not served at `/probe-upload.txt` (`404`); `STORAGE_ACCOUNT_PUBLIC_PATH` is not in the guide, and serving uploads is not this item.
    - **5. Path filter:**
      - a `backend/`-only commit: `deploy-backend=success`, `deploy-frontend=skipped` (the frontend container unchanged);
      - a `pnpm-lock.yaml`-only commit (a trailing newline): both jobs ran and succeeded (new frontend and backend containers).
    - **8. Notice:** changing `front.domain` to `app2-final…` gave `updated application prod-frontend: domains` and `Configuration changed on prod-frontend: it applies at that application's next deployment, a push to environments/prod that changes its folder (backend/ or frontend/), or a redeploy from the Coolify dashboard.` Reverting printed the same pair.
    - **6. Idempotence:** two more `provision` runs: `0 item(s) changed` and `0 application item(s) changed` both times. `provision audit` exited 0 with `No drift`.
    - **7. Two projects on one server.** I ran `provision` for `aurora-catalyst-test` (its re-run directory, HEAD CLI) after `catalyst-final` was deployed.
      - It reported 1 server item (`deploy: Write the deploy authorized_keys`) and 4 application items (apps file, a new token, the secret, then the fingerprint).
      - **Coexistence:** the server holds both entries (`catalyst-deploy-aurora-catalyst-test.prod`, `catalyst-deploy-catalyst-final.prod`), both `.apps` files (each with its own project's uuids), both `.token` files and both Coolify tokens. `catalyst-final`'s files kept their timestamps.
      - **Each key deploys only its own applications.** Both projects push to the same repository and environment, so their `PROD_*` GitHub settings collide (handled below). I used the forced command with each project's private half, captured by a laptop `gh` shim when `provision` wrote the secret:
        - `catalyst-final`'s key with `frontend` → deployment `vjmtdip2m82gf84l3umzyvff` of `catalyst-final/prod-frontend`, `finished`;
        - `aurora-catalyst-test`'s key → deployment `vtyspwt1ok72zplsz1qg4qqw` of `aurora-catalyst-test/prod-frontend`, `finished`.
      - **The GitHub collision:** the second project's `provision` rotated `PROD_DEPLOY_SSH_KEY` and its fingerprint to its own key. A workflow run of `catalyst-final` would now fail at its deploy step, and its next `provision` would rotate them back. This comes from sharing one repository and environment between two projects in the test (the owner gave one throwaway repository and no other). It is not a server-side collision.
      - **After:** `provision audit` from both projects exited 0 with `No drift`, and a second `provision` of `aurora-catalyst-test` reported 0 items.
      - The old env-only entry was already gone after `catalyst-final`'s first `provision`, so the audit never had one to report. The old files and token remain (see above).
    - **AC3:** 0 occurrences of 6 secrets (an OAuth private key line, the GHCR token, the Coolify admin password, the PostgreSQL, Redis and bootstrap-admin passwords) in:
      - 8 console outputs and about 1.57 M laptop `ps` lines;
      - the server `ps` sample;
      - the shims' argv logs;
      - every `environments/prod` workflow log (22 139 lines);
      - the current backend container log;
      - the git history.

      The remote tree has the 4 dotfiles.
  - **Final run, first attempt [STOPPED 2026-10-17 at the first `provision`, by a product defect on Ubuntu 26.04; fixed in f77a19913].**
    - **Setup.**
      - A new `npm pack` of `d18145c75`, and a new project built following only the final guide: `catalyst new`, `add identity`, `git init -b main`, `db:generate`, the age key and `.sops.yaml`, the guide's variable table (`OAUTH_STRATEGY=local-provider`, `BOOTSTRAP_*`, the test mailer), `catalyst pipeline`, `env encrypt`, commit, `remote add`, push.
      - Case 2: `back.domain: api-final.194.164.160.215.sslip.io` and `front.domain: app-final.194.164.160.215.sslip.io`, no DNS provider, with the `https://` URLs written before the first deploy.
      - A new `project.name` (`catalyst-final`), so that the first-user flow starts on an empty database. The previous project's database already holds an account, so the seeder would create nothing there.
    - **What ran:**
      - The server layer: 1 item, `packages: Refresh the package index`.
      - The application layer created project `catalyst-final`, environment `prod`, `prod-postgres`, `prod-redis` and both applications, with `fqdn` `https://api-final…` and `https://app-final…` (case 2, accepted with no 409).
      - It then failed with `environment prod failed: Writing the deploy apps file failed on 194.164.160.215 (exit 1): install: No such file or directory`, and the command exited 2.
      - The session token was revoked anyway: only `catalyst-deploy-prod` remains in `personal_access_tokens`. No GitHub secret or variable was written.
    - **Cause, reproduced by hand on the server.** Ubuntu 26.04's `install` is uutils coreutils 0.10.0 (`/usr/bin/install` → `/usr/lib/cargo/bin/coreutils/install`).
      - `printf … | install -m 0400 /dev/stdin <new file>` → rc 0.
      - The same over an **existing** file → rc 1, `install: No such file or directory`. `/dev/fd/0` fails the same way.
      - A regular-file source over an existing file → rc 0. Removing the file first and then piping → rc 0.
      - GNU's `gnuinstall` (package `gnu-coreutils`, installed) over an existing file with `/dev/stdin` → rc 0.

      The first run on this server wrote `prod.apps` and `prod.token` while both were absent, so it passed. The re-run kept the same application uuids, so it never rewrote the file. This run has new uuids and is the first to rewrite it. The 26.04 Multipass run of M9 stubbed the application layer, so it never ran this command.
    - **Impact:** every rewrite of `<env>.apps` on 26.04 fails, and so does a deploy-token write while its file still exists. Both go through the server-side `install … /dev/stdin <file>` command of `coolify-token.ts`.
    - **Also seen:** the error path of `CliLoggerAdapter` still prints Spanish UI copy, `Revisa <path> para más detalles.`
    - **Not measured** (they all come after the failed step): items 1–6 of the final run (sign-in with the bootstrap admin and the boot log without the password, Let's Encrypt on the case-2 domains, JWKS, uploads surviving a deploy, the path filter, the final idempotent `provision` and audit).
- **M9. Ubuntu 26.04 LTS (`resolute`) [ANSWERED 2026-10-16 for Multipass arm64; amd64 pending on the owner's server, task 1.8].** Delivery 1 measured every link of the server layer on 22.04 and 24.04 only. The run happens first on a Multipass 26.04 VM (arm64), then on the owner's amd64 server during task 1.8. Measure:
  - the `get.docker.com` installer on 26.04, and the Docker version it installs;
  - Coolify 4.4.6 `install.sh` on 26.04, including its own OS check;
  - the pinned `ansible-core` virtualenv on the 26.04 system Python, and the collection's `requires_ansible`;
  - the `ufw` and `ufw-docker` rules: the declared set only, and the conntrack block for 80/443;
  - `fail2ban` with the `sshd` jail on the declared port;
  - `unattended-upgrades` and the security-only upgrade filter (`apt-get -s dist-upgrade` with the `resolute-security` origin), including delivery 1's shadowed-security-version comparison;
  - the SSH hardening: the `sshd_config.d` drop-in, `sshd -t`, and whether 26.04's socket-activated `ssh.socket` changes the reload handler or the declared port;
  - reboot recovery: SSH, Coolify, the firewall rules and a clean `provision audit` afterwards.

  **Decision rule:** 26.04 is added to `SUPPORTED_RELEASES` and `supported_ubuntu_releases` only when every link passes. If Docker's installer or Coolify 4.4.6 refuses 26.04, stop and ask the owner. Any other failing link is fixed in the bundle and measured again.

  **[MEASURED 2026-10-16, task 1.12, Multipass part] Every link passes on Ubuntu 26.04.1 LTS, with no bundle fix.**
  - **Setup.** `multipass launch 26.04` (image 20260927; 2 CPU, 4 GB, 20 GB), arm64, kernel 7.0.0-34 at first boot and 7.0.0-38 after the first reboot, Python 3.14.4, OpenSSH 10.2p1. The CLI ran from a scratch copy, never committed, with `'26.04'` added to `SUPPORTED_RELEASES` and `supported_ubuntu_releases`, and a no-op application layer under `M9_SERVER_ONLY=1`. Every server-layer task and the deploy role ran as shipped. Two VMs ran one after the other: VM 1 the port 22 sequence, VM 2 the port 2222 sequence, the return to 22 and the drift checks. VM 1 was replaced after a lockout caused by the procedure (see SSH).
  - **Docker installer: PASS.** `docker-ce 5:29.9.1-1~ubuntu.26.04~resolute` and `containerd.io 2.4.2-2~ubuntu.26.04~resolute` from `download.docker.com/linux/ubuntu resolute stable`: Docker publishes a `resolute` suite, so no fallback codename is needed. `daemon.json` held `default-address-pools` `172.30.0.0/16` (size 24).
  - **Coolify `install.sh` 4.4.6: PASS.** Its OS check reads only `ID` from `/etc/os-release` against a family list (no version check). Log: `ubuntu 26.04`, `Docker version 29.9.1 meets minimum requirement (24+)`. All five containers were healthy (`coolify:4.4.6`, `postgres:15-alpine`, `redis:7-alpine`, `traefik:v3.7`, `sentinel:1.0.2`). `is_registration_enabled=f`, `is_auto_update_enabled=f`, `is_api_enabled=t`, root user `id 0` present, `servers.port` 22.
  - **Pinned `ansible-core`: PASS, outside upstream's declared Python range.** `bootstrap.sh` built the virtualenv on Python 3.14.4 (`python3-venv 3.14.3-0ubuntu2`): `ansible [core 2.17.14]`, `community.general 12.6.6` (`requires_ansible: '>=2.17.0'`). `ansible-core 2.17.14` declares `Requires-Python >=3.10` and classifiers for 3.10-3.12 only. The first run, re-runs, audits and a check-mode run by hand (`ok=39 changed=0 failed=0`, 0 lines matching `warning|deprecat|error`) all worked. First run: 143 s (VM 1) and 215 s (VM 2), Docker and Coolify included.
  - **`ufw` and `ufw-docker`: PASS.** `ufw show added` held exactly `allow 22/tcp` (`2222/tcp` while declared); default deny incoming, allow outgoing, deny routed. `after.rules` held the `UFW AND DOCKER` and `CATALYST PUBLISHED PORTS` blocks; `DOCKER-USER` started with the two conntrack `RETURN` rules for 443 and 80. 26.04 uses `iptables v1.8.11 (nf_tables)`, and `conntrack --ctorigdstport` works through it. Laptop probes: the SSH port, 80 (HTTP 404) and 443 (HTTPS 503) open; 8000, 6001, 6002, 8080, 8081, 5432, 6379 closed, on both ports. During each first provision, 0 successful connections to 8000, 6001, 6002 (141 and 131 samples every 0.5 s). A container published as `8081:80` answered 200 on `127.0.0.1:8081` and was closed from the laptop. Drift: a hand-added `ufw allow 9999/tcp` made the audit exit 2, and `provision` removed it.
  - **`fail2ban`: PASS.** 1.1.0, `catalyst-sshd.local` with `port = 22` (`2222` while declared); `banaction = nftables`; the jail reads the journal (`_SYSTEMD_UNIT=ssh.service + _COMM=sshd`). OpenSSH 10 logs authentication from `sshd-session`, and 3 `Invalid user` attempts were still counted (`Total failed: 3`). A manual `banip` produced `table inet f2b-table` with `tcp dport 22 ... reject`, and `unbanip` removed it. No real ban was triggered, to avoid locking out the laptop.
  - **`unattended-upgrades` and the security filter: PASS.** `2.12ubuntu9` preinstalled; the role wrote `20auto-upgrades` and `52catalyst-unattended-upgrades`; the timers and service are enabled. The `Inst` line format is unchanged (`Ubuntu:26.04/resolute-updates, Ubuntu:26.04/resolute-security [arm64]`), and the role's awk filter matches codename `resolute`. Shadowed security versions on the fresh VM after `apt-get update`: full simulation 45 packages; the role's filter 41; a simulation over a sources file with only `resolute-security` 42; `unattended-upgrade --dry-run -v` 34. The 7 packages the filter lists and the dry-run does not are the new `linux-*-7.0.0-38` kernel packages (installed, not upgraded), as in delivery 1. The one package only the security-only simulation lists is `systemd-timesyncd` (not installed; 26.04 ships `chrony`; the restricted view plans `Remv chrony` plus `Inst systemd-timesyncd`, an artifact). **Shadowed security versions: 0.** After the first `provision`, filter and dry-run both selected 0; `apt list --upgradable` held 7 packages, all from `resolute-updates`, 3 deferred by phasing. Drift: with `curl` and `libcurl4t64` downgraded to `8.18.0-1ubuntu2`, the audit exited 2 and `provision` upgraded both to `8.18.0-1ubuntu2.8` (1 item).
  - **SSH hardening and `ssh.socket`: PASS.** The `00-catalyst.conf` drop-in and `sshd -t` passed; `sshd -T` read `passwordauthentication no`, `kbdinteractiveauthentication no`, `permitrootlogin prohibit-password`; a password-only login got `Permission denied (publickey)`. 26.04 uses socket activation as 24.04 does (`ssh.socket` enabled, `ssh.service` disabled, `Accept=no`). The handler's `service: reloaded` works under it: the `openssh-server` security upgrade (`1:10.2p1-2ubuntu3.6` to `3.8`) stopped `ssh.service` and reopened the socket, the "Reload ssh" handler started the service with the new configuration, and the CLI's fresh key login succeeded. The bundle never changes sshd's port; on 26.04 the owner writes `Port` lines in `sshd_config.d` and runs `systemctl daemon-reload && systemctl restart ssh.socket` (`sshd-socket-generator` rewrites `ListenStream`). On VM 2: declaring 2222 with sshd on 22 and 2222 gave 25 items, including the Coolify host-port alignment; sshd on 2222 only gave 0 items and a clean audit, also after a reboot (2222 open, 22 closed, the tunnel served `/login` 200); returning to 22 removed the 2222 rule as undeclared and moved Coolify's row back, then 0 items and a clean audit. Drift: `PasswordAuthentication yes` set by hand made the audit exit 2 (drop-in and reload), and `provision` restored `no`. **Procedure note, not a bundle defect:** the CLI connects on the declared port, so on an already provisioned server the new port must be opened by hand first (`ufw allow <new>/tcp`); `provision` then removes the old rule. Moving sshd to 2222 only while `ufw` allowed only 22 locked VM 1 out, and declaring 22 while `ufw` allowed only 2222 failed the preflight before any change. This is the same on every release.
  - **Second `provision` and `provision audit`: PASS.** Second `provision`: `0 item(s) changed` on both VMs (11 s on port 22). Every audit on a declared-state server exited 0 ("No drift") in 13-16 s.
  - **Reboot recovery: PASS.** VM 1 (`multipass restart`): all five containers `Up (healthy)` 59 s after boot; `ssh.socket`, `ufw`, `fail2ban`, `docker` active; `ufw show added`, the `DOCKER-USER` rules and `sshd -T` unchanged; audit exit 0; the dashboard `/login` 200 through the tunnel. VM 2 (`systemctl reboot` over 2222): the same.
  - **Outcome.** Docker's installer and Coolify 4.4.6 accept 26.04 and no link needed a bundle change. 26.04 is added to the supported releases (tasks 5.7 and 5.8). The amd64 run on the owner's server stays in task 1.8.

  **[MEASURED 2026-10-17, task 1.8, amd64 part] Every link passes on the owner's server too.**
  - **The server:** `194.164.160.215`, Ubuntu 26.04.1 LTS x86_64, kernel 7.0.0-38, 12 CPU, 24 GB, OpenSSH 10.2p1. It was fresh: `ufw` inactive, no Docker, no fail2ban.
  - **The CLI:** packed from this branch, the shipped release list, no scratch build. `root` was the user.
  - **Before any provision**, delivery 1's shadowed-security comparison:
    - full simulation 2 packages (`resolute-updates` only), the role's filter 0, the `unattended-upgrade` dry-run 0;
    - the security-only simulation 1, `systemd-timesyncd`, which is not installed (`chrony` is), the same artifact as on Multipass.
    - **Shadowed security versions: 0.**
  - **First `provision`:** exit 0 in 114 s. 23 server items, Docker and Coolify included:
    - `docker-ce 5:29.9.1-1~ubuntu.26.04~resolute`;
    - the Coolify containers `coolify:4.4.6`, `postgres:15-alpine`, `redis:7-alpine`, `traefik:v3.7`, `sentinel:1.0.2`, all healthy;
    - `is_registration_enabled=f`, `is_auto_update_enabled=f`, `is_api_enabled=t`, root user `carlos.rodriguez@avvale.com`, `servers.port` 22;
    - the virtualenv: `ansible [core 2.17.14]` on Python 3.14.4.
    A laptop probe of 8000, 6001 and 6002 during it saw 0 successful connections.
  - **Firewall:**
    - `ufw show added` held exactly `ufw allow 22/tcp`; default deny incoming, allow outgoing, deny routed;
    - `DOCKER-USER` started with the two conntrack `RETURN` rules for 443 and 80, under `iptables v1.8.11 (nf_tables)`;
    - laptop probes: 22, 80 (`404`) and 443 (`503`) open; 8000, 6001, 6002, 8080, 5432 and 6379 closed. The provider firewall let 22, 80 and 443 through;
    - the tunnel served `/login` `200`, and a password login got `Permission denied (publickey)`.
  - **SSH and unattended upgrades:** `sshd -T` read `permitrootlogin prohibit-password`, `passwordauthentication no` and `kbdinteractiveauthentication no`; `ssh.socket` was enabled. `20auto-upgrades` and `52catalyst-unattended-upgrades` were present with the timers enabled. After the provision, the filter and the dry-run selected 0.
  - **fail2ban:** 1.1.0, `port = 22`, `banaction = nftables`, journal matches `_SYSTEMD_UNIT=ssh.service + _COMM=sshd`. Within the hour it had counted 17 real internet failures and banned 3 hosts.
  - **Second `provision`:** 0 server items. A third, after the reboot: 0 and 0.
  - **Audit:** after the reboot, exit 0, `No drift`.
  - **Reboot recovery:** after `systemctl reboot`, SSH answered at 22 s, and all 9 containers were healthy at 33 s: Coolify's five, PostgreSQL, Redis, the frontend and the mail sink. `ufw`, `fail2ban`, `docker` and `ssh.socket` were active, the `DOCKER-USER` rules were present, and the frontend's public URL answered `200`.
