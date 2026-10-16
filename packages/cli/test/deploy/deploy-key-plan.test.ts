import { expect } from 'chai';

import {
  chooseDeployKeys,
  type DeployKeyEntry,
  deployKeyFromSeed,
  githubEnvPrefix,
} from '../../src/deploy/domain/deploy-key.js';

const OLD_PROD = deployKeyFromSeed(Buffer.alloc(32, 1), 'prod');
const NEW_PROD = deployKeyFromSeed(Buffer.alloc(32, 2), 'prod');
const OLD_DEV = deployKeyFromSeed(Buffer.alloc(32, 3), 'dev');
const NEW_DEV = deployKeyFromSeed(Buffer.alloc(32, 4), 'dev');
const OTHER = deployKeyFromSeed(Buffer.alloc(32, 5), 'qa');

const entry = (pair: { publicKey: string }, environment: string): DeployKeyEntry => ({
  environment,
  publicKey: pair.publicKey,
});

const candidates = new Map([
  ['dev', NEW_DEV],
  ['prod', NEW_PROD],
]);

describe('deploy key plan', () => {
  describe('githubEnvPrefix', () => {
  it('uppercases the environment and turns "-" into "_", as GitHub names allow no dash', () => {
    expect(githubEnvPrefix('prod')).to.equal('PROD');
    expect(githubEnvPrefix('pre-prod')).to.equal('PRE_PROD');
  });
});

  describe('chooseDeployKeys', () => {
  const kept = {
    secrets: new Set(['PROD_DEPLOY_SSH_KEY']),
    variables: { PROD_DEPLOY_SSH_KEY_FINGERPRINT: OLD_PROD.fingerprint },
  };

  it('keeps the current entry when the entry, the secret and the fingerprint agree', () => {
    const chosen = chooseDeployKeys({
      candidates,
      current: [entry(OLD_PROD, 'prod')],
      environments: ['prod'],
      github: kept,
    });

    expect(chosen).to.deep.equal([entry(OLD_PROD, 'prod')]);
  });

  it('rotates to the candidate when the secret is missing', () => {
    const chosen = chooseDeployKeys({
      candidates,
      current: [entry(OLD_PROD, 'prod')],
      environments: ['prod'],
      github: { secrets: new Set(), variables: kept.variables },
    });

    expect(chosen).to.deep.equal([entry(NEW_PROD, 'prod')]);
  });

  it('rotates when the fingerprint variable differs or is absent', () => {
    for (const variables of [{ PROD_DEPLOY_SSH_KEY_FINGERPRINT: 'SHA256:other' }, {}] as Array<Record<string, string>>) {
      const chosen = chooseDeployKeys({
        candidates,
        current: [entry(OLD_PROD, 'prod')],
        environments: ['prod'],
        github: { secrets: kept.secrets, variables },
      });

      expect(chosen).to.deep.equal([entry(NEW_PROD, 'prod')]);
    }
  });

  it('rotates when the server has no entry yet', () => {
    const chosen = chooseDeployKeys({
      candidates,
      current: [],
      environments: ['prod'],
      github: kept,
    });

    expect(chosen).to.deep.equal([entry(NEW_PROD, 'prod')]);
  });

  it('decides each environment on its own', () => {
    const chosen = chooseDeployKeys({
      candidates,
      current: [entry(OLD_PROD, 'prod'), entry(OLD_DEV, 'dev')],
      environments: ['dev', 'prod'],
      github: kept,
    });

    expect(chosen).to.deep.equal([entry(NEW_DEV, 'dev'), entry(OLD_PROD, 'prod')]);
  });

  it('carries over the entries of environments that are not part of the run', () => {
    const chosen = chooseDeployKeys({
      candidates,
      current: [entry(OLD_PROD, 'prod'), entry(OTHER, 'qa')],
      environments: ['prod'],
      github: kept,
    });

    expect(chosen).to.deep.equal([entry(OTHER, 'qa'), entry(OLD_PROD, 'prod')]);
  });

  it('reads the GitHub names of a dashed environment', () => {
    const pre = deployKeyFromSeed(Buffer.alloc(32, 6), 'pre-prod');
    const chosen = chooseDeployKeys({
      candidates: new Map(),
      current: [entry(pre, 'pre-prod')],
      environments: ['pre-prod'],
      github: {
        secrets: new Set(['PRE_PROD_DEPLOY_SSH_KEY']),
        variables: { PRE_PROD_DEPLOY_SSH_KEY_FINGERPRINT: pre.fingerprint },
      },
    });

    expect(chosen).to.deep.equal([entry(pre, 'pre-prod')]);
  });

  it('fails when an environment must rotate and no candidate was generated for it', () => {
    expect(() =>
      chooseDeployKeys({
        candidates: new Map(),
        current: [],
        environments: ['prod'],
        github: kept,
      }),
    ).to.throw('prod');
  });
});
});
