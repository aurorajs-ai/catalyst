/* eslint-disable camelcase -- Ansible variable names are snake_case */
import { expect } from 'chai';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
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

import type { BackupDestination } from '../../src/deploy/domain/backup-declaration.ts';
import type {
  CoolifyEnvironmentTarget,
  CoolifyServerTarget,
} from '../../src/deploy/domain/deployment-resolver.ts';

import {
  buildPlaybookVars,
  readRequirementsHash,
  resolveBundleDir,
} from '../../src/deploy/domain/playbook-vars.ts';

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

function environment(
  name: string,
  schedule?: string,
  project = 'alpha',
  runner = false,
  repo = 'o/p',
): CoolifyEnvironmentTarget {
  return {
    back: { dir: 'backend', dotEnvEnc: `.env.${name}.enc`, image: 'ghcr.io/o/p/backend', redis: false },
    ...(schedule && { backups: { contents: 'files' as const, retentionDays: 30, schedule } }),
    front: { envConfiguration: name, image: 'ghcr.io/o/p/frontend' },
    name,
    project: { name: project, repo },
    runner,
    server: { host: '203.0.113.10', port: 2222, privateKeyPath: '/k', user: 'root' },
    source: 'main',
  };
}

const backupDir = (): string => join(resolveBundleDir(), 'roles', 'backup');
const backupTasks = (): Array<Record<string, unknown>> =>
  parse(readFileSync(join(backupDir(), 'tasks', 'main.yml'), 'utf8')) as Array<Record<string, unknown>>;
const backupTask = (name: string): Record<string, unknown> => {
  const task = backupTasks().find((candidate) => candidate.name === name);
  if (task === undefined) {
    throw new Error(`task "${name}" not found`);
  }

  return task;
};

const pins = (): Record<string, unknown> =>
  parse(readFileSync(join(resolveBundleDir(), 'vars', 'pins.yml'), 'utf8')) as Record<string, unknown>;

