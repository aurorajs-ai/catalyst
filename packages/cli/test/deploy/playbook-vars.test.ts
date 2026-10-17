/* eslint-disable camelcase -- Ansible variable names are snake_case */
import { expect } from 'chai';
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parse } from 'yaml';

import type { CoolifyServerTarget } from '../../src/deploy/domain/deployment-resolver.js';

import {
  buildPlaybookVars,
  readRequirementsHash,
  resolveBundleDir,
} from '../../src/deploy/domain/playbook-vars.js';

const TARGET: CoolifyServerTarget = {
  admin: { email: 'ops@avvale.com', username: 'admin' },
  automaticReboot: '04:00',
  coolifyVersion: '4.4.6',
  dockerAddressPool: '172.30.0.0/16',
  environments: [],
  host: '203.0.113.10',
  port: 2222,
  privateKeyPath: '/home/dev/.ssh/project.pem',
  user: 'root',
};

function yamlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return yamlFiles(path);
    }

    return path.endsWith('.yml') ? [path] : [];
  });
}

function tasksOf(...parts: string[]): Array<Record<string, unknown>> {
  const file = join(resolveBundleDir(), 'roles', 'coolify', 'tasks', ...parts);
  return parse(readFileSync(file, 'utf8')) as Array<Record<string, unknown>>;
}

function packageTasks(): Array<Record<string, unknown>> {
  const file = join(resolveBundleDir(), 'roles', 'packages', 'tasks', 'main.yml');
  return parse(readFileSync(file, 'utf8')) as Array<Record<string, unknown>>;
}

function packageTask(name: string): Record<string, unknown> {
  const task = packageTasks().find((candidate) => candidate.name === name);
  if (task === undefined) {
    throw new Error(`task "${name}" not found`);
  }

  return task;
}

function taskNamed(name: string): Record<string, unknown> {
  const task = tasksOf('main.yml').find((candidate) => candidate.name === name);
  if (task === undefined) {
    throw new Error(`task "${name}" not found`);
  }

  return task;
}

/** Every task of a task list, descending into block/rescue/always. */
function flattenTasks(tasks: Array<Record<string, unknown>>): Array<Record<string, unknown>> {
  return tasks.flatMap((task) => {
    const nested = ['block', 'rescue', 'always'].flatMap(
      (key) => (task[key] ?? []) as Array<Record<string, unknown>>,
    );

    return [task, ...flattenTasks(nested)];
  });
}

/** Runs the admin writer's own Python against a temporary data directory with a fake environment. */
function runWriter(dir: string, password: string): { env: string; stdout: string } {
  const shell = String(taskNamed(WRITE_ADMIN_VALUES)['ansible.builtin.shell']);
  const script = /<<'PY'\n([\S\s]*?)\nPY/.exec(shell)?.[1] ?? '';
  const result = spawnSync('python3', ['-'], {
    encoding: 'utf8',
    env: {
      CATALYST_COOLIFY_ADMIN_PASSWORD: password,
      PATH: process.env.PATH,
      ROOT_USER_EMAIL: 'ops@avvale.com',
      ROOT_USERNAME: 'admin',
    },
    input: script.replaceAll('/data/coolify', dir),
  });

  expect(result.status, result.stderr).to.equal(0);
  return { env: readFileSync(join(dir, 'source', '.env'), 'utf8'), stdout: result.stdout };
}

const WRITE_ADMIN_VALUES = "Write the admin values Coolify's installer keeps from the first run";
const INSTALL_COOLIFY = 'Install or upgrade Coolify at the declared version';

const roleDir = (): string => join(resolveBundleDir(), 'roles', 'deploy');
const deployTasks = (): Array<Record<string, unknown>> =>
  parse(readFileSync(join(roleDir(), 'tasks', 'main.yml'), 'utf8')) as Array<
    Record<string, unknown>
  >;
