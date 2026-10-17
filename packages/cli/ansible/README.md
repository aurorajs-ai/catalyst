# Ansible bundle: Coolify server layer

`coolify-server/` is the playbook `catalyst provision` and `catalyst provision audit` run on a
server when `deployment.provider` is `coolify`. The CLI uploads it to a temporary directory on the
target, runs it there as root (local connection) and removes the directory afterwards. It ships in
the npm package (`package.json#files`).

## What belongs here, and what does not

Belongs here: everything that is an internal detail of one CLI release and must be tested as a
whole.

- `site.yml` and the roles (`preflight`, `packages`, `ssh`, `fail2ban`, `firewall`, `coolify`, `deploy`).
- The pins: `requirements.txt` (`ansible-core`), `requirements.yml` (collections) and
  `vars/pins.yml` (`ufw-docker` tag and checksum, supported releases, resource minimums).
- `run-playbook.sh` (secrets wrapper) and `bootstrap.sh` (creates the Ansible virtualenv).

Does not belong here: anything a project chooses. Those declarations live in the project's
`aurora.yaml` (`deployment`, `server.ssh`) and reach the playbook as extra vars. Do not add a second
playbook, a molecule harness or provider code for another platform to this directory.

## Prerequisites

- Target: Ubuntu 22.04, 24.04 or 26.04 LTS, at least 2 CPU, 2 GB RAM and 10 GB free disk on `/`. The preflight
  stops the run before any change when a check fails.
- The target needs outbound internet (apt, PyPI, Ansible Galaxy, `get.docker.com`, GitHub, the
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

Two environment variables, never `aurora.yaml`:

| Variable | Needed when |
| --- | --- |
| `CATALYST_SUDO_PASSWORD` | The SSH user is not root and its sudo asks for a password |
| `CATALYST_COOLIFY_ADMIN_PASSWORD` | The Coolify admin account does not exist on the server yet |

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
| Ansible collections | `coolify-server/requirements.yml` |
| `ufw-docker` tag and sha256 | `coolify-server/vars/pins.yml` |

The target keeps one virtualenv per requirements hash under `/opt/catalyst/ansible/`, so changing
either requirements file makes the next `provision` build a new one.

To bump:

1. Check that the new `ansible-core` supports the Python of the oldest supported release (Python 3.10
   on Ubuntu 22.04) and that the collection's `requires_ansible` accepts it.
2. Edit the file. For `ufw-docker`, take the checksum of the file at the new tag:
   `curl -fsSL https://raw.githubusercontent.com/chaifeng/ufw-docker/<tag>/ufw-docker | shasum -a 256`.
3. Syntax-check with the new versions in a throwaway virtualenv:
   `ANSIBLE_COLLECTIONS_PATH=<collections dir> ansible-playbook --syntax-check -i localhost, site.yml`.
4. Verify on a VM (below).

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
