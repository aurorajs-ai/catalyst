import { expect } from 'chai';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { DeploymentPlan } from '../../src/deploy/domain/model.js';

import { resolvePlanFiles } from '../../src/deploy/domain/plan-resolver.js';

function makeBasePlan(
  dir: string,
  overrides: Partial<DeploymentPlan> = {},
): DeploymentPlan {
  return {
    dir,
    dnsRecordType: 'A',
    dnsZone: 'test.com',
    domain: 'api.test.com',
    environment: 'prod',
    ftpLogin: 'test-project',
    ftpPassword: 'ftp123',
    pleskSshUser: 'root',
    project: { email: 'test@test.com', name: 'test-project', repo: 'org/repo' },
    secretPrefix: 'PROD_BACK_',
    server: { host: '1.2.3.4', plan: 'Default' },
    skipCicd: false,
    skipDns: false,
    skipHosting: false,
    skipSsh: false,
    startupFile: 'dist/src/main.js',
    target: 'back',
    ...overrides,
  };
}

describe('plan-resolver', () => {
  let tempDir: string;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'aurora-resolver-'));
  });

  afterEach(() => {
    rmSync(tempDir, { force: true, recursive: true });
    delete process.env.SOPS_AGE_SECRET_KEY;
  });

  it('generates OAuth keys when they do not exist', () => {
    const plan = makeBasePlan(tempDir);
    const { keysGenerated } = resolvePlanFiles(plan);

    expect(keysGenerated).to.equal(true);
    expect(existsSync(join(tempDir, 'oauth-private.key'))).to.equal(true);
    expect(existsSync(join(tempDir, 'oauth-public.key'))).to.equal(true);
    expect(plan.oauthPrivateKey).to.contain('BEGIN RSA PRIVATE KEY');
    expect(plan.oauthPublicKey).to.contain('BEGIN RSA PUBLIC KEY');
  });

  it('reads existing OAuth keys without regenerating', () => {
    writeFileSync(join(tempDir, 'oauth-private.key'), 'EXISTING_PRIVATE');
    writeFileSync(join(tempDir, 'oauth-public.key'), 'EXISTING_PUBLIC');

    const plan = makeBasePlan(tempDir);
    const { keysGenerated } = resolvePlanFiles(plan);

    expect(keysGenerated).to.equal(false);
    expect(plan.oauthPrivateKey).to.equal('EXISTING_PRIVATE');
    expect(plan.oauthPublicKey).to.equal('EXISTING_PUBLIC');
  });

  it('reads encrypted .env file when it exists', () => {
    const plan = makeBasePlan(tempDir, { dotEnvEnc: '.env.prod.enc' });
    writeFileSync(join(tempDir, '.env.prod.enc'), 'ENCRYPTED_CONTENT');

    resolvePlanFiles(plan);

    expect(plan.dotEnv).to.equal('ENCRYPTED_CONTENT');
  });

  it('warns when encrypted .env file is missing', () => {
    const plan = makeBasePlan(tempDir, { dotEnvEnc: '.env.prod.enc' });
    const { warnings } = resolvePlanFiles(plan);

    expect(plan.dotEnv).to.be.undefined;
    expect(warnings).to.have.length.greaterThan(0);
    expect(
      warnings.some((w) => w.includes('Encrypted .env not found')),
    ).to.equal(true);
  });

  it('reads SOPS_AGE_SECRET_KEY from environment', () => {
    process.env.SOPS_AGE_SECRET_KEY = 'AGE-SECRET-KEY-TEST';
    const plan = makeBasePlan(tempDir);
    resolvePlanFiles(plan);

    expect(plan.sopsAgeKey).to.equal('AGE-SECRET-KEY-TEST');
  });

  it('warns when SOPS_AGE_SECRET_KEY is not set', () => {
    const plan = makeBasePlan(tempDir);
    const { warnings } = resolvePlanFiles(plan);

    expect(warnings.some((w) => w.includes('SOPS_AGE_SECRET_KEY'))).to.equal(
      true,
    );
  });

  it('skips resolution when skipCicd is true', () => {
    const plan = makeBasePlan(tempDir, { skipCicd: true });
    const { keysGenerated, warnings } = resolvePlanFiles(plan);

    expect(keysGenerated).to.equal(false);
    expect(warnings).to.have.length(0);
    expect(plan.oauthPrivateKey).to.be.undefined;
  });

  it('skips back-specific resolution for front targets', () => {
    const plan = makeBasePlan(tempDir, { target: 'front' });
    const { keysGenerated } = resolvePlanFiles(plan);

    expect(keysGenerated).to.equal(false);
    expect(plan.oauthPrivateKey).to.be.undefined;
    expect(plan.sopsAgeKey).to.be.undefined;
  });
});
