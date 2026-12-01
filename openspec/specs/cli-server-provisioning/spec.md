## Purpose

Lets a developer bring any SSH-reachable Ubuntu server to the same hardened, Coolify-ready state from the Catalyst CLI, driven only by what the project's root `aurora.yaml` declares, and verify later that the server has not drifted from that state.

## Requirements

### Requirement: Deployment provider is declared, never inferred
`catalyst provision` and `catalyst provision audit` SHALL read the deployment provider from `deployment.provider` in the root `aurora.yaml`. The only accepted value is `coolify`. When the key is absent or holds any other value, both commands MUST fail before any network or remote action, with an error that names the key and lists the accepted values. Commands that do not provision (`deploy`, `env`, `sheets`, `pipeline`) MUST NOT require the key.

#### Scenario: Missing provider
- **WHEN** the developer runs `catalyst provision` with an `aurora.yaml` that has no `deployment.provider`
- **THEN** the command exits non-zero without contacting any server, and the error names `deployment.provider` and the value `coolify`

#### Scenario: Unknown provider
- **WHEN** `deployment.provider` is `azure`
- **THEN** the command exits non-zero before any remote action, and the error lists the accepted values

#### Scenario: Other commands unaffected
- **WHEN** the developer runs `catalyst deploy --env dev --dry-run` with an `aurora.yaml` that has no `deployment` section
- **THEN** the command behaves exactly as before this change

### Requirement: Coolify deployment declaration is validated
When `deployment.provider` is `coolify`, the CLI SHALL require these declarations: `deployment.coolify.version` (an exact Coolify version), `deployment.coolify.admin.username`, `deployment.coolify.admin.email` (an address with one `@`, a local part and a domain containing a dot), `deployment.host.automatic_reboot` (a `HH:MM` time or `false`), `deployment.host.docker_address_pool` (an IPv4 CIDR for Docker networks), and for every server in scope `host`, `ssh.user` and `ssh.private_key` (a path to a private key file). `ssh.port` defaults to 22, the only default allowed, and when declared it MUST be an integer from 1 to 65535. Every missing or malformed declaration MUST be reported, all of them in one error, before any remote action.

#### Scenario: Several declarations missing
- **WHEN** `deployment.provider` is `coolify` and both `deployment.coolify.version` and `server.ssh.private_key` are missing
- **THEN** the command exits non-zero before any remote action, and a single error lists both keys

#### Scenario: Floating version rejected
- **WHEN** `deployment.coolify.version` is `latest`
- **THEN** the command exits non-zero, and the error states that an exact version is required

### Requirement: Coolify admin password is a secret supplied at install time
The Coolify admin password SHALL be read only from the `CATALYST_COOLIFY_ADMIN_PASSWORD` environment variable, never from `aurora.yaml`. It is required only when the Coolify root user does not exist on the target. When it is required and absent, or when it does not meet Coolify's rules (at least 8 characters, with an uppercase letter, a lowercase letter, a digit and a symbol), provisioning MUST stop before installing Coolify, and the error MUST name the variable and the unmet rule. On a server where the root user exists, provisioning MUST NOT send the password and MUST NOT change the existing admin account.

#### Scenario: Weak password on a fresh server
- **WHEN** Coolify is not installed and `CATALYST_COOLIFY_ADMIN_PASSWORD` is `password`
- **THEN** provisioning stops before installing Coolify, and the error states the unmet rule

#### Scenario: Re-run without the password
- **WHEN** Coolify is installed at the declared version, the root user exists, and `CATALYST_COOLIFY_ADMIN_PASSWORD` is not set
- **THEN** provisioning completes, and the admin account is unchanged

### Requirement: Admin email domain is checked before any remote action
When `CATALYST_COOLIFY_ADMIN_PASSWORD` is set, the CLI SHALL resolve the domain of `deployment.coolify.admin.email` before any remote action. When the domain has no MX, A or AAAA record, or its only MX record is the null MX `0 .`, provisioning MUST stop, and the error MUST name `deployment.coolify.admin.email` and state that Coolify requires an email domain with DNS records.

