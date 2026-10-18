import { expect } from 'chai';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { loadConfig } from '../../src/deploy/domain/config.js';

describe('loadConfig', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'aurora-test-'));
  });

  afterEach(() => {
    rmSync(tempDir, { force: true, recursive: true });
  });

  function writeYaml(content: string): string {
    const filePath = join(tempDir, 'aurora.yaml');
    writeFileSync(filePath, content, 'utf8');
    return filePath;
  }

  it('loads single-environment config with back and front', () => {
    const path = writeYaml(`
project:
  name: test-project
  email: test@test.com
  repo: org/repo
server:
  host: 1.2.3.4
  plan: Default
environments:
  prod:
    back:
      domain: api.test.com
      dns_zone: test.com
      database:
        type: postgresql
        name: test_db
        user: test_user
    front:
      domain: app.test.com
      dns_zone: test.com
`);

    const config = loadConfig(path);

    expect(config.environments.size).to.equal(1);
    expect(config.environments.has('prod')).to.equal(true);

    const env = config.environments.get('prod')!;
    expect(env.back?.domain).to.equal('api.test.com');
    expect(env.back?.database?.type).to.equal('postgresql');
    expect(env.front?.domain).to.equal('app.test.com');
    expect(env.server.host).to.equal('1.2.3.4');
  });

  it('loads multi-environment config', () => {
    const path = writeYaml(`
project:
  name: test-project
  email: test@test.com
  repo: org/repo
server:
  host: 1.2.3.4
  plan: Default
environments:
  dev:
    back:
      domain: dev-api.test.com
      dns_zone: test.com
      database:
        type: postgresql
        name: dev_db
        user: dev_user
    front:
      domain: dev-app.test.com
      dns_zone: test.com
  prod:
    server:
      host: 10.0.0.1
      plan: Premium
    back:
      domain: api.test.com
      dns_zone: test.com
      database:
        type: postgresql
        name: prod_db
        user: prod_user
`);

    const config = loadConfig(path);

    expect(config.environments.size).to.equal(2);

    const dev = config.environments.get('dev')!;
    expect(dev.server.host).to.equal('1.2.3.4');
    expect(dev.back?.domain).to.equal('dev-api.test.com');
    expect(dev.front?.domain).to.equal('dev-app.test.com');

    const prod = config.environments.get('prod')!;
    expect(prod.server.host).to.equal('10.0.0.1');
    expect(prod.back?.domain).to.equal('api.test.com');
    expect(prod.front).to.be.undefined;
  });

  it('defaults source to main when not specified', () => {
    const path = writeYaml(`
project:
  name: test-project
  email: test@test.com
  repo: org/repo
server:
  host: 1.2.3.4
  plan: Default
environments:
  prod:
    back:
      domain: api.test.com
      dns_zone: test.com
`);

    const config = loadConfig(path);
    const env = config.environments.get('prod')!;
    expect(env.source).to.equal('main');
  });

  it('parses custom source value', () => {
    const path = writeYaml(`
project:
  name: test-project
  email: test@test.com
  repo: org/repo
server:
  host: 1.2.3.4
  plan: Default
environments:
  dev:
    source: develop
    back:
      domain: dev-api.test.com
      dns_zone: test.com
  prod:
    source: qa
    back:
      domain: api.test.com
      dns_zone: test.com
`);

    const config = loadConfig(path);
    expect(config.environments.get('dev')!.source).to.equal('develop');
    expect(config.environments.get('prod')!.source).to.equal('qa');
  });

  it('throws when environments block is missing', () => {
    const path = writeYaml(`
project:
  name: test-project
  email: test@test.com
  repo: org/repo
server:
  host: 1.2.3.4
  plan: Default
back:
  domain: api.test.com
  dns_zone: test.com
`);

    expect(() => loadConfig(path)).to.throw(
      '"environments" block is required',
    );
  });

  it('throws when config file is missing', () => {
    expect(() => loadConfig('/nonexistent/aurora.yaml')).to.throw(
      'Config file not found',
    );
  });

  it('defaults dns_record_type to A', () => {
    const path = writeYaml(`
project:
  name: test-project
  email: test@test.com
  repo: org/repo
server:
  host: 1.2.3.4
  plan: Default
environments:
  prod:
    back:
      domain: api.test.com
      dns_zone: test.com
      database:
        type: postgresql
        name: test_db
        user: test_user
`);

    const config = loadConfig(path);
    const env = config.environments.get('prod')!;
    expect(env.back?.dnsRecordType).to.equal('A');
  });

  it('parses deployment.dns.provider and back.redis per environment', () => {
    const path = writeYaml(`
project:
  name: test-project
  repo: org/repo
deployment:
  provider: coolify
  dns:
    provider: ionos
server:
  host: 1.2.3.4
  plan: Default
environments:
  dev:
    back:
      redis: true
  prod:
    back:
      redis: false
      domain: api.test.com
      dns_zone: test.com
`);

    const config = loadConfig(path);

    expect(config.deployment?.dns?.provider).to.equal('ionos');
    expect(config.environments.get('dev')!.back?.redis).to.equal(true);
    expect(config.environments.get('prod')!.back?.redis).to.equal(false);
  });

  it('loads a file without deployment.dns, back.redis or domains', () => {
    const path = writeYaml(`
project:
  name: test-project
  repo: org/repo
deployment:
  provider: coolify
server:
  host: 1.2.3.4
  plan: Default
environments:
  prod:
    back: {}
    front: {}
`);

    const config = loadConfig(path);
    const env = config.environments.get('prod')!;

    expect(config.deployment?.dns).to.equal(undefined);
    expect(env.back?.redis).to.equal(undefined);
    expect(env.back?.domain).to.equal(undefined);
    expect(env.front?.dnsZone).to.equal(undefined);
  });

  it('parses sheets section correctly', () => {
    const path = writeYaml(`
project:
  name: test-project
  email: test@test.com
  repo: org/repo
server:
  host: 1.2.3.4
  plan: Default
environments:
  prod:
    back:
      domain: api.test.com
      dns_zone: test.com
sheets:
  bounded_contexts:
    iam:
      spreadsheet_id: "abc123"
      description: "Identity and Access Management"
    common:
      spreadsheet_id: "def456"
`);

    const config = loadConfig(path);
    expect(config.sheets).to.exist;
    expect(config.sheets!.boundedContexts).to.have.property('iam');
    expect(config.sheets!.boundedContexts.iam.spreadsheetId).to.equal('abc123');
    expect(config.sheets!.boundedContexts.iam.description).to.equal(
      'Identity and Access Management',
    );
    expect(config.sheets!.boundedContexts.common.spreadsheetId).to.equal(
      'def456',
    );
    expect(config.sheets!.boundedContexts.common.description).to.be.undefined;
  });

  it('returns no sheets when section is missing', () => {
    const path = writeYaml(`
project:
  name: test-project
  email: test@test.com
  repo: org/repo
server:
  host: 1.2.3.4
  plan: Default
environments:
  prod:
    back:
      domain: api.test.com
      dns_zone: test.com
`);

    const config = loadConfig(path);
    expect(config.sheets).to.be.undefined;
  });

  it('parses dir, dot_env_enc, and env_configuration fields', () => {
    const path = writeYaml(`
project:
  name: test-project
  email: test@test.com
  repo: org/repo
server:
  host: 1.2.3.4
  plan: Default
environments:
  prod:
    back:
      dir: api
      domain: api.test.com
      dns_zone: test.com
      dot_env_enc: ".env.custom.enc"
      database:
        type: postgresql
        name: test_db
        user: test_user
    front:
      dir: web
      domain: app.test.com
      dns_zone: test.com
      env_configuration: production
`);

    const config = loadConfig(path);
    const env = config.environments.get('prod')!;
    expect(env.back?.dir).to.equal('api');
    expect(env.back?.dotEnvEnc).to.equal('.env.custom.enc');
    expect(env.front?.dir).to.equal('web');
    expect(env.front?.envConfiguration).to.equal('production');
  });

  describe('deployment declaration', () => {
    const baseYaml = `
project:
  name: test-project
  repo: org/repo
`;

    it('parses the deployment section into typed camelCase fields', () => {
      const path = writeYaml(`${baseYaml}
deployment:
  provider: coolify
  host:
    automatic_reboot: "04:00"
    docker_address_pool: 172.30.0.0/16
  coolify:
    version: "4.4.6"
    admin:
      username: admin
      email: ops@example.com
server:
  host: 1.2.3.4
environments:
  prod: {}
`);

      const { deployment } = loadConfig(path);

      expect(deployment?.provider).to.equal('coolify');
      expect(deployment?.host?.automaticReboot).to.equal('04:00');
      expect(deployment?.host?.dockerAddressPool).to.equal('172.30.0.0/16');
      expect(deployment?.coolify?.version).to.equal('4.4.6');
      expect(deployment?.coolify?.admin?.username).to.equal('admin');
      expect(deployment?.coolify?.admin?.email).to.equal('ops@example.com');
    });

    it('keeps automatic_reboot: false as the boolean false', () => {
      const path = writeYaml(`${baseYaml}
deployment:
  provider: coolify
  host:
    automatic_reboot: false
server:
  host: 1.2.3.4
environments:
  prod: {}
`);

      expect(loadConfig(path).deployment?.host?.automaticReboot).to.equal(
        false,
      );
    });

    it('parses server.ssh at the root and per environment', () => {
      const path = writeYaml(`${baseYaml}
server:
  host: 1.2.3.4
  ssh:
    user: root
    private_key: ~/.ssh/project.pem
    port: 2222
environments:
  dev: {}
  prod:
    server:
      host: 5.6.7.8
      ssh:
        user: azureuser
        private_key: ~/.ssh/prod.pem
`);

      const config = loadConfig(path);

      expect(config.server.ssh).to.deep.equal({
        port: 2222,
        privateKey: '~/.ssh/project.pem',
        user: 'root',
      });
      expect(config.environments.get('dev')!.server.ssh?.user).to.equal('root');
      expect(config.environments.get('prod')!.server.ssh).to.deep.equal({
        port: undefined,
        privateKey: '~/.ssh/prod.pem',
        user: 'azureuser',
      });
    });

    const withBackups = (destination: string, environments = '  prod: {}') =>
      writeYaml(`${baseYaml}
deployment:
  provider: coolify
  backups:
    destination:
${destination}
server:
  host: 1.2.3.4
environments:
${environments}
`);

    describe('backups', () => {
      it('parses every field of the five destination types into camelCase', () => {
        const cases: Array<[string, Record<string, unknown>]> = [
          [
            `      type: s3
      endpoint: https://s3.example.com
      bucket: copies
      region: eu-west-1
      path: shop`,
            { bucket: 'copies', endpoint: 'https://s3.example.com', path: 'shop', region: 'eu-west-1', type: 's3' },
          ],
          [
            `      type: azure
      account: acct
      container: copies
      path: shop`,
            { account: 'acct', container: 'copies', path: 'shop', type: 'azure' },
          ],
          [
            `      type: gcs
      bucket: copies
      path: shop`,
            { bucket: 'copies', path: 'shop', type: 'gcs' },
          ],
          [
            `      type: sftp
      host: backups.example.com
      port: 2222
      user: shop
      host_key: "[backups.example.com]:2222 ssh-ed25519 AAAAC3Nz"
      path: /copies
      encryption: true`,
            {
              encryption: true,
              host: 'backups.example.com',
              hostKey: '[backups.example.com]:2222 ssh-ed25519 AAAAC3Nz',
              path: '/copies',
              port: 2222,
              type: 'sftp',
              user: 'shop',
            },
          ],
          [
            `      type: ftps
      host: ftp.example.com
      port: 21
      user: shop
      path: /copies
      encryption: false`,
            { encryption: false, host: 'ftp.example.com', path: '/copies', port: 21, type: 'ftps', user: 'shop' },
          ],
        ];

        for (const [yaml, expected] of cases) {
          const destination = loadConfig(withBackups(yaml)).deployment?.backups?.destination;

          expect(destination, String(expected.type)).to.deep.include(expected);
        }
      });

      it('parses the schedule and retention_days of an environment', () => {
        const path = withBackups(
          '      type: gcs',
          `  prod:
    backups:
      schedule: "*-*-* 03:00:00"
      retention_days: 30
  dev: {}`,
        );

        const config = loadConfig(path);

        expect(config.environments.get('prod')!.backups).to.deep.equal({
          retentionDays: 30,
          schedule: '*-*-* 03:00:00',
        });
        expect(config.environments.get('dev')!.backups).to.equal(undefined);
      });

      it('keeps a declared but empty backups block, so the resolver can name what is missing', () => {
        const config = loadConfig(withBackups('      type: gcs', '  prod:\n    backups:'));

        expect(config.environments.get('prod')!.backups).to.deep.equal({
          retentionDays: undefined,
          schedule: undefined,
        });
      });

      it('loads a file without any backups declaration', () => {
        const path = writeYaml(`${baseYaml}
deployment:
  provider: coolify
server:
  host: 1.2.3.4
environments:
  prod: {}
`);

        const config = loadConfig(path);

        expect(config.deployment?.backups).to.equal(undefined);
        expect(config.environments.get('prod')!.backups).to.equal(undefined);
      });
    });

    it('loads a file without deployment or server.ssh', () => {
      const path = writeYaml(`${baseYaml}
server:
  host: 1.2.3.4
  plan: Default
environments:
  prod: {}
`);

      const config = loadConfig(path);

      expect(config.deployment).to.equal(undefined);
      expect(config.server.ssh).to.equal(undefined);
    });
  });
});