const deployTask = (name: string): Record<string, unknown> => {
  const task = deployTasks().find((candidate) => candidate.name === name);
  if (task === undefined) {
    throw new Error(`task "${name}" not found`);
  }

  return task;
};

describe('playbook vars', () => {
  describe('buildPlaybookVars', () => {
    it('maps the declarations to the playbook variables, and nothing else', () => {
      expect(buildPlaybookVars(TARGET)).to.deep.equal({
        automatic_reboot: '04:00',
        coolify_admin_email: 'ops@avvale.com',
        coolify_admin_username: 'admin',
        coolify_version: '4.4.6',
        deploy_keys: [],
        docker_address_pool: '172.30.0.0/16',
        full_upgrade: false,
        ssh_port: 2222,
      });
    });

    it('carries the full upgrade request of the run, which is an action and not a declaration', () => {
      expect(buildPlaybookVars(TARGET, { fullUpgrade: true }).full_upgrade).to.equal(true);
      expect(buildPlaybookVars(TARGET, { fullUpgrade: false }).full_upgrade).to.equal(false);
    });

    it('keeps a disabled reboot window as the boolean false', () => {
      const vars = buildPlaybookVars({ ...TARGET, automaticReboot: false });

      expect(vars.automatic_reboot).to.equal(false);
    });

    it('carries no connection data and no secret field', () => {
      const serialized = JSON.stringify(buildPlaybookVars(TARGET));

      expect(serialized).to.not.match(/password|secret|privateKey|project\.pem|203\.0\.113\.10/i);
    });
  });

  describe('readRequirementsHash', () => {
    it('is a short, stable hex digest of the pinned requirements', () => {
      const bundleDir = resolveBundleDir();

      expect(readRequirementsHash(bundleDir)).to.match(/^[\da-f]{12}$/);
      expect(readRequirementsHash(bundleDir)).to.equal(readRequirementsHash(bundleDir));
    });

    it('changes when a requirements file changes', () => {
      const dir = mkdtempSync(join(tmpdir(), 'bundle-'));
      writeFileSync(join(dir, 'requirements.txt'), 'ansible-core==2.17.14\n');
      writeFileSync(join(dir, 'requirements.yml'), 'collections: []\n');
      const before = readRequirementsHash(dir);

      writeFileSync(join(dir, 'requirements.txt'), 'ansible-core==2.17.15\n');
      const after = readRequirementsHash(dir);
      rmSync(dir, { force: true, recursive: true });

      expect(after).to.not.equal(before);
    });
  });

  describe('resolveBundleDir', () => {
    it('points at the shipped bundle under the package root', () => {
      const bundleDir = resolveBundleDir();

      expect(bundleDir.endsWith(join('ansible', 'coolify-server'))).to.equal(true);
      expect(existsSync(join(bundleDir, 'site.yml'))).to.equal(true);
      expect(existsSync(join(bundleDir, 'requirements.txt'))).to.equal(true);
      expect(existsSync(join(bundleDir, 'requirements.yml'))).to.equal(true);
    });
  });

  describe('bundle secrets', () => {
    // Ansible renders a task's `environment` into the `sh -c` command line of the module run, and
    // writes module arguments (a lookup result included) into a payload file under
    // ~/.ansible/tmp. A secret must reach a task only through the environment of the run itself,
    // which shell tasks expand.
    it('never reads a secret through a lookup, which would reach a module argument or environment', () => {
      const offenders: string[] = [];

      for (const file of yamlFiles(join(resolveBundleDir(), 'roles'))) {
        const parsed: unknown = parse(readFileSync(file, 'utf8'));
        // defaults and vars files are mappings, not task lists
        const tasks = (Array.isArray(parsed) ? parsed : []) as Array<Record<string, unknown>>;
        for (const task of tasks) {
          if (JSON.stringify(task).includes("lookup('env'")) {
            offenders.push(`${file}: ${String(task.name)}`);
          }
        }
      }

      expect(offenders).to.deep.equal([]);
    });

    // Ansible renders `environment:` into the command line of the module run, which any process
    // list on the server shows. The pattern covers the secrets and the variables that hold them.
    it('never references a secret in the environment of a task', () => {
      const secret =
        /CATALYST_COOLIFY_ADMIN_PASSWORD|CATALYST_SUDO_PASSWORD|ROOT_USER_PASSWORD|coolify_admin_password|password|secret/i;
      const offenders: string[] = [];

      for (const file of yamlFiles(join(resolveBundleDir(), 'roles'))) {
        const parsed: unknown = parse(readFileSync(file, 'utf8'));
        const tasks = (Array.isArray(parsed) ? parsed : []) as Array<Record<string, unknown>>;
        for (const task of flattenTasks(tasks)) {
          if ('environment' in task && secret.test(JSON.stringify(task.environment))) {
            offenders.push(`${file}: ${String(task.name)}`);
          }
        }
      }

      expect(offenders).to.deep.equal([]);
    });
  });

  describe('Coolify host server port', () => {
    // Coolify's container reaches the host over SSH on the port of its `servers` row, and the
    // firewall only allows the declared one, so the row must follow `ssh_port`.
    it('aligns the host server row with ssh_port once the facts are fresh', () => {
      const names = tasksOf('main.yml').map((task) => task.name);
      const align = names.indexOf('Align the Coolify host server port with the SSH port');

      expect(align).to.be.greaterThan(-1);
      expect(align).to.be.greaterThan(names.indexOf('Read the Coolify facts again after the install'));
    });

    it('reads the row without swallowing a missing row or column', () => {
      const read = tasksOf('facts.yml').find(
        (task) => task.name === 'Read the Coolify host server port',
      );

      expect(read).to.not.equal(undefined);
      expect(JSON.stringify(read)).to.not.include('|| true');
      expect(JSON.stringify(read)).to.not.include('2> /dev/null');
      expect(JSON.stringify(read)).to.include('from servers where id = 0');
    });

    it('fails visibly when Coolify is installed and the row is missing', () => {
      const task = taskNamed('Fail when Coolify has no host server row');

      expect(task).to.have.property('ansible.builtin.fail');
      expect(task.when).to.equal("coolify_installed_version != '' and coolify_server_port == ''");
    });
  });

  describe('sshd validation', () => {
    // `sshd -t` (the copy's validate step) fails with "Missing privilege separation directory:
    // /run/sshd" on a fresh image whose sshd has not started the service yet.
    it('creates the privilege separation directory before the validated drop-in is written', () => {
      const file = join(resolveBundleDir(), 'roles', 'ssh', 'tasks', 'main.yml');
      const names = (parse(readFileSync(file, 'utf8')) as Array<{ name: string }>).map(
        (task) => task.name,
      );
      const create = names.indexOf('Create the sshd privilege separation directory');

      expect(create).to.be.greaterThan(-1);
      expect(create).to.be.lessThan(names.indexOf('Write the SSH hardening drop-in'));
    });
  });

  describe('package upgrades', () => {
    // The default run applies only what unattended-upgrades applies (the -security origin), and
    // only `--full-upgrade` runs `apt upgrade: dist`, which can upgrade Docker and restart every
    // container. The audit runs in check mode with `full_upgrade: false`.
    const PENDING = 'Find the pending security updates';

    it('runs the distribution upgrade only when full_upgrade is true', () => {
      const upgrades = packageTasks().filter((task) => {
        const apt = task['ansible.builtin.apt'] as Record<string, unknown> | undefined;
        return apt?.upgrade !== undefined;
      });

      expect(upgrades).to.have.length(1);
      expect((upgrades[0]['ansible.builtin.apt'] as Record<string, unknown>).upgrade).to.equal(
        'dist',
      );
      expect(upgrades[0].when).to.equal('full_upgrade | bool');
    });

    it('upgrades only the packages with a pending -security update, and only upgrades', () => {
      const apply = packageTask('Apply the pending security updates');
      const apt = apply['ansible.builtin.apt'] as Record<string, unknown>;

      expect(apt.only_upgrade).to.equal(true);
      expect(apt.state).to.equal('latest');
      expect(String(apt.name)).to.include('pending_security_updates');
      expect(apply.when).to.include('pending_security_updates');
      expect(apply.when).to.include('not (full_upgrade | bool)');
    });

    it('reads the pending updates without writing: a simulation, even in check mode', () => {
      const pending = packageTask(PENDING);
      const script = String(pending['ansible.builtin.shell']);

      expect(pending.check_mode).to.equal(false);
      expect(pending.changed_when).to.equal(false);
      expect(script).to.include('apt-get -s dist-upgrade');
      expect(script).to.not.match(/apt-get (update|install|upgrade|dist-upgrade -y)/);
    });

    it('refreshes the index only when it may write', () => {
      const refresh = packageTask('Refresh the package index');

      expect(refresh.when).to.equal('not ansible_check_mode');
    });

    // Runs the task's own filter over a simulated `apt-get -s dist-upgrade` output.
    it('selects the Ubuntu -security origin of the running release, and nothing else', () => {
      const shell = String(packageTask(PENDING)['ansible.builtin.shell']);
      const dir = mkdtempSync(join(tmpdir(), 'apt-sim-'));
      const fixture = join(dir, 'simulation.txt');
      writeFileSync(
        fixture,
        [
          'Inst curl [8.5.0-2ubuntu10.15] (8.5.0-2ubuntu10.16 Ubuntu:24.04/noble-security [arm64])',
          'Inst apparmor [4.0.1-0ubuntu0.24.04.8] (4.0.1-0ubuntu0.24.04.9 Ubuntu:24.04/noble-updates [arm64])',
          'Inst dracut-install [060+5-1ubuntu3.3] (060+5-1ubuntu3.4 Ubuntu:24.04/noble-updates, Ubuntu:24.04/noble-security [arm64])',
          'Inst docker-ce [5:27.0.0] (5:27.1.0 Docker:noble/stable [arm64])',
          'Inst esm-pkg [1] (2 UbuntuESM:24.04/noble-infra-security [arm64])',
          'Inst other-release [1] (2 Ubuntu:22.04/jammy-security [arm64])',
          'Remv removed-pkg [1]',
          '',
        ].join('\n'),
      );
      const script = shell
        .replace('. /etc/os-release && echo "$VERSION_CODENAME"', 'echo noble')
        .replace('apt-get -s dist-upgrade', `cat ${fixture}`);
      const result = spawnSync('bash', ['-c', script], { encoding: 'utf8' });
      rmSync(dir, { force: true, recursive: true });

      expect(result.status, result.stderr).to.equal(0);
      expect(result.stdout.trim().split('\n')).to.deep.equal(['curl', 'dracut-install']);
    });

    it('fails the task when the simulation fails, instead of reading an empty list', () => {
      const script = String(packageTask(PENDING)['ansible.builtin.shell']);

      expect(script).to.match(/^set -o pipefail\n/);
    });
  });

  describe('fail2ban jail', () => {
    // The drop-in replaces nothing it does not write: without `port`, the upstream `port = ssh`
    // (22) stays and bans target a port nobody uses once ssh.port differs.
    it('bans on the declared SSH port', () => {
      const file = join(resolveBundleDir(), 'roles', 'fail2ban', 'tasks', 'main.yml');
      const jail = (parse(readFileSync(file, 'utf8')) as Array<Record<string, unknown>>).find(
        (task) => task.name === 'Enable the sshd jail',
      );
      const { content } = jail?.['ansible.builtin.copy'] as { content: string };

      expect(content).to.match(/^port = \{\{ ssh_port \}\}$/m);
    });
  });

  describe('Docker install', () => {
    it('fails when the download fails, instead of piping nothing into sh', () => {
      const install = taskNamed('Install Docker Engine');

      expect(install['ansible.builtin.shell']).to.match(/^set -o pipefail\n.*get\.docker\.com \| sh/s);
    });
  });

  describe('Coolify admin values', () => {
    // install.sh fills an EMPTY `ROOT_USER_PASSWORD=` line with `sed -i "s|...|${value}|"`: the
    // password would sit in sed's argument list and `&`, `|` or `\` would corrupt it. A non-empty
    // line makes it run no sed, so the role writes the three lines before the installer, on a
    // fresh install and on the recovery path alike.
    it('writes the ROOT_* lines before the installer, on a fresh install and on recovery', () => {
      const names = tasksOf('main.yml').map((task) => task.name);
      const write = taskNamed(WRITE_ADMIN_VALUES);

      expect(names.indexOf(WRITE_ADMIN_VALUES)).to.be.lessThan(names.indexOf(INSTALL_COOLIFY));
      expect(write.when).to.equal(
        'not ansible_check_mode and not coolify_root_user_present and (coolify_needs_install or coolify_needs_admin_recovery)',
      );
      expect(write.no_log).to.equal(true);
    });

    it('creates the .env when the installer has not yet', () => {
      const script = String(taskNamed(WRITE_ADMIN_VALUES)['ansible.builtin.shell']);

      // `/data` itself does not exist on a fresh server, so `os.mkdir` would fail
      expect(script).to.include('os.makedirs(base)');
      expect(script).to.include('os.makedirs(source');
    });

    // Docker Compose interpolates `$NAME` in .env, so a `$` must be written as `$$` to reach the
    // container intact.
    it('escapes $ in every value it writes and stays idempotent', () => {
      const dir = mkdtempSync(join(tmpdir(), 'coolify-data-'));
      const password = String.raw`Ab1&|\$Qz|x$`;

      const first = runWriter(dir, password);
      const second = runWriter(dir, password);
      rmSync(dir, { force: true, recursive: true });

      expect(first.stdout).to.include('changed');
      expect(first.env.split('\n')).to.include(String.raw`ROOT_USER_PASSWORD=Ab1&|\$$Qz|x$$`);
      expect(first.env.split('\n')).to.include('ROOT_USERNAME=admin');
      expect(second.stdout).to.equal('');
      expect(second.env).to.equal(first.env);
    });

    it('keeps the secret out of the installer: no ROOT_* variable reaches install.sh', () => {
      const install = taskNamed(INSTALL_COOLIFY);
      const rendered = JSON.stringify(install);

      expect(rendered).to.not.include('ROOT_USER');
      expect(rendered).to.not.include('CATALYST_COOLIFY_ADMIN_PASSWORD');
    });
  });

  describe('bundle ordering', () => {
    // Coolify's installer publishes the dashboard ports as soon as it starts its containers, so
    // Docker and the DOCKER-USER rules must already be in place.
    it('installs Docker and the Docker firewall rules before the Coolify installer runs', () => {
      const file = join(resolveBundleDir(), 'roles', 'coolify', 'tasks', 'main.yml');
      const names = (parse(readFileSync(file, 'utf8')) as Array<{ name: string }>).map(
        (task) => task.name,
      );
      const position = (name: string): number => names.indexOf(name);

      expect(position('Install Docker Engine')).to.be.greaterThan(-1);
      expect(position('Apply the firewall rules for Docker-published ports')).to.be.greaterThan(
        position('Install Docker Engine'),
      );
      expect(position('Install or upgrade Coolify at the declared version')).to.be.greaterThan(
        position('Apply the firewall rules for Docker-published ports'),
      );
    });
  });

  describe('deploy keys', () => {
    const PROD = {
      identity: 'alpha.prod',
      publicKey: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIHm1Vi6P5lT5QHixEuipi6eQH4U65pW catalyst-deploy-alpha.prod',
    };
    const DEV = {
      identity: 'alpha.dev',
      publicKey: 'ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA catalyst-deploy-alpha.dev',
    };

    it('carries the identity and the public line of each key, sorted by identity', () => {
      const vars = buildPlaybookVars(TARGET, { deployKeys: [PROD, DEV] });

      expect(vars.deploy_keys).to.deep.equal([
        { identity: 'alpha.dev', public_key: DEV.publicKey },
        { identity: 'alpha.prod', public_key: PROD.publicKey },
      ]);
    });

    it('holds no private material and no field but the two', () => {
      const vars = buildPlaybookVars(TARGET, { deployKeys: [PROD] });

      expect(Object.keys(vars.deploy_keys[0])).to.deep.equal(['identity', 'public_key']);
      expect(JSON.stringify(vars)).to.not.match(/PRIVATE KEY|openssh-key-v1/i);
    });

    for (const [label, entry] of [
      ['an identity that is not a valid name', { ...PROD, identity: 'alpha.Prod;x' }],
      ['an identity with no project (the earlier environment-only shape)', { ...PROD, identity: 'prod' }],
      [
        'a line with a newline, which would add an authorized_keys line',
        { ...PROD, publicKey: `${PROD.publicKey}\nssh-ed25519 AAAA evil` },
      ],
      [
        'a line carrying authorized_keys options',
        { ...PROD, publicKey: `command="id" ${PROD.publicKey}` },
      ],
      ['a comment of another identity', { ...PROD, publicKey: DEV.publicKey }],
      ['a key that is not ed25519', { ...PROD, publicKey: 'ssh-rsa AAAA catalyst-deploy-alpha.prod' }],
    ] as const) {
      it(`rejects ${label}`, () => {
        expect(() => buildPlaybookVars(TARGET, { deployKeys: [entry] })).to.throw('deploy key');
      });
    }

    it("accepts the same environment of two projects: the identities differ", () => {
      const beta = { identity: 'beta.prod', publicKey: PROD.publicKey.replace('alpha.prod', 'beta.prod') };

      expect(buildPlaybookVars(TARGET, { deployKeys: [PROD, beta] }).deploy_keys.map((key) => key.identity)).to.deep.equal([
        'alpha.prod',
        'beta.prod',
      ]);
    });

    it('rejects two keys for the same identity', () => {
      expect(() => buildPlaybookVars(TARGET, { deployKeys: [PROD, PROD] })).to.throw('alpha.prod');
    });
  });

  describe('Coolify API flag', () => {
    it('reads the flag without swallowing a missing column', () => {
      const read = tasksOf('facts.yml').find((task) => task.name === 'Read the Coolify API flag');

      expect(read).to.not.equal(undefined);
      expect(read!.check_mode).to.equal(false);
      expect(JSON.stringify(read)).to.include('select is_api_enabled from instance_settings');
    });

    it('holds the flag at true once the facts are fresh, and reports it in check mode', () => {
      const names = tasksOf('main.yml').map((task) => task.name);
      const enable = taskNamed('Enable the Coolify API');
      const report = taskNamed('Report the disabled Coolify API');

      expect(names.indexOf('Enable the Coolify API')).to.be.greaterThan(
        names.indexOf('Read the Coolify facts again after the install'),
      );
      expect(String(enable['ansible.builtin.shell'])).to.include(
        'update instance_settings set is_api_enabled = true',
      );
      expect(enable.when).to.include('not ansible_check_mode');
      expect(enable.when).to.include('coolify_api_disabled');
      expect(enable.changed_when).to.equal(true);
      expect(report.when).to.include('ansible_check_mode');
      expect(report.when).to.include('coolify_api_disabled');
      expect(report.changed_when).to.equal(true);
    });

    it('treats only an explicit false as disabled, so a not-installed Coolify is left alone', () => {
      const facts = tasksOf('facts.yml').find((task) => task.name === 'Derive the Coolify facts');
      const derived = (facts!['ansible.builtin.set_fact'] as Record<string, string>).coolify_api_disabled;

      expect(derived).to.include("== 'f'");
    });
  });

  describe('deploy role', () => {
    it('runs after the coolify role and carries the deploy tag', () => {
      const site = parse(readFileSync(join(resolveBundleDir(), 'site.yml'), 'utf8')) as Array<{
        roles: Array<{ role: string; tags: string[] }>;
      }>;
      const roles = site[0].roles.map((role) => role.role);

      expect(roles.indexOf('deploy')).to.equal(roles.indexOf('coolify') + 1);
      expect(site[0].roles.find((role) => role.role === 'deploy')!.tags).to.deep.equal(['deploy']);
    });

    it('creates a system account with a locked password, /bin/sh, no sudo and no docker group', () => {
      const user = deployTask('Create the deploy account')['ansible.builtin.user'] as Record<
        string,
        unknown
      >;

      expect(user).to.deep.include({
        create_home: false,
        home: '/var/lib/catalyst-deploy',
        name: 'catalyst-deploy',
        password_lock: true,
        shell: '/bin/sh',
        system: true,
      });
      expect(user).to.not.have.any.keys('groups', 'append');
      expect(JSON.stringify(deployTasks())).to.not.match(/sudoers|"docker"/);
    });

    it('keeps the home at 0700 and owns the entries file as root', () => {
      const home = deployTask('Create the deploy home')['ansible.builtin.file'] as Record<string, unknown>;
      const ssh = deployTask('Create the deploy .ssh directory')['ansible.builtin.file'] as Record<string, unknown>;
      const keys = deployTask('Write the deploy authorized_keys')['ansible.builtin.copy'] as Record<string, unknown>;

      expect(home).to.deep.include({ group: 'catalyst-deploy', mode: '0700', owner: 'catalyst-deploy' });
      expect(ssh).to.deep.include({ group: 'root', mode: '0755', owner: 'root' });
      expect(keys).to.deep.include({
        dest: '/var/lib/catalyst-deploy/.ssh/authorized_keys',
        group: 'root',
        mode: '0644',
        owner: 'root',
      });
    });

    it('writes exactly the deploy_keys entries with the restriction options', () => {
      const keys = deployTask('Write the deploy authorized_keys')['ansible.builtin.copy'] as Record<string, string>;

      expect(keys.content).to.include('for entry in deploy_keys');
      expect(keys.content).to.include(
        'restrict,command="/usr/local/lib/catalyst/catalyst-deploy {{ entry.identity }}" {{ entry.public_key }}',
      );
    });

    it('installs the script as root, 0755, from the role files', () => {
      const script = deployTask('Install the deploy script')['ansible.builtin.copy'] as Record<string, unknown>;

      expect(script).to.deep.include({
        dest: '/usr/local/lib/catalyst/catalyst-deploy',
        group: 'root',
        mode: '0755',
        owner: 'root',
        src: 'catalyst-deploy',
      });
      expect(existsSync(join(roleDir(), 'files', 'catalyst-deploy'))).to.equal(true);
    });

    it('keeps the forced-command script valid POSIX sh and passing its harness', () => {
      const script = join(roleDir(), 'files', 'catalyst-deploy');
      const syntax = spawnSync('sh', ['-n', script], { encoding: 'utf8' });
      const harness = spawnSync('sh', [join(roleDir(), 'tests', 'catalyst-deploy.test.sh')], {
        encoding: 'utf8',
      });

      expect(syntax.status, syntax.stderr).to.equal(0);
      expect(harness.status, harness.stdout + harness.stderr).to.equal(0);
      expect(harness.stdout).to.include('all checks passed');
    });
  });
});