#### Scenario: Domain without mail records
- **WHEN** `CATALYST_COOLIFY_ADMIN_PASSWORD` is set and `deployment.coolify.admin.email` is `ops@example.com`
- **THEN** provisioning stops before any remote action, and the error names `deployment.coolify.admin.email` and the DNS requirement

### Requirement: Coolify admin account is verified after install
Provisioning SHALL NOT trust the exit code of the Coolify installer for the admin account. After each Coolify install or re-run, provisioning MUST verify that the root user exists and that public registration is disabled. When either check fails, provisioning MUST exit non-zero, and the error MUST name the server, the two Coolify admin rules (email domain with DNS records, password not found in a breach database) and where to read the Coolify log. When Coolify is installed but the root user does not exist, a later run with corrected values MUST create the admin account. `provision audit` MUST report a missing root user or enabled registration as drift.

#### Scenario: Installer accepts a rejected admin
- **WHEN** the Coolify seeder rejects the admin password as found in a breach database, and the installer exits zero
- **THEN** provisioning exits non-zero, and the error names the server and the two admin rules

#### Scenario: Recovery after a rejected admin
- **WHEN** Coolify is installed with no root user, and provisioning runs again with a valid `CATALYST_COOLIFY_ADMIN_PASSWORD`
- **THEN** the root user exists, registration is disabled, and the command exits zero

### Requirement: Private key must be in OpenSSH format
The CLI SHALL accept only a private key file that the OpenSSH client can read. When the declared key file is in PuTTY format (`.ppk`), the CLI MUST fail before connecting, and the error MUST show the conversion command `puttygen <key>.ppk -O private-openssh -o <key>.pem`. When the key is protected by a passphrase, the CLI MUST NOT prompt for or accept the passphrase. The error MUST tell the developer to load the key into `ssh-agent`.

#### Scenario: PuTTY key declared
- **WHEN** `server.ssh.private_key` points to a file whose content starts with `PuTTY-User-Key-File`
- **THEN** the command exits non-zero before connecting, and the error contains the `puttygen` conversion command

#### Scenario: Passphrase-protected key not in the agent
- **WHEN** the key requires a passphrase and is not loaded into `ssh-agent`
- **THEN** the command fails without prompting, and the error tells the developer to run `ssh-add` with that key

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

### Requirement: Optional sudo password
The CLI SHALL support connecting as a non-root user that needs a sudo password, supplied through the `CATALYST_SUDO_PASSWORD` environment variable. When the variable is absent, the CLI MUST assume the user is root or has passwordless sudo, and MUST report an explicit error if sudo then asks for a password.

#### Scenario: Sudo user with password
- **WHEN** `server.ssh.user` is `azureuser` and `CATALYST_SUDO_PASSWORD` is set
- **THEN** the playbook runs with root privileges, and the password is used only through standard input

#### Scenario: Sudo needs a password that was not supplied
- **WHEN** sudo on the target requires a password and `CATALYST_SUDO_PASSWORD` is not set
- **THEN** the command fails without hanging, and the error names `CATALYST_SUDO_PASSWORD`

### Requirement: Target preflight
Before changing anything, provisioning SHALL verify that the target runs a supported Ubuntu LTS release (22.04, 24.04 or 26.04) and has at least 2 CPU, 2 GB RAM and 10 GB free disk. When a check fails, provisioning MUST stop with no change made on the server.

#### Scenario: Unsupported release
- **WHEN** the target runs Ubuntu 25.10
- **THEN** provisioning stops before any change, and the error names the detected release and the supported ones

#### Scenario: Ubuntu 26.04 accepted
- **WHEN** the target runs Ubuntu 26.04 LTS and meets the resource minimums
- **THEN** the preflight passes, and provisioning applies the server layer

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

