# Spec Delta

## MODIFIED Requirements

### Requirement: Server layer is applied by the CLI
For each distinct server of the selected environments, `catalyst provision` with provider `coolify` SHALL leave the server in this state:
- pending security updates (the `${distro_id}:${distro_codename}-security` origin) applied, and `unattended-upgrades` enabled for that origin with a daily run; packages from other origins are not upgraded unless the run asks for it with `--full-upgrade`;
- automatic reboot after updates at the declared `deployment.host.automatic_reboot` time, or disabled when the declaration is `false`;
- SSH password authentication disabled and root login restricted to keys;
- `fail2ban` running with an enabled `sshd` jail;
- a host firewall active that, for traffic arriving from outside the host, including traffic to Docker-published ports, allows only the declared SSH port (`server.ssh.port`, default 22) and TCP 80 and 443, where 80 and 443 are matched by the port the client asked for, not the container port behind Docker's address translation, so a container published as `8081:80` stays closed; container ports are reachable without an explicit rule only from the declared `deployment.host.docker_address_pool`, never from other private ranges; the firewall holds exactly the declared rules (allow the SSH port, and the block for the original ports 80 and 443), and any other host firewall rule is removed;
- Docker networks allocated only from the declared `deployment.host.docker_address_pool`;
- Docker and Coolify installed at exactly the declared Coolify version, with Coolify auto-update disabled, the declared admin account created, and Coolify's record of its own host using the declared SSH port;
- Coolify's REST API enabled, reachable only from the server itself (port 8000 stays closed from outside);
- a deploy account `catalyst-deploy` with a locked password, no sudo rights and no membership in the `docker` group. Its `authorized_keys` hold exactly one entry per project and environment on the server (the deploy identity `<project>.<env>`, so projects that share a server do not collide), each carrying `restrict` and a forced command that runs the CLI-shipped deploy script for that identity. The deploy script itself is present, owned by root and not writable by the deploy account;
- rclone at exactly the version pinned by the CLI, and the CLI-shipped backup script, owned by root and writable by no other account;
- for each selected environment that declares `backups` (capability `cli-backups`), a timer for its deploy identity that runs the backup script at the declared `schedule`. Each schedule is validated with `systemd-analyze calendar` before any timer is written, and an invalid one stops the run with an error that names the environment and the expression. A selected environment without `backups` has no timer. The timer of an identity that is not part of the run is left untouched, so projects that share a server keep their own timers;
- when the project's backup destination is `sftp`, its declared `host_key` in a `known_hosts` file of that project, owned by root and readable only by root;
- for each selected environment that declares `runner: true` (capability `cli-app-deployment`), a GitHub Actions self-hosted runner for its deploy identity: the official `actions/runner` release at the version pinned by the CLI, verified against its pinned checksum; a dedicated system account for that identity with a locked password, no sudo rights and no membership in the `docker` group; registered in `project.repo` with the name and label `<project>-<env>`; and running as a systemd service that starts at boot. The runner opens no inbound port. An existing registration is kept, and a run that finds the runner configured and its service running changes nothing. A selected environment that does not declare `runner: true` has no runner: its service, account and directory are removed. The runner of an identity that is not part of the run is left untouched.

#### Scenario: Fresh server
- **WHEN** provisioning runs against a fresh Ubuntu 24.04 server
- **THEN** every item of the server layer holds when the command exits, and the command exits zero

#### Scenario: Only security updates by default
- **WHEN** provisioning runs on a server with pending updates from the security origin and from other origins, without `--full-upgrade`
- **THEN** only the security updates are installed, the installed Docker version is unchanged, no container restarts because of the run, and a second run reports 0 changed items