describe('playbook vars', () => {
  describe('buildPlaybookVars', () => {
    it('maps the declarations to the playbook variables, and nothing else', () => {
      expect(buildPlaybookVars(TARGET)).to.deep.equal({
        automatic_reboot: '04:00',
        backup_known_hosts: [],
        backup_schedules: [],
        backup_unscheduled: [],
        coolify_admin_email: 'ops@avvale.com',
        coolify_admin_username: 'admin',
        coolify_version: '4.4.6',
        deploy_keys: [],
        docker_address_pool: '172.30.0.0/16',
        full_upgrade: false,
        runner_absent: [],
        runner_identities: [],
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
      const { content } = jail!['ansible.builtin.copy'] as { content: string };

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

  describe('backup vars', () => {
    const SFTP: BackupDestination = {
      encryption: false,
      host: 'backups.example.com',
      hostKey: 'backups.example.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIPlaceholder',
      path: '/copies',
      port: 22,
      type: 'sftp',
      user: 'shop',
    };
    const S3: BackupDestination = {
      bucket: 'copies',
      encryption: true,
      endpoint: 'https://s3.example.com',
      path: 'shop',
      region: 'eu-west-1',
      type: 's3',
    };

    const build = (environments: CoolifyEnvironmentTarget[], backupDestination?: BackupDestination) =>
      buildPlaybookVars({ ...TARGET, environments }, { backupDestination });

    it('lists the schedules of the environments that declare backups, sorted by identity', () => {
      const vars = build([environment('prod', '*-*-* 03:00:00'), environment('dev', 'daily')], S3);

      expect(vars.backup_schedules).to.deep.equal([
        { identity: 'alpha.dev', schedule: 'daily' },
        { identity: 'alpha.prod', schedule: '*-*-* 03:00:00' },
      ]);
      expect(vars.backup_unscheduled).to.deep.equal([]);
    });

    it('lists the identities without backups as unscheduled, sorted', () => {
      const vars = build([environment('qa'), environment('prod', 'daily'), environment('dev')], S3);

      expect(vars.backup_unscheduled).to.deep.equal(['alpha.dev', 'alpha.qa']);
      expect(vars.backup_schedules.map((entry) => entry.identity)).to.deep.equal(['alpha.prod']);
    });

    it('declares no backup variable content for a server without environments', () => {
      expect(build([])).to.deep.include({ backup_known_hosts: [], backup_schedules: [], backup_unscheduled: [] });
    });

    it('carries the declared host key of an sftp destination, once for the project', () => {
      const vars = build([environment('prod', 'daily'), environment('dev', 'daily')], SFTP);

      expect(vars.backup_known_hosts).to.deep.equal([{ line: SFTP.type === 'sftp' ? SFTP.hostKey : '', project: 'alpha' }]);
    });

    it('carries no host key for another destination type', () => {
      expect(build([environment('prod', 'daily')], S3).backup_known_hosts).to.deep.equal([]);
    });

    it('carries no host key when no environment on the server declares backups', () => {
      expect(build([environment('prod')], SFTP).backup_known_hosts).to.deep.equal([]);
    });

    it('carries no secret field: not the credentials, not the encryption flag, not the connection data', () => {
      const serialized = JSON.stringify(build([environment('prod', 'daily')], SFTP));

      expect(serialized).to.not.match(/password|secret|privateKey|encryption|bucket|203\.0\.113\.10/i);
    });
  });

  describe('runner vars', () => {
    const build = (environments: CoolifyEnvironmentTarget[]) =>
      buildPlaybookVars({ ...TARGET, environments });
    const accountOf = (identity: string): string =>
      `catalyst-runner-${createHash('sha256').update(identity).digest('hex').slice(0, 10)}`;

    it('lists only the identities that declare a runner, sorted, with repo URL, runner name and account', () => {
      const vars = build([
        environment('prod', undefined, 'alpha', true, 'Org/Alpha'),
        environment('qa'),
        environment('dev', undefined, 'alpha', true, 'Org/Alpha'),
      ]);

      expect(vars.runner_identities).to.deep.equal([
        {
          account: accountOf('alpha.dev'),
          identity: 'alpha.dev',
          name: 'alpha-dev',
          repo_url: 'https://github.com/Org/Alpha',
        },
        {
          account: accountOf('alpha.prod'),
          identity: 'alpha.prod',
          name: 'alpha-prod',
          repo_url: 'https://github.com/Org/Alpha',
        },
      ]);
    });

    it('lists the identities of the run without a runner as absent, sorted, with their account', () => {
      const vars = build([
        environment('qa'),
        environment('prod', undefined, 'alpha', true),
        environment('dev'),
      ]);

      expect(vars.runner_absent).to.deep.equal([
        { account: accountOf('alpha.dev'), identity: 'alpha.dev' },
        { account: accountOf('alpha.qa'), identity: 'alpha.qa' },
      ]);
      expect(vars.runner_identities.map((entry) => entry.identity)).to.deep.equal(['alpha.prod']);
    });

    it('derives an account name within the 32 characters Linux allows, also for the longest identity', () => {
      const identity = 'acme-business-partner-portal.prod';
      const vars = build([environment('prod', undefined, 'acme-business-partner-portal', true)]);

      expect(identity.length).to.be.greaterThan(32);
      expect(vars.runner_identities[0].account).to.equal(accountOf(identity));
      expect(vars.runner_identities[0].account).to.have.length(26);
    });

    it('declares no runner variable content for a server without environments', () => {
      expect(build([])).to.deep.include({ runner_absent: [], runner_identities: [] });
    });

    it('carries no secret: the registration token is not a playbook variable', () => {
      const serialized = JSON.stringify(build([environment('prod', undefined, 'alpha', true)]));

      expect(serialized).to.not.match(/token|secret|password/i);
    });
  });

  describe('runner role', () => {
    const runnerDir = (): string => join(resolveBundleDir(), 'roles', 'runner');
    const readTasks = (file: string): Array<Record<string, unknown>> =>
      parse(readFileSync(join(runnerDir(), 'tasks', file), 'utf8')) as Array<Record<string, unknown>>;
    const taskIn = (file: string, name: string): Record<string, unknown> => {
      const task = flattenTasks(readTasks(file)).find((candidate) => String(candidate.name).startsWith(name));
      if (task === undefined) {
        throw new Error(`task "${name}" not found in ${file}`);
      }

      return task;
    };

    it('runs after the backup role and carries the runner tag', () => {
      const site = parse(readFileSync(join(resolveBundleDir(), 'site.yml'), 'utf8')) as Array<{
        roles: Array<{ role: string; tags: string[] }>;
      }>;
      const roles = site[0].roles.map((role) => role.role);

      expect(roles.indexOf('runner')).to.equal(roles.indexOf('backup') + 1);
      expect(site[0].roles.find((role) => role.role === 'runner')!.tags).to.deep.equal(['runner']);
    });

    it('creates a per-identity system account with a locked password, no sudo and no group at all', () => {
      const user = taskIn('identity.yml', 'Create the runner account')['ansible.builtin.user'] as Record<string, unknown>;

      expect(user).to.include({ append: false, groups: '', password_lock: true, system: true });
      expect(user.name).to.equal('{{ runner.account }}');
      expect(user.shell).to.equal('/usr/sbin/nologin');
      const everything = ['main.yml', 'identity.yml', 'absent.yml'].map((file) => JSON.stringify(readTasks(file))).join('');
      expect(everything).to.not.match(/docker|sudoers|NOPASSWD/);
    });

    it('keeps the identity directory private to its account', () => {
      const directory = taskIn('identity.yml', 'Create the runner directory')['ansible.builtin.file'] as Record<string, unknown>;

      expect(directory).to.include({ mode: '0700', owner: '{{ runner.account }}', state: 'directory' });
      expect(directory.path).to.equal('/opt/catalyst-runner/{{ runner.identity }}');
    });

    it('installs the pinned tarball with the checksum of the host architecture, in a normal run only', () => {
      const download = taskIn('identity.yml', 'Download the pinned runner release');
      const get = download['ansible.builtin.get_url'] as Record<string, string>;

      expect(get.url).to.include('/actions/runner/releases/download/v{{ actions_runner_version }}/');
      expect(get.url).to.include('actions-runner-linux-{{ runner_arch }}-{{ actions_runner_version }}.tar.gz');
      expect(get.checksum).to.equal('sha256:{{ actions_runner_sha256[runner_arch] }}');
      expect(String(download.when)).to.include('not ansible_check_mode');
      expect(JSON.stringify(taskIn('main.yml', 'Map the package architecture'))).to.include("'amd64': 'x64'");
    });

    it('never downloads, unpacks or registers in check mode: it reports the missing piece as drift', () => {
      for (const name of ['Download the pinned runner release', 'Unpack the runner', 'Place the runner service script']) {
        expect(String(taskIn('identity.yml', name).when), name).to.include('not ansible_check_mode');
      }

      expect(String(taskIn('identity.yml', 'Register the runner of').when)).to.include('not ansible_check_mode');
      for (const name of ['Report a runner that is not installed', 'Report a runner that is not registered']) {
        const report = taskIn('identity.yml', name);

        expect(report.changed_when, name).to.equal(true);
        expect(String(report.when), name).to.include('ansible_check_mode');
      }
    });

    it('registers only when the local .runner file is absent', () => {
      const block = taskIn('identity.yml', 'Register the runner of');

      expect(String(block.when)).to.include('not runner_registered.stat.exists');
    });

    // The runner tree is owned by the runner account, which any job on the runner controls: it can
    // plant symlinks there. Root writing or reading through such a path would let a job overwrite or
    // read any file on the server, so inside the tree only the runner account touches files.
    it('never lets root write or read a file inside the runner-owned tree', () => {
      const fileModules = [
        'ansible.builtin.unarchive',
        'ansible.builtin.copy',
        'ansible.builtin.template',
        'ansible.builtin.get_url',
        'ansible.builtin.lineinfile',
        'ansible.builtin.blockinfile',
        'ansible.builtin.replace',
      ];
      const offenders: string[] = [];

      for (const file of ['identity.yml', 'absent.yml']) {
        for (const task of flattenTasks(readTasks(file))) {
          const module = fileModules.find((name) => name in task);
          if (module && JSON.stringify(task[module]).includes('/opt/catalyst-runner/{{')) {
            offenders.push(`${file}: ${String(task.name)}`);
          }
        }
      }

      expect(offenders).to.deep.equal([]);
    });

    it('unpacks the runner and places its service script as the runner account', () => {
      for (const name of ['Unpack the runner', 'Place the runner service script']) {
        const command = taskIn('identity.yml', name)['ansible.builtin.command'] as { argv: string[]; creates: string };
        const setpriv = command.argv.indexOf('setpriv');

        expect(command.argv.slice(0, 2), name).to.deep.equal(['env', '-i']);
        expect(setpriv, name).to.be.greaterThan(1);
        expect(command.argv.slice(setpriv), name).to.include.members([
          '--reuid={{ runner.account }}',
          '--regid={{ runner.account }}',
          '--init-groups',
          '--',
        ]);
        expect(command.creates, name).to.match(/^\/opt\/catalyst-runner\/\{\{ runner\.identity \}\}\//);
      }

      const unpack = (taskIn('identity.yml', 'Unpack the runner')['ansible.builtin.command'] as { argv: string[] }).argv;
      expect(unpack).to.include('tar');
      expect(unpack).to.include('/var/cache/catalyst-actions-runner-{{ actions_runner_version }}-{{ runner_arch }}.tar.gz');
      // The release's `./` entry is 0755: without this flag tar widens the 0700 directory, and the
      // next run reports the directory task as changed (measured on a real server).
      expect(unpack).to.include('--no-overwrite-dir');
    });

    // A process of the runner account can read the environment of any other process of that account
    // (/proc/<pid>/environ), and the playbook run holds every secret of the run in its environment.
    it('starts every command of the runner account from an empty environment', () => {
      const offenders: string[] = [];

      for (const task of flattenTasks(readTasks('identity.yml'))) {
        const shell = task['ansible.builtin.shell'];
        const command = task['ansible.builtin.command'] as undefined | { argv?: string[] };
        // Jinja expressions are removed first: their `| quote` filter is not a shell pipe.
        const shellCommand = typeof shell === 'string' ? shell.replaceAll(/\{\{.*?\}\}/g, 'JINJA') : '';
        if (shellCommand.includes('setpriv') && !/env -i [^|;&]*setpriv/.test(shellCommand)) {
          offenders.push(String(task.name));
        }

        if (command?.argv?.includes('setpriv') && (command.argv[0] !== 'env' || command.argv[1] !== '-i')) {
          offenders.push(String(task.name));
        }
      }

      expect(offenders).to.deep.equal([]);
    });

    it('delivers the registration token on the standard input of the runner account, never through argv or a lookup', () => {
      const register = taskIn('identity.yml', 'Run the runner registration');
      const command = String(register['ansible.builtin.shell']);

      expect(register.no_log).to.equal(true);
      expect(register).to.not.have.property('environment');
      // printf is a builtin of sh: the token is in no argument list, and `env -i` starts the account's
      // process without the run's environment, so the token reaches it only through the pipe.
      expect(command).to.match(/^printf '%s\\n' "\$CATALYST_RUNNER_TOKEN" \| env -i /);
      expect(command).to.include('IFS= read -r ACTIONS_RUNNER_INPUT_TOKEN');
      expect(command).to.include('export ACTIONS_RUNNER_INPUT_TOKEN');
      expect(command).to.not.match(/--token/);
      expect(command.match(/CATALYST_RUNNER_TOKEN/g)).to.have.length(1);
      expect(command).to.include('setpriv --reuid=');
      expect(command).to.include('--name {{ runner.name | quote }} --labels {{ runner.name | quote }}');
      expect(command).to.include('--replace');
      expect(command).to.not.include('--disableupdate');
      expect(JSON.stringify(readTasks('identity.yml'))).to.not.include("lookup('env'");
    });

    it('fails with the environment and every possible cause when the registration fails', () => {
      const fail = taskIn('identity.yml', 'Report the failed runner registration')['ansible.builtin.fail'] as Record<string, string>;
      const block = taskIn('identity.yml', 'Register the runner of');

      expect(block.rescue).to.be.an('array').with.length(1);
      expect(fail.msg).to.include("runner.identity.split('.')[1]");
      expect(fail.msg).to.match(/registration token expired or is invalid/);
      expect(fail.msg).to.match(/outbound HTTPS/);
      expect(fail.msg).to.match(/project\.repo/);
      expect(fail.msg).to.not.match(/Run catalyst provision --env [^.]* again\.\s*$/);
    });

    it('starts the service only once a .runner file exists', () => {
      const service = taskIn('identity.yml', 'Enable and start the runner service');
      const systemd = service['ansible.builtin.systemd'] as Record<string, unknown>;

      expect(systemd).to.include({ enabled: true, state: 'started' });
      expect(String(service.when)).to.include('runner_configured.stat.exists');
    });

    it('hardens the unit and sets the account per instance through a drop-in', () => {
      const unit = String(
        (taskIn('main.yml', 'Install the runner service template')['ansible.builtin.copy'] as Record<string, string>).content,
      );
      const dropin = String(
        (taskIn('identity.yml', 'Set the account of the runner service')['ansible.builtin.copy'] as Record<string, string>).content,
      );

      for (const line of ['NoNewPrivileges=yes', 'ProtectSystem=full', 'PrivateTmp=yes', 'Restart=always', 'KillMode=process']) {
        expect(unit).to.include(line);
      }

      expect(unit).to.include('ExecStart=/opt/catalyst-runner/%i/runsvc.sh');
      expect(unit).to.not.match(/^User=/m);
      expect(dropin).to.include('User={{ runner.account }}');
    });

    it('removes the service, drop-in, directory and account of an identity that no longer declares a runner', () => {
      const stop = taskIn('absent.yml', 'Stop and disable the runner service')['ansible.builtin.systemd'] as Record<string, unknown>;
      const directory = taskIn('absent.yml', 'Remove the runner directory')['ansible.builtin.file'] as Record<string, unknown>;
      const dropin = taskIn('absent.yml', 'Remove the runner service drop-in')['ansible.builtin.file'] as Record<string, unknown>;
      const user = taskIn('absent.yml', 'Remove the runner account')['ansible.builtin.user'] as Record<string, unknown>;

      expect(stop).to.include({ enabled: false, state: 'stopped' });
      expect(directory).to.include({ path: '/opt/catalyst-runner/{{ absent.identity }}', state: 'absent' });
      expect(dropin.state).to.equal('absent');
      expect(user).to.include({ name: '{{ absent.account }}', state: 'absent' });
    });

    it('loops only over the identities of the run, in both directions', () => {
      const declared = taskIn('main.yml', 'Set up the runner of each declared identity');
      const removed = taskIn('main.yml', 'Remove the runner of each identity');

      expect(declared.loop).to.equal('{{ runner_identities }}');
      expect(removed.loop).to.equal('{{ runner_absent }}');
    });

    it('reads the host architecture only when a runner is declared, so other servers never fail on it', () => {
      expect(String(taskIn('main.yml', 'Read the package architecture of the runner').when)).to.include(
        'runner_identities | length > 0',
      );
    });
  });

  describe('runner pins', () => {
    it('pins the actions/runner release with the published checksum of each architecture', () => {
      const values = pins();

      expect(values.actions_runner_version).to.equal('2.338.2');
      expect(values.actions_runner_sha256).to.deep.equal({
        arm64: '670adb2f268fe21dcbb58b3db0e0aa9d5b3bddfe2c651481336e561ff86de945',
        x64: 'baebf204307bac6193480852732f0aba2ae97b6c5597c244f4d5558390147c40',
      });
    });
  });

  describe('backup role', () => {
    it('runs after the deploy role and carries the backup tag', () => {
      const site = parse(readFileSync(join(resolveBundleDir(), 'site.yml'), 'utf8')) as Array<{
        roles: Array<{ role: string; tags: string[] }>;
      }>;
      const roles = site[0].roles.map((role) => role.role);

      expect(roles.indexOf('backup')).to.equal(roles.indexOf('deploy') + 1);
      expect(site[0].roles.find((role) => role.role === 'backup')!.tags).to.deep.equal(['backup']);
    });

    it('pins rclone with a checksum per architecture', () => {
      const values = pins();

      expect(values.rclone_version).to.equal('1.75.2');
      expect(values.rclone_sha256).to.deep.equal({
        amd64: 'efbfe852181f7191eb3c9043ed1ab49c9b2d0ba045c61c926a5da111c939ec5c',
        arm64: 'b8ba161d5c837206fad79ff1aabf0a81aa02a5fb164cdbc0ff5db4160aecd278',
      });
    });

    it('pins the GNU tar helper image by index digest in the script, the only place that holds it', () => {
      const script = readFileSync(join(backupDir(), 'files', 'catalyst-backup'), 'utf8');

      expect(script).to.match(/^helper_image='debian:trixie-\d{8}-slim@sha256:[\da-f]{64}'$/m);
      expect(pins()).to.not.have.property('backup_helper_image');
    });

    it('installs rclone from the pinned release with the checksum of the host architecture', () => {
      const download = backupTask('Download the pinned rclone package')['ansible.builtin.get_url'] as Record<string, string>;
      const install = backupTask('Install the pinned rclone package')['ansible.builtin.apt'] as Record<string, string>;

      expect(download.url).to.include('github.com/rclone/rclone/releases/download/v{{ rclone_version }}/');
      expect(download.url).to.include('linux-{{ backup_deb_arch }}.deb');
      expect(download.checksum).to.equal('sha256:{{ rclone_sha256[backup_deb_arch] }}');
      expect(install.deb).to.equal(download.dest);
    });

    it('never downloads or installs the rclone package in check mode: it reports the pinned version as drift instead', () => {
      const read = backupTask('Read the installed rclone package');
      const report = backupTask('Report an rclone package that differs from the pinned version');

      expect(backupTask('Download the pinned rclone package').when).to.equal('not ansible_check_mode');
      expect(backupTask('Install the pinned rclone package').when).to.equal('not ansible_check_mode');
      expect(read.check_mode).to.equal(false);
      expect(read.changed_when).to.equal(false);
      expect(report.when).to.equal('ansible_check_mode and not backup_rclone_current');
      expect(report.changed_when).to.equal(true);
    });

    it('enables a timer in check mode only when its unit already exists', () => {
      const enable = backupTask('Enable and start the backup timers');

      expect(enable.loop).to.equal('{{ backup_timer_files.results }}');
      expect(enable.when).to.equal('not ansible_check_mode or not item.changed');
      expect((enable['ansible.builtin.systemd'] as Record<string, string>).name).to.equal(
        'catalyst-backup-{{ item.item.identity }}.timer',
      );
    });

    it('installs the script as root, 0755, from the role files', () => {
      const script = backupTask('Install the backup script')['ansible.builtin.copy'] as Record<string, unknown>;

      expect(script).to.deep.include({
        dest: '/usr/local/lib/catalyst/catalyst-backup',
        group: 'root',
        mode: '0755',
        owner: 'root',
        src: 'catalyst-backup',
      });
      expect(existsSync(join(backupDir(), 'files', 'catalyst-backup'))).to.equal(true);
    });

    it('keeps the configuration and state directories at 0700 root', () => {
      const directories = backupTask('Create the backup directories')['ansible.builtin.file'] as Record<string, unknown>;
      const loop = backupTask('Create the backup directories').loop as string[];

      expect(directories).to.deep.include({ group: 'root', mode: '0700', owner: 'root', state: 'directory' });
      expect(loop).to.have.members(['/etc/catalyst/backup', '/var/lib/catalyst-backup']);
    });

    it('defines a oneshot service template that logs under the script name', () => {
      const unit = backupTask('Install the backup service template')['ansible.builtin.copy'] as Record<string, string>;

      expect(unit.dest).to.equal('/etc/systemd/system/catalyst-backup@.service');
      expect(unit.content).to.include('Type=oneshot');
      expect(unit.content).to.include('ExecStart=/usr/local/lib/catalyst/catalyst-backup run %i');
      expect(unit.content).to.include('SyslogIdentifier=catalyst-backup');
      expect(unit.content).to.not.include('%I');
    });

    it('validates every schedule with systemd-analyze, in check mode too, before any timer is written', () => {
      const names = backupTasks().map((task) => task.name);
      const check = backupTask('Validate the backup schedules');
      const fail = backupTask('Reject an invalid backup schedule');

      expect(check['ansible.builtin.command']).to.deep.equal({
        argv: ['systemd-analyze', 'calendar', '--', '{{ item.schedule }}'],
      });
      expect(check.check_mode).to.equal(false);
      expect(check.changed_when).to.equal(false);
      expect(names.indexOf('Validate the backup schedules')).to.be.lessThan(names.indexOf('Write the backup timers'));
      expect(names.indexOf('Reject an invalid backup schedule')).to.be.lessThan(names.indexOf('Write the backup timers'));
      expect(String(fail['ansible.builtin.fail'] && (fail['ansible.builtin.fail'] as Record<string, string>).msg)).to.include(
        'is not valid',
      );
    });

    it('writes one timer per schedule that runs the instance of its identity', () => {
      const timer = backupTask('Write the backup timers');
      const copy = timer['ansible.builtin.copy'] as Record<string, string>;

      expect(timer.loop).to.equal('{{ backup_schedules }}');
      expect(copy.dest).to.equal('/etc/systemd/system/catalyst-backup-{{ item.identity }}.timer');
      expect(copy.content).to.include('OnCalendar={{ item.schedule }}');
      expect(copy.content).to.include('Unit=catalyst-backup@{{ item.identity }}.service');
      expect(copy.content).to.include('WantedBy=timers.target');
    });

    it('writes the declared sftp host key exactly, as root-only public data', () => {
      const hosts = backupTask('Write the sftp host keys');
      const copy = hosts['ansible.builtin.copy'] as Record<string, string>;

      expect(hosts.loop).to.equal('{{ backup_known_hosts }}');
      expect(copy).to.deep.include({
        dest: '/etc/catalyst/backup/{{ item.project }}.known_hosts',
        group: 'root',
        mode: '0600',
        owner: 'root',
      });
      expect(copy.content).to.equal('{{ item.line }}\n');
    });

    it('removes the timers of the unscheduled identities and tolerates a missing unit', () => {
      const names = backupTasks().map((task) => String(task.name));
      const stop = backupTask('Stop the timers of the unscheduled identities');
      const remove = backupTask('Remove the timer files of the unscheduled identities');

      expect(names).to.include('Look for the timers of the unscheduled identities');
      expect(stop.when).to.equal('item.stat.exists');
      expect(stop['ansible.builtin.systemd']).to.deep.include({ enabled: false, state: 'stopped' });
      expect((remove['ansible.builtin.file'] as Record<string, string>).state).to.equal('absent');
    });

    it('never removes a timer it was not given: no wildcard, only the listed identities', () => {
      expect(JSON.stringify(backupTasks())).to.not.match(/catalyst-backup-\*|\*\.timer/);
    });

    it('keeps the script valid POSIX sh and passing its harness', () => {
      const script = join(backupDir(), 'files', 'catalyst-backup');
      const syntax = spawnSync('sh', ['-n', script], { encoding: 'utf8' });
      const harness = spawnSync('sh', [join(backupDir(), 'tests', 'catalyst-backup.test.sh')], {
        encoding: 'utf8',
      });

      expect(syntax.status, syntax.stderr).to.equal(0);
      expect(harness.status, harness.stdout + harness.stderr).to.equal(0);
      expect(harness.stdout).to.include('all checks passed');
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
