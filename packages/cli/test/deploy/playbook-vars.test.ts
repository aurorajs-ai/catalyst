import { expect } from 'chai';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import type { CoolifyServerTarget } from '../../src/deploy/domain/deployment-resolver.js';

import {
  buildPlaybookVars,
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

describe('playbook vars', () => {
  describe('buildPlaybookVars', () => {
    it('maps the declarations to the playbook variables, and nothing else', () => {
      expect(buildPlaybookVars(TARGET)).to.deep.equal({
        automatic_reboot: '04:00',
        coolify_admin_email: 'ops@avvale.com',
        coolify_admin_username: 'admin',
        coolify_version: '4.4.6',
        docker_address_pool: '172.30.0.0/16',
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

  describe('resolveBundleDir', () => {
    it('points at the shipped bundle under the package root', () => {
      const bundleDir = resolveBundleDir();

      expect(bundleDir.endsWith(join('ansible', 'coolify-server'))).to.equal(true);
      expect(existsSync(join(bundleDir, 'site.yml'))).to.equal(true);
      expect(existsSync(join(bundleDir, 'requirements.txt'))).to.equal(true);
      expect(existsSync(join(bundleDir, 'requirements.yml'))).to.equal(true);
    });
  });
});
