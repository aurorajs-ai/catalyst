# Ansible bundle: Coolify server layer

`coolify-server/` is the playbook `catalyst provision` and `catalyst provision audit` run on a
server when `deployment.provider` is `coolify`. The CLI uploads it to a temporary directory on the
target, runs it there as root (local connection) and removes the directory afterwards. It ships in
the npm package (`package.json#files`).

## What belongs here, and what does not

Belongs here: everything that is an internal detail of one CLI release and must be tested as a
whole.

- `site.yml` and the roles (`preflight`, `packages`, `ssh`, `fail2ban`, `firewall`, `coolify`, `deploy`, `backup`, `runner`).
- The pins: `requirements.txt` (`ansible-core`), `requirements.yml` (collections) and
  `vars/pins.yml` (`ufw-docker` tag and checksum, rclone and `actions/runner` versions and checksums, supported releases, resource minimums).
- `run-playbook.sh` (secrets wrapper) and `bootstrap.sh` (creates the Ansible virtualenv).

Does not belong here: anything a project chooses. Those declarations live in the project's
`aurora.yaml` (`deployment`, `server.ssh`) and reach the playbook as extra vars. Do not add a second
playbook, a molecule harness or provider code for another platform to this directory.

## Prerequisites

- Target: Ubuntu 24.04 or 26.04 LTS, at least 2 CPU, 2 GB RAM and 10 GB free disk on `/`. The preflight
  stops the run before any change when a check fails.
- The target needs outbound internet (apt, PyPI, `get.docker.com`, GitHub, the
  Coolify registry).
- The laptop needs the OpenSSH client (`ssh`, `scp`) on `PATH`.
- `server.ssh.private_key` must be an OpenSSH private key. A PuTTY `.ppk` file is rejected before
  any connection, and the error prints the conversion:
  `puttygen <key>.ppk -O private-openssh -o <key>.pem`.
- A key with a passphrase is never prompted for: load it into `ssh-agent` first (the error prints
  `ssh-add <key>`).
- Reaching the server (a VPN, a bastion, a security group) is the developer's job. The CLI connects
  straight to `server.host`.
- The SSH user is `root` or a user with sudo. A sudo that needs a password reads it from
  `CATALYST_SUDO_PASSWORD`.

## Secrets

Three environment variables, never `aurora.yaml`:

