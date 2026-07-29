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
});
