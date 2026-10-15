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

describe('playbook vars', () => {
  describe('buildPlaybookVars', () => {
    it('maps the declarations to the playbook variables, and nothing else', () => {
      expect(buildPlaybookVars(TARGET)).to.deep.equal({
        automatic_reboot: '04:00',
        coolify_admin_email: 'ops@avvale.com',
        coolify_admin_username: 'admin',
        coolify_version: '4.4.6',
        docker_address_pool: '172.30.0.0/16',
        ssh_port: 2222,
      });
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
});
