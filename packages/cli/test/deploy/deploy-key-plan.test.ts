import { expect } from 'chai';

import {
  chooseDeployKeys,
  type DeployKeyEntry,
  deployKeyFromSeed,
  githubEnvPrefix,
  parseDeployKeyEntries,
} from '../../src/deploy/domain/deploy-key.ts';

const PROJECT = 'alpha';
const OLD_PROD = deployKeyFromSeed(Buffer.alloc(32, 1), 'alpha.prod');
const NEW_PROD = deployKeyFromSeed(Buffer.alloc(32, 2), 'alpha.prod');
const OLD_DEV = deployKeyFromSeed(Buffer.alloc(32, 3), 'alpha.dev');
const NEW_DEV = deployKeyFromSeed(Buffer.alloc(32, 4), 'alpha.dev');
const OTHER_QA = deployKeyFromSeed(Buffer.alloc(32, 5), 'alpha.qa');
const BETA_PROD = deployKeyFromSeed(Buffer.alloc(32, 7), 'beta.prod');

const entry = (pair: { publicKey: string }, identity: string): DeployKeyEntry => ({
  identity,
  publicKey: pair.publicKey,
});

const candidates = new Map([
  ['dev', NEW_DEV],
  ['prod', NEW_PROD],
]);

const line = (identity: string, publicKey: string): string =>
  `restrict,command="/usr/local/lib/catalyst/catalyst-deploy ${identity}" ${publicKey}`;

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
        current: [entry(OLD_PROD, 'alpha.prod')],
        environments: ['prod'],
        github: kept,
        project: PROJECT,
      });

      expect(chosen).to.deep.equal([entry(OLD_PROD, 'alpha.prod')]);
    });

    it('rotates to the candidate when the secret is missing', () => {
      const chosen = chooseDeployKeys({
        candidates,
        current: [entry(OLD_PROD, 'alpha.prod')],
        environments: ['prod'],
        github: { secrets: new Set(), variables: kept.variables },
        project: PROJECT,
      });

      expect(chosen).to.deep.equal([entry(NEW_PROD, 'alpha.prod')]);
    });

    it('rotates when the fingerprint variable differs or is absent', () => {
      for (const variables of [{ PROD_DEPLOY_SSH_KEY_FINGERPRINT: 'SHA256:other' }, {}] as Array<Record<string, string>>) {
        const chosen = chooseDeployKeys({
          candidates,
          current: [entry(OLD_PROD, 'alpha.prod')],
          environments: ['prod'],
          github: { secrets: kept.secrets, variables },
          project: PROJECT,
        });

        expect(chosen).to.deep.equal([entry(NEW_PROD, 'alpha.prod')]);
      }
    });

    it('rotates when the server has no entry yet', () => {
      const chosen = chooseDeployKeys({
        candidates,
        current: [],
        environments: ['prod'],
        github: kept,
        project: PROJECT,
      });

      expect(chosen).to.deep.equal([entry(NEW_PROD, 'alpha.prod')]);
    });

    it('decides each environment on its own', () => {
      const chosen = chooseDeployKeys({
        candidates,
        current: [entry(OLD_PROD, 'alpha.prod'), entry(OLD_DEV, 'alpha.dev')],
        environments: ['dev', 'prod'],
        github: kept,
        project: PROJECT,
      });

      expect(chosen).to.deep.equal([entry(NEW_DEV, 'alpha.dev'), entry(OLD_PROD, 'alpha.prod')]);
    });

    it('carries over the entries of environments that are not part of the run', () => {
      const chosen = chooseDeployKeys({
        candidates,
        current: [entry(OLD_PROD, 'alpha.prod'), entry(OTHER_QA, 'alpha.qa')],
        environments: ['prod'],
        github: kept,
        project: PROJECT,
      });

      expect(chosen).to.deep.equal([entry(OTHER_QA, 'alpha.qa'), entry(OLD_PROD, 'alpha.prod')]);
    });

    it("leaves another project's entry untouched, even for the same environment name", () => {
      const chosen = chooseDeployKeys({
        candidates,
        current: [entry(BETA_PROD, 'beta.prod')],
        environments: ['prod'],
        github: kept,
        project: PROJECT,
      });

      expect(chosen).to.deep.equal([entry(BETA_PROD, 'beta.prod'), entry(NEW_PROD, 'alpha.prod')]);
    });

    it("rotates only this project's entry when another project's is the one that matches the fingerprint", () => {
      const chosen = chooseDeployKeys({
        candidates,
        current: [entry(BETA_PROD, 'beta.prod')],
        environments: ['prod'],
        github: { secrets: kept.secrets, variables: { PROD_DEPLOY_SSH_KEY_FINGERPRINT: BETA_PROD.fingerprint } },
        project: PROJECT,
      });

      expect(chosen.map((chosenEntry) => chosenEntry.identity)).to.deep.equal(['beta.prod', 'alpha.prod']);
      expect(chosen[1].publicKey).to.equal(NEW_PROD.publicKey);
    });

    it('reads the GitHub names of a dashed environment', () => {
      const pre = deployKeyFromSeed(Buffer.alloc(32, 6), 'alpha.pre-prod');
      const chosen = chooseDeployKeys({
        candidates: new Map(),
        current: [entry(pre, 'alpha.pre-prod')],
        environments: ['pre-prod'],
        github: {
          secrets: new Set(['PRE_PROD_DEPLOY_SSH_KEY']),
          variables: { PRE_PROD_DEPLOY_SSH_KEY_FINGERPRINT: pre.fingerprint },
        },
        project: PROJECT,
      });

      expect(chosen).to.deep.equal([entry(pre, 'alpha.pre-prod')]);
    });

    it('fails when an environment must rotate and no candidate was generated for it', () => {
      expect(() =>
        chooseDeployKeys({
          candidates: new Map(),
          current: [],
          environments: ['prod'],
          github: kept,
          project: PROJECT,
        }),
      ).to.throw('prod');
    });
  });

  describe('parseDeployKeyEntries', () => {
    it('reads one entry per project and environment', () => {
      const text = `${line('alpha.prod', OLD_PROD.publicKey)}\n${line('beta.prod', BETA_PROD.publicKey)}\n`;

      expect(parseDeployKeyEntries(text)).to.deep.equal([
        entry(OLD_PROD, 'alpha.prod'),
        entry(BETA_PROD, 'beta.prod'),
      ]);
    });

    it('does not read an entry of the earlier environment-only format: it belongs to no project', () => {
      const old = deployKeyFromSeed(Buffer.alloc(32, 8), 'prod');
      const text = `restrict,command="/usr/local/lib/catalyst/catalyst-deploy prod" ${old.publicKey}\n`;

      expect(parseDeployKeyEntries(text)).to.deep.equal([]);
    });
  });
});
