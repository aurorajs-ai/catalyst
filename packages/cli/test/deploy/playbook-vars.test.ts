/* eslint-disable camelcase -- Ansible variable names are snake_case */
import { expect } from 'chai';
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
  });

  describe('Coolify host server port', () => {
    function tasksOf(...parts: string[]): Array<Record<string, unknown>> {
      const file = join(resolveBundleDir(), 'roles', 'coolify', 'tasks', ...parts);
      return parse(readFileSync(file, 'utf8')) as Array<Record<string, unknown>>;
    }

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
      const names = tasksOf('main.yml').map((task) => task.name);

      expect(names).to.include('Fail when Coolify has no host server row');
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