| Variable | Needed when |
| --- | --- |
| `CATALYST_SUDO_PASSWORD` | The SSH user is not root and its sudo asks for a password |
| `CATALYST_COOLIFY_ADMIN_PASSWORD` | The Coolify admin account does not exist on the server yet |
| `CATALYST_RUNNER_TOKEN` | A selected environment declares `runner: true` (set by the CLI itself, not by you: it asks `gh` for a one-hour registration token right before the server's run; the audit never has one) |

They travel only on the standard input of the remote process: the first line feeds `sudo -S`, the
next one is a JSON object that `run-playbook.sh` turns into environment variables of the playbook
run. They never appear in an argument list, a log, console output or a file. Every task that reads
one has `no_log: true`, and a test rejects a task whose `environment:` references a secret (Ansible
renders `environment:` into the module's command line, which any process list shows). The admin
password reaches Coolify only as a line of `/data/coolify/source/.env`, written by the `coolify` role
before Coolify's installer runs, so the installer never receives it in its environment or arguments.
A `$` in the admin values is written as `$$`, the escape Docker Compose needs to deliver it intact.

The Coolify admin account is created by Coolify's own seeder, which rejects the account silently
(its installer still exits 0) when:

- the email domain of `deployment.coolify.admin.email` has no DNS records (MX, A or AAAA; a null MX
  counts as none). The CLI checks this on the laptop first whenever
  `CATALYST_COOLIFY_ADMIN_PASSWORD` is set;
- the password is shorter than 8 characters, lacks an uppercase letter, a lowercase letter, a digit
  or a symbol, or appears in a breach database.

After every run the `coolify` role asserts that the root user exists and public registration is
closed, and fails otherwise. Running again with corrected values creates the account.

## Commands

```bash
catalyst provision -c aurora.yaml          # applies the server layer
catalyst provision audit -c aurora.yaml    # compares, changes nothing, exits non-zero on drift
```

`provision` leaves the server with: the pending security updates applied and unattended security
updates enabled; the automatic
reboot window of `deployment.host.automatic_reboot` (`"HH:MM"` server time, or `false`); SSH password
login off and `PermitRootLogin prohibit-password`; `fail2ban` with the `sshd` jail; `ufw` with
Docker-published ports covered by `ufw-docker`; Docker; and Coolify at exactly
`deployment.coolify.version` with auto-update off and Coolify's record of its own host using
`server.ssh.port` (Coolify's container reaches the host over SSH on that port).

- Only the security origin (`Ubuntu:<release>/<codename>-security`) is upgraded, the same one
  unattended-upgrades uses, so an untouched server stays clean for the audit. Other updates wait for
  `catalyst provision --full-upgrade`, which runs `apt upgrade: dist` once. It can upgrade Docker,
  and a Docker upgrade restarts Coolify and every application on the server (about a minute of
  downtime). The audit never upgrades and never requests the full upgrade: it reports drift only
  for a pending security update, read with `apt-get -s` from the package index the daily update
  keeps fresh.
- Docker comes from `get.docker.com`, the same script Coolify's installer uses, so it is the latest
  release at the time of the install. It is installed, together with the `ufw-docker` rules, before
  Coolify's installer starts any container.
- The firewall holds exactly one user rule, `allow <ssh.port>/tcp` (`ufw show added`), plus a block
  in `/etc/ufw/after.rules` that lets TCP 80 and 443 through by the port the client asked for
  (conntrack's original destination port), so a container published as `8081:80` stays closed. A rule added by hand is reported by the audit, naming it, and removed by
  `provision`. Container ports are reachable without a rule only from
  `deployment.host.docker_address_pool`.
- Re-running `provision` on a server in the declared state reports 0 changed items. A second run
  while one is in progress fails with "another provisioning run is in progress".
- The audit never installs anything: it needs the Ansible virtualenv a previous `provision` created
  for the pins of this CLI release. After a CLI upgrade that changes a pin, or on a server that was
  never provisioned, it fails and asks you to run `catalyst provision` first. It also probes the
  server from the laptop: the declared SSH port must be open, 8000, 6001 and 6002 closed.
- With backups declared, `provision` also leaves the server with the `backup` role's state (rclone,
  the script, one timer per environment that declares `backups`; see "Backup contract"). The audit
  judges the same timers, the service template and the SFTP host-key file, and
  `catalyst provision audit` prints the last successful copy of each environment.
- With `runner: true` declared, `provision` also leaves the server with the `runner` role's state (a
  self-hosted runner per such environment; see "Runner contract"), and removes the runner of every
  selected environment that does not declare it. The audit judges the same state without needing a token.
- The automatic reboot restarts the containers (`restart: always`), about a minute of downtime at
  the declared hour. `false` leaves reboots to the owner.

## API and deploy account

The `coolify` role keeps Coolify's API enabled (`is_api_enabled`, held through `psql` like the
auto-update flag; the audit reports it when off). `catalyst provision` uses that API from the server
itself (`localhost:8000`, port 8000 stays closed) to create the application layer.

The `deploy` role, tagged `deploy` and run after `coolify`, holds what CI uses to start a
deployment:

- the `catalyst-deploy` account: a system user with a locked password, shell `/bin/sh` (sshd runs a
  forced command through the login shell, so `nologin` would never run it), home
  `/var/lib/catalyst-deploy` (`0700`), no sudo entry and not in the `docker` group;
- `/var/lib/catalyst-deploy/.ssh/authorized_keys`, owned by root, with exactly one line per
  project and environment: `restrict,command="/usr/local/lib/catalyst/catalyst-deploy <project>.<env>" <public key>
  catalyst-deploy-<project>.<env>`. `restrict` removes forwarding, agent, X11, PTY and `rc`; any other line is
  drift in the audit and is removed by `provision`. The public keys arrive as the `deploy_keys`
  variable (identity `<project>.<env>` and public line, never private material); the audit receives the keys read
  from the server, so it judges the options and extra lines, not the key material;
- `/usr/local/lib/catalyst/catalyst-deploy` (`0755 root`), the forced command. It accepts exactly
  `backend` or `frontend` (anything else exits 2 before reading any file), starts the Coolify
  deployment of that application with `POST /deploy?uuid=<uuid>&force=true`, polls it until
  `finished` (exit 0), and exits 1 on `failed`, `cancelled-by-user`, a timeout of 15 minutes or an
  HTTP error. It prints statuses only, never a response body.

The Coolify token it uses (`deploy` and `read` abilities) and the application uuids live in
`/var/lib/catalyst-deploy/<project>.<env>.token` and `<project>.<env>.apps` (`0400`, owned by the account). They are
written by the application layer, not by this playbook, so the audit does not judge them. The
script reads the token with the shell's `read` builtin and passes it to curl on stdin, so it never
appears in an argument list.

Rotation: delete the GitHub secret `<ENV>_DEPLOY_SSH_KEY` and run `catalyst provision`. The new
public entry replaces the old one at once, which stops the old key from logging in.

The script has a harness, `roles/deploy/tests/catalyst-deploy.test.sh`, that runs it against a fake
`curl` and `sleep` (`sh roles/deploy/tests/catalyst-deploy.test.sh`; `pnpm cli:test` runs it).

Known limit: GitHub-hosted runners connect over SSH, so the SSH port must be reachable from the
internet; restricting it to a VPN at the provider breaks deployments.

## Backup contract

The `backup` role, tagged `backup` and run after `deploy`, installs everything a server needs to take
scheduled copies. The CLI's guide ("Backups" in `../README.md`) covers the declarations; this section
is the contract between the CLI and the server, which a replacement of the script must keep. Nothing
in the role, the script, the unit names, the paths or the layout names a bounded context or a product
module: only the framework's names and the values declared in `aurora.yaml`.

**What the role does**, on every Coolify server whether or not a project declares backups (the server
layer is shared, and removing it when one project declares none would break another's backups):

- installs rclone from the pinned upstream `.deb` for the host's architecture, with its checksum (not
  from an apt repository, so unattended upgrades never touch it). In check mode nothing is downloaded:
  the audit compares the installed package version with the pin and reports a difference as drift;
- installs the script `/usr/local/lib/catalyst/catalyst-backup` (`0755 root`) and the service
  template `catalyst-backup@.service` (`Type=oneshot`, `ExecStart=… run %i`, `SyslogIdentifier=catalyst-backup`);
- creates `/etc/catalyst/backup` and `/var/lib/catalyst-backup` (`0700 root`);
- validates every `backup_schedules` expression with `systemd-analyze calendar` (in check mode too),
  before it writes any timer;
- writes one timer `catalyst-backup-<project>.<env>.timer` per entry of `backup_schedules`
  (`OnCalendar=<schedule>`, `Unit=catalyst-backup@<project>.<env>.service`), and removes the timers of the
  identities in `backup_unscheduled`. In check mode a timer file that the run would write is the
  drift; the timer is enabled and started only when its unit already exists;
- writes `/etc/catalyst/backup/<project>.known_hosts` (`0600 root`) from `backup_known_hosts`, the
  `host_key` the project declared for an SFTP destination (public data).

It only touches the identities of its run: a timer of another project on the server is never read or
removed. The variables hold no secret (`backup_schedules`: identity and schedule; `backup_unscheduled`:
identities; `backup_known_hosts`: project and line).

**Server paths**

| Path | Owner, mode | Written by |
| --- | --- | --- |
| `/etc/catalyst/backup/<project>.rclone.conf` | `root 0600` | `configure-destination`, secrets on stdin from the CLI |
| `/etc/catalyst/backup/<project>.known_hosts` (`sftp` only) | `root 0600` | the role |
| `/etc/catalyst/backup/<project>.<env>.conf` | `root 0600` | `configure-environment`, from the CLI |
| `/var/lib/catalyst-backup/<project>.<env>/work/` | `root 0700` | `run`, removed in every case |
| `/var/lib/catalyst-backup/<project>.<env>/restore/` | `root 0700` | `restore`, removed in every case |
| `/var/lib/catalyst-backup/<project>.<env>/last-success` | `root 0600` | `run`, on success: `<YYYYMMDDTHHMMSSZ> <id>` |
| `/run/lock/catalyst-backup-<project>.<env>.lock` | `root` | `run`, `restore` |

The settings file holds the keys `CONTENTS` (`db+files` or `files`), `BACKEND_UUID`, `POSTGRES_UUID`,
`POSTGRES_DB` and `POSTGRES_USER` (only with `db+files`), `RETENTION_DAYS` and `VOLUMES`
(space-separated `<docker volume>:<name>` pairs). The script reads each key with a pattern that allows
only its characters and never sources the file.

**The encryption mode is not a setting.** The script reads it from the project's rclone configuration:
the type of the remote `catalyst-<project>` is `crypt` (encrypted) or `alias` (not), and its `remote`
value is the base remote with the destination's path. A configuration without one of them is exit 3.

**Layout at the destination**: `<path>/<project>/<env>/<YYYYMMDDTHHMMSSZ>-<id>/`, holding `database.dmp`
(only with `db+files`), one `<name>.tar.gz` per uploads volume (`uploads-public`, `uploads-private`: the
volume's role, not its uuid-prefixed Docker name, so a copy restores after the backend was recreated)
and `manifest`, uploaded last. The date is the UTC start of the run, and retention reads the age from
it. The manifest's first line is `contents <db+files|files>`, then `<bytes> <file>` per file. **A copy
is complete only with its manifest**: `list`, `restore` and retention rely on it. With encryption, rclone's
crypt keeps the names and appends `.bin` to the files.

**The id** is 10 characters of `23456789abcdefghjkmnpqrstuvwxyz` (31 symbols), read from `/dev/urandom`
by rejection sampling: a byte is kept only when it is below 248, then taken modulo 31.

**The entry point**: `catalyst-backup <subcommand> <identity> [<copy id>]`, run as root.

| Subcommand | Does |
| --- | --- |
| `run` | the whole job; prints one line per step and `COPY=<id>` |
| `list` | prints `<id><TAB><T><TAB><total bytes><TAB><contents>` per complete copy, newest first |
| `last` | prints the `last-success` line, or `never`; never contacts the destination |
| `restore` | the restore, with the per-run Coolify token as the first line of stdin |
| `configure-destination <project>` | writes the rclone configuration read from stdin; `pass` and `password` values go through `rclone obscure -` |
| `configure-environment` | writes the settings read from stdin |

`configure-*` print `WRITTEN` or `UNCHANGED` (the first line of the file holds the SHA-256 of the input).
Every payload arrives on stdin: argv holds constants and validated names only.

| Exit code | Meaning |
| --- | --- |
| `0` | success |
| `1` | a step failed; its name is the last stderr line, after rclone's own message and any cleanup |
| `2` | usage: unknown subcommand, an invalid identity or copy id |
| `3` | not configured: no settings or no destination configuration |
| `4` | unknown copy: no complete copy with that id |
| `75` | another run of the identity holds the lock (`flock -n -E 75`) |

A run takes the copy in a temporary directory (the dump, one archive per volume read-only with a pinned
GNU tar image), uploads it, verifies it, writes the manifest, removes the directory, records
`last-success`, and applies retention. GNU tar exit 1 (a file changed during the read) is a warning;
2 or more fails the run. A run that fails after it started uploading deletes exactly its new folder
(`rclone delete` and `rmdirs`, never `purge`); a run that fails earlier never touches the destination.
Retention removes only folders its own listing returned, named like a copy, older than
`retention_days`. It lists and deletes through the base remote, not the used one: the folder names are
the same in both modes, and a crypt remote does not see the plain files of copies written before
encryption was switched on, which would then never expire. `list` and `restore` read the manifest
through the used remote, so copies of the other mode read as empty and are skipped. `rclone cat` of a
missing file exits 0 with empty output on object stores and 3 on SFTP and FTPS: both mean no manifest,
any other exit (a wrong encryption password, the network) fails the command with rclone's message.
`run` and `restore` end on SIGHUP, SIGINT, SIGPIPE and SIGTERM through their cleanup (the backend a
restore stopped is started again). The harness asserts that a successful run prints no `ERROR` line.

The script has a harness, `roles/backup/tests/catalyst-backup.test.sh`, that runs it against fake
`rclone`, `docker`, `curl`, `flock`, `date`, `od` and `sleep` (`sh roles/backup/tests/catalyst-backup.test.sh`;
`pnpm cli:test` runs it). The script must stay valid POSIX `sh` (`sh -n`, `shellcheck`).

## Runner contract

An environment that declares `runner: true` gets a GitHub Actions self-hosted runner for its deploy
identity `<project>.<env>`, installed by the `runner` role. It exists so a server reachable only
through a VPN can be deployed: the runner long-polls GitHub over outbound HTTPS (`github.com`,
`api.github.com`, `*.actions.githubusercontent.com`, `results-receiver.actions.githubusercontent.com`,
`*.blob.core.windows.net`, `objects.githubusercontent.com`, `objects-origin.githubusercontent.com`,
`github-releases.githubusercontent.com`, `github-registry-files.githubusercontent.com`,
`release-assets.githubusercontent.com`, `ghcr.io`, `pkg-containers.githubusercontent.com`) and opens
no inbound port. The list follows [GitHub's "Accessible domains by function"](https://docs.github.com/en/actions/reference/runners/self-hosted-runners); GitHub may change it. The workflow runs only the deploy jobs' SSH step on it.

What the role installs, per identity (`runner_identities`):

| Path or unit | Owner and mode | Holds |
| --- | --- | --- |
| `/opt/catalyst-runner/` | `root 0755` | one directory per identity |
| `/opt/catalyst-runner/<identity>/` | runner account `0700` | the unpacked release, `_work`, `.runner` (the registration marker, no secret), `runsvc.sh` |
| `/opt/catalyst-runner/<identity>/.credentials`, `.credentials_rsaparams` | runner account, written by the runner at registration | the runner's own credential: the allowed clear-text copy (readable only by that account) |
| `/etc/systemd/system/catalyst-runner@.service` | `root 0644` | the shared unit template: `NoNewPrivileges`, `ProtectSystem=full`, `PrivateTmp`, `Restart=always` |
| `/etc/systemd/system/catalyst-runner@<identity>.service.d/account.conf` | `root 0644` | `User=` of the identity's account |
| `/var/cache/catalyst-actions-runner-<version>-<arch>.tar.gz` | `root 0644` | the pinned release tarball, verified against its pinned sha256 |

The account is `catalyst-runner-<first 10 hex characters of sha256(identity)>`: Linux account names stop at
32 characters and an identity can be longer, and one account per identity keeps a compromised workflow
of one project away from the runner of another. It has a locked password, `nologin`, no sudo rights and
no supplementary group (never `docker`, which is root-equivalent): it cannot read the deploy token file,
Coolify's files or any application's runtime variables. The unit is enabled, so the runner starts at boot.

- **Registration.** Only when `<identity>/.runner` is absent. The token is requested on the laptop through
  `gh` right before the server's playbook and travels as `CATALYST_RUNNER_TOKEN` on the standard input
  (see "Secrets"). The task reads it in the shell, from the environment of the run, and hands it on a
  pipe to `config.sh`, which runs as the runner account in an empty environment (`env -i`) and reads it
  as `ACTIONS_RUNNER_INPUT_TOKEN`: it is in no argument list, no Ansible output and no file of ours, and
  no other secret of the run reaches a process of that account.
- **Root never operates through the runner's files.** Any job on the runner controls
  `<identity>/` and can plant symlinks there, so the tarball is unpacked and `runsvc.sh` placed by the
  runner account itself; root only creates the directory, reads metadata and removes the whole tree. Name and label are `<project>-<env>`; `--replace` takes over a stale
  registration of the same name. A second run with `.runner` present changes nothing. An expired or
  invalid token fails the run with a message that names the environment; the next `provision` requests a
  new token.
- **Removal.** For each identity of the run that does not declare `runner: true` (`runner_absent`) the role
  stops and disables the service and removes its drop-in, directory and account. The GitHub registration
  and the `<ENV>_DEPLOY_RUNNER` variable are removed by the application layer. Identities outside the run
  are never touched.
- **Audit.** In check mode nothing is downloaded, unpacked or registered and no token is needed: a missing
  install, a missing `.runner`, a service that is not enabled and active, and an undeclared runner still
  present are reported as drift.
- **Self-update stays on.** `--disableupdate` is not passed: GitHub stops assigning jobs to a runner
  that is not updated within 63 days of a new release, so a held version would stop every runner
  environment's deployments. The pin is the install version, and the audit does not compare the runner's
  version.

## Dashboard access

8000, 6001 and 6002 are never opened. `provision` prints the tunnel, for example:

```bash
ssh -N -i ~/.ssh/project.pem -p 22 -L 8000:localhost:8000 -L 6001:localhost:6001 -L 6002:localhost:6002 root@203.0.113.10
```

With the tunnel open, the dashboard is at `http://localhost:8000` and signs in with the declared
admin account.

## Pinned versions and how to bump them

| Pin | File |
| --- | --- |
| `ansible-core` | `coolify-server/requirements.txt` |
| Ansible collections, by commit of their GitHub repository | `coolify-server/requirements.yml` |
| `ufw-docker` tag and sha256 | `coolify-server/vars/pins.yml` |
| rclone version, `.deb` sha256 for `amd64` and `arm64` | `coolify-server/vars/pins.yml` (`rclone_version`, `rclone_sha256`) |
| GNU tar helper image, by index digest | `helper_image` in `coolify-server/roles/backup/files/catalyst-backup` |
| `actions/runner` version, tarball sha256 for `x64` and `arm64` | `coolify-server/vars/pins.yml` (`actions_runner_version`, `actions_runner_sha256`) |

The target keeps one virtualenv per requirements hash under `/opt/catalyst/ansible/`, so changing
either requirements file makes the next `provision` build a new one.

To bump:

1. Check that the new `ansible-core` supports the Python of the oldest supported release (Python 3.12
   on Ubuntu 24.04) and that the collection's `requires_ansible` accepts it.
2. Edit the file. For `ufw-docker`, take the checksum of the file at the new tag:
   `curl -fsSL https://raw.githubusercontent.com/chaifeng/ufw-docker/<tag>/ufw-docker | shasum -a 256`.
   For a collection, take the commit of its tag (the line that ends in `^{}`), and update the version in
   the comment:
   `git ls-remote --tags https://github.com/ansible-collections/community.general.git '<version>*'`.
3. Syntax-check with the new versions in a throwaway virtualenv:
   `ANSIBLE_COLLECTIONS_PATH=<collections dir> ansible-playbook --syntax-check -i localhost, site.yml`.
4. Verify on a VM (below).

To bump rclone: set `rclone_version`, and take both `.deb` checksums from the release's `SHA256SUMS`
(recompute them over the downloaded files). Then repeat on a VM with an emulator of each destination
type: the hash each backend reports, `rclone obscure -`, `rclone check --one-way` and `--download`,
`cryptcheck`, and the quiet `delete` plus `rmdirs`, because the script relies on their exit codes and
on printing no `ERROR` line.

To bump the runner: set `actions_runner_version` and take both Linux checksums from the release notes of
`actions/runner` (`## SHA-256 Checksums`, `linux-x64` and `linux-arm64`), then recompute them over the
downloaded tarballs with `shasum -a 256`. The pin is only the install version: existing runners update
themselves, so a bump affects new installs.

To bump the helper image: pull the new tag, take its index digest (`docker buildx imagetools inspect
<name>:<tag>`), check that it ships GNU tar and publishes `amd64` and `arm64`, and set the
`<name>:<tag>@<digest>` reference in the script (a test checks its shape). The digest form keeps
Coolify's docker cleanup from removing the image between runs.

## Recovery

If a run leaves the server unreachable over SSH, use the provider's console (serial or web console)
to log in and fix `/etc/ssh/sshd_config.d/00-catalyst.conf`, then `systemctl reload ssh`. The
playbook validates the SSH configuration (`sshd -t`) before it reloads and allows the SSH port before it
enables the firewall, so this is the last resort.

## Verifying on a VM

Use a disposable Ubuntu VM reachable only with the test key, for example with Multipass:

```bash
multipass launch 24.04 --name t160 --cpus 2 --memory 2G --disk 20G --cloud-init cloud-init.yaml
catalyst provision -c aurora.yaml
catalyst provision audit -c aurora.yaml
multipass delete --purge t160
```

The cloud-init file creates a user with your public key and passwordless sudo. Then check:

- `provision` exits 0 and prints the tunnel; through the tunnel `curl -s -o /dev/null -w '%{http_code}' http://localhost:8000/login` prints `200`.
- On the server, `sudo ufw show added` lists exactly one rule, `allow <ssh port>/tcp`, and
  `sudo docker exec coolify-db psql -U coolify -d coolify -tAc "select is_registration_enabled from instance_settings"` prints `f`.
- A second `provision` reports `0 item(s) changed` and the audit exits 0.
- From the laptop, `nc -z <ip> 8000` fails while `nc -z <ip> <ssh port>` succeeds.
- After a reboot (`multipass restart t160`) the containers are back and the audit is still clean.