#### Scenario: Full upgrade on request
- **WHEN** `catalyst provision --full-upgrade` runs on a server with pending updates from any origin
- **THEN** every installed package is upgraded (except updates deferred by apt's phasing), which can upgrade Docker and restart Coolify and the applications, and the command exits zero; the flag is not accepted by `catalyst provision audit` and is rejected when `deployment.provider` is not `coolify`

#### Scenario: Private-range neighbour blocked
- **WHEN** a host in the same cloud private network (for example `10.1.0.5`, outside the declared pool) connects to a Docker-published port other than 80 or 443
- **THEN** the connection does not succeed

#### Scenario: Dashboard port blocked from outside
- **WHEN** Coolify is running and its dashboard listens on port 8000
- **THEN** a TCP connection to port 8000 from outside the server does not succeed

#### Scenario: Declared SSH port reaches Coolify's server record
- **WHEN** `server.ssh.port` is 2222 and Coolify's record of its own host (`servers.id = 0`) has port 22
- **THEN** `catalyst provision` sets that record's port to 2222, Coolify's proxy starts, and `catalyst provision audit` reports the record as drift while it differs, and the run fails visibly when Coolify is installed and the record or its port column does not exist

#### Scenario: Hand-added firewall rule
- **WHEN** someone added `ufw route allow proto tcp from any to any port 8080` (which makes port 8000 reachable) or `ufw allow 9999/tcp` on a provisioned server
- **THEN** `catalyst provision audit` names each undeclared rule as drift and exits non-zero without changing the server, and a following `catalyst provision` removes both rules, after which the audit is clean

#### Scenario: API disabled by hand
- **WHEN** someone disabled Coolify's API in the dashboard of a provisioned server
- **THEN** `catalyst provision audit` reports the API item as drift and exits non-zero without changing the server, and a following `catalyst provision` enables it again

#### Scenario: Hand-added deploy key
- **WHEN** someone appended a key line without the forced command to the deploy account's `authorized_keys`, or removed `restrict` from an entry
- **THEN** `catalyst provision audit` reports the deploy-account item as drift and exits non-zero without changing the server, and a following `catalyst provision` restores exactly the declared entries

#### Scenario: Two projects on one server
- **WHEN** project `alpha` was provisioned for `prod` on a server, and project `beta`, which also declares `prod`, is provisioned on the same server
- **THEN** the deploy account's `authorized_keys` hold the entries `alpha.prod` and `beta.prod`, and provisioning `beta` changed nothing of `alpha`'s entry, token or files

#### Scenario: Entry of the earlier environment-only format
- **WHEN** the deploy account's `authorized_keys` hold an entry whose forced command and comment carry an environment name with no project
- **THEN** `catalyst provision audit` reports it as drift, and the next `catalyst provision` of any project on that server removes it

#### Scenario: Invalid backup schedule
- **WHEN** a selected environment declares `backups` with `schedule: "every night"`
- **THEN** provisioning stops with a non-zero exit, the error names the environment and `every night`, and no backup timer is written by the run

#### Scenario: Backup timer edited by hand
- **WHEN** someone changed the `OnCalendar` line of a declared backup timer, or edited the backup script, on a provisioned server
- **THEN** `catalyst provision audit` reports the backup item as drift and exits non-zero without changing the server, and a following `catalyst provision` restores the declared timer and the shipped script

#### Scenario: Runner installed behind a VPN
- **WHEN** environment `prod` of project `acme` declares `runner: true`, its server is reachable from the laptop only through a VPN and has outbound HTTPS to GitHub, and `catalyst provision --env prod` runs
- **THEN** the server runs the runner service of `acme.prod` under its own account, the runner `acme-prod` is online in `project.repo`, no new port is open in the firewall, and a second run reports zero changed items

#### Scenario: Runner service stopped by hand
- **WHEN** someone stopped or disabled the runner service of a declared runner on a provisioned server
- **THEN** `catalyst provision audit` reports the runner item as drift and exits non-zero without changing the server, and a following `catalyst provision` starts and enables the service again

#### Scenario: Runner removed when no longer declared
- **WHEN** the server holds the runner of `acme.prod` and environment `prod` no longer declares `runner: true`
- **THEN** `catalyst provision audit` reports the runner item as drift, and the next `catalyst provision --env prod` removes the service, the account and the directory of that runner

#### Scenario: Registration token expired
- **WHEN** the runner must be registered and the registration token the run carries has expired
- **THEN** provisioning exits non-zero, the error names the environment and states that the registration failed and lists the registration token expired or invalid among the possible causes, and a new run, which requests a new token, registers the runner

### Requirement: Remote execution never exposes secrets
Every remote command SHALL run over the OpenSSH client in non-interactive mode, with key authentication only. The CLI MUST pass arguments without local shell interpolation and MUST deliver secrets (the sudo password, the Coolify admin password, the self-hosted runner registration token, and the secrets of the other capabilities that run over this channel) through the standard input of the remote process. A secret MUST NOT appear in a local or remote process argument list, in an environment variable visible to the local process list, in the CLI log file, in console output, or in a file written to disk in clear text by the CLI. The clear-text copies allowed on the server are Coolify's own `/data/coolify/source/.env`, which holds `ROOT_USER_PASSWORD` by Coolify's design (root-only directory), and the files that a capability names as its own allowed copy: the deploy token file (`cli-app-deployment`), the backup destination configuration (`cli-backups`), and the credential files the self-hosted runner writes when it registers (`.credentials` and `.credentials_rsaparams`), owned by the runner's own account and readable only by it. The CLI writes no other file with a secret, and Ansible module arguments never carry one. On first contact, an unknown host key MUST be recorded. When a recorded host key changes, the connection MUST be refused.

#### Scenario: Secret absent from logs and argv
- **WHEN** provisioning runs with a sudo password and a Coolify admin password
- **THEN** neither value appears in the CLI log file, in console output, or in the argument list of any process the CLI spawns

#### Scenario: Host key changed
- **WHEN** the server's host key differs from the one recorded on a previous run
- **THEN** the connection is refused and the command exits non-zero, with no remote change made

#### Scenario: Registration token absent from argv and logs
- **WHEN** provisioning registers a self-hosted runner
- **THEN** the registration token does not appear in the CLI log file, in console output, in the Ansible output, or in the argument list of any process on the laptop or on the server
