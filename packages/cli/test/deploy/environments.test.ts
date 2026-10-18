import { expect } from 'chai';

import type { AuroraConfig } from '../../src/deploy/domain/config.js';

import { resolveEnvironments } from '../../src/deploy/domain/environments.js';

function makeSingleEnvConfig(): AuroraConfig {
  const environments = new Map();
  environments.set('prod', {
    back: {
      database: {
        name: 'test_db',
        type: 'postgresql',
        user: 'test_user',
      },
      dnsZone: 'test.com',
      domain: 'api.test.com',
    },
    front: {
      dnsZone: 'test.com',
      domain: 'app.test.com',
      envConfiguration: 'production',
    },
    server: { host: '1.2.3.4' },
  });
  return {
    environments,
    project: { email: 'test@test.com', name: 'test-project', repo: 'org/repo' },
    server: { host: '1.2.3.4' },
  };
}

function makeMultiEnvConfig(): AuroraConfig {
  const environments = new Map();
  environments.set('dev', {
    back: {
      database: {
        name: 'dev_db',
        type: 'postgresql',
        user: 'dev_user',
      },
      dnsZone: 'test.com',
      domain: 'dev-api.test.com',
    },
    front: {
      dnsZone: 'test.com',
      domain: 'dev-app.test.com',
      envConfiguration: 'development',
    },
    server: { host: '1.2.3.4' },
  });
  environments.set('prod', {
    back: {
      database: {
        name: 'prod_db',
        type: 'postgresql',
        user: 'prod_user',
      },
      dir: 'api',
      dnsZone: 'test.com',
      domain: 'api.test.com',
    },
    server: { host: '10.0.0.1' },
  });
  return {
    environments,
    project: { email: 'test@test.com', name: 'test-project', repo: 'org/repo' },
    server: { host: '1.2.3.4' },
  };
}

describe('resolveEnvironments', () => {
  it('returns all environments', () => {
    const result = resolveEnvironments(makeMultiEnvConfig());
    expect(result).to.deep.equal(['dev', 'prod']);
  });

  it('returns single environment', () => {
    const result = resolveEnvironments(makeSingleEnvConfig());
    expect(result).to.deep.equal(['prod']);
  });

  it('filters by --env flag', () => {
    const result = resolveEnvironments(makeMultiEnvConfig(), 'dev');
    expect(result).to.deep.equal(['dev']);
  });

  it('throws for unknown environment', () => {
    expect(() =>
      resolveEnvironments(makeMultiEnvConfig(), 'staging'),
    ).to.throw('Environment "staging" not found');
  });
});