### Requirement: Key-only SSH is applied without locking the developer out
Provisioning SHALL disable SSH password authentication only after a key-based login with the declared user and key has succeeded in the same run. Before reloading the SSH daemon, it MUST validate the new configuration. After the reload, it MUST open a fresh key-based connection to confirm access before it reports success.

#### Scenario: Invalid SSH configuration
- **WHEN** the new SSH daemon configuration fails validation
- **THEN** the daemon is not reloaded, the previous configuration stays in force, and the command exits non-zero

### Requirement: Re-running is safe and idempotent
A second `catalyst provision` run against a server already in the declared state SHALL report no changes. Provisioning MUST NOT regenerate or overwrite Coolify's application key or its existing environment file (the only exception is the three `ROOT_*` admin lines the admin-recovery path writes when Coolify is installed and the root user is absent), MUST NOT reinstall Coolify when the installed version equals the declared one, and MUST refuse to start while another provisioning run holds the same server.

#### Scenario: Second run
- **WHEN** provisioning runs twice in a row against the same server with an unchanged `aurora.yaml`
- **THEN** the second run reports zero changed items

#### Scenario: Concurrent runs
- **WHEN** a second provisioning run starts against a server while the first is still running
- **THEN** the second run exits non-zero without changing the server, and the message says another run is in progress

#### Scenario: Version bump
- **WHEN** `deployment.coolify.version` changes to a newer version and provisioning runs again
- **THEN** Coolify is upgraded to that version, and the existing Coolify application key is unchanged

### Requirement: Audit detects drift without changing the server
`catalyst provision audit` SHALL evaluate the same server layer in read-only mode against every server in scope. It MUST report, per server, each item that differs from the declared state, and MUST NOT change the server: it MUST NOT install packages or create the Ansible environment, and its only writes are a temporary directory that it removes before it exits, the provisioning lock file and the transient per-task directories Ansible itself creates and removes. It MUST exit zero only when no item differs.

#### Scenario: Compliant server
- **WHEN** the audit runs against a server freshly provisioned with the same `aurora.yaml`
- **THEN** it reports no drift and exits zero

#### Scenario: Password login re-enabled by hand
- **WHEN** someone set `PasswordAuthentication yes` on the server after provisioning
- **THEN** the audit reports the SSH configuration item as drifted, exits non-zero, and the server still has `PasswordAuthentication yes`

#### Scenario: Pending security update
- **WHEN** a package with a pending update from the security origin is installed on the server
- **THEN** the audit reports the package update item as drifted, exits non-zero, and installs nothing; pending updates from other origins are not drift

#### Scenario: Ansible environment missing
- **WHEN** the audit runs against a server that has no Ansible environment for the pinned versions of this CLI
- **THEN** the audit installs nothing, exits non-zero, and the error states that the server was never provisioned or was provisioned by a CLI with different pinned versions, and tells the developer to run `catalyst provision`

### Requirement: Audit probes ports from outside
`catalyst provision audit` SHALL probe each server from the machine running the CLI. The declared SSH port MUST accept a connection, and TCP 8000, 6001 and 6002 MUST NOT. A port that is reachable when it must be closed, or unreachable when it must be open, MUST make the audit exit non-zero and MUST be named in the report.

#### Scenario: Firewall bypassed
- **WHEN** port 8000 of the server accepts a TCP connection from the developer laptop
- **THEN** the audit names port 8000 as unexpectedly open and exits non-zero

### Requirement: Dashboard access is explained
At the end of a successful `catalyst provision` with provider `coolify`, the CLI SHALL print, for each server, the SSH tunnel command that makes the Coolify dashboard reachable from the developer laptop. It MUST NOT open any dashboard port in the firewall.

#### Scenario: Tunnel command printed
- **WHEN** provisioning finishes successfully for server `203.0.113.10` with user `root`
- **THEN** the output contains an `ssh` command that forwards local ports 8000, 6001 and 6002 to the same ports on the server through `root@203.0.113.10`
