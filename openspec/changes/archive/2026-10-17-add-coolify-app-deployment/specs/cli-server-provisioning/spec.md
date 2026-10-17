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
- a deploy account `catalyst-deploy` with a locked password, no sudo rights and no membership in the `docker` group. Its `authorized_keys` hold exactly one entry per project and environment on the server (the deploy identity `<project>.<env>`, so projects that share a server do not collide), each carrying `restrict` and a forced command that runs the CLI-shipped deploy script for that identity. The deploy script itself is present, owned by root and not writable by the deploy account.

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

### Requirement: Target preflight
Before changing anything, provisioning SHALL verify that the target runs a supported Ubuntu LTS release (22.04, 24.04 or 26.04) and has at least 2 CPU, 2 GB RAM and 10 GB free disk. When a check fails, provisioning MUST stop with no change made on the server.

#### Scenario: Unsupported release
- **WHEN** the target runs Ubuntu 25.10
- **THEN** provisioning stops before any change, and the error names the detected release and the supported ones

#### Scenario: Ubuntu 26.04 accepted
- **WHEN** the target runs Ubuntu 26.04 LTS and meets the resource minimums
- **THEN** the preflight passes, and provisioning applies the server layer
