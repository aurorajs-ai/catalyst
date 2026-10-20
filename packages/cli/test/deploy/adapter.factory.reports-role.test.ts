import { expect } from 'chai';

import type { ResolvedDeployment } from '../../src/deploy/domain/deployment-resolver.js';

import { deployKeyFromSeed } from '../../src/deploy/domain/deploy-key.js';
import { type CoolifyInputsIo, readCoolifyAppSecrets } from '../../src/deploy/factories/adapter.factory.js';

function deployment(options: { database: boolean }): ResolvedDeployment {
  return {
    dnsProvider: undefined,
    servers: [
      {
        environments: [
          {
            back: {
              database: options.database ? { name: 'prod_db', type: 'postgresql', user: 'prod_user' } : undefined,
              dir: 'backend',
              domain: undefined,
              dotEnvEnc: '.env.prod.enc',
              image: 'ghcr.io/o/r/backend',
              redis: false,
            },
            front: { domain: undefined, envConfiguration: 'prod', image: 'ghcr.io/o/r/frontend' },
            name: 'prod',
            project: { name: 'example', repo: 'o/r' },
          },
        ],
      },
    ],
  } as unknown as ResolvedDeployment;
}

function io(content: string, calls: string[] = []): CoolifyInputsIo {
  return {
    decrypt() {
      calls.push('decrypt');
      return content;
    },
    env: {},
    generateDeployKey: (identity) => deployKeyFromSeed(Buffer.alloc(32, 1), identity),
    readOauth: () => ({ generated: false, privateKey: 'k', publicKey: 'p' }),
    resolveKeyFile: () => '/k',
  };
}

describe('readCoolifyAppSecrets reporting role', () => {
  it('holds no reporting role when neither variable is declared', () => {
    const secrets = readCoolifyAppSecrets(deployment({ database: true }), io('APP=1\n'));

    expect(secrets.reportsRole?.size ?? 0).to.equal(0);
  });

  it('holds the declared pair per environment', () => {
    const secrets = readCoolifyAppSecrets(
      deployment({ database: true }),
      io('REPORTS_DATABASE_USER=reports_ro\nREPORTS_DATABASE_PASSWORD=s3cret\n'),
    );

    expect(secrets.reportsRole?.get('prod')).to.deep.equal({ password: 's3cret', user: 'reports_ro' });
  });

  it('fails locally, before any remote call, on an incomplete declaration', () => {
    expect(() =>
      readCoolifyAppSecrets(deployment({ database: true }), io('REPORTS_DATABASE_USER=reports_ro\n')),
    ).to.throw(/REPORTS_DATABASE_PASSWORD/);
  });

  it('fails when the role is the main database user', () => {
    expect(() =>
      readCoolifyAppSecrets(
        deployment({ database: true }),
        io('REPORTS_DATABASE_USER=prod_user\nREPORTS_DATABASE_PASSWORD=s3cret\n'),
      ),
    ).to.throw(/main database user/);
  });

  it('fails locally when the reports pool points at another database than the Coolify one', () => {
    for (const line of ['REPORTS_DATABASE_PORT=6543', 'REPORTS_DATABASE_SCHEMA=other', 'REPORTS_DATABASE_HOST=other-host']) {
      expect(() =>
        readCoolifyAppSecrets(
          deployment({ database: true }),
          io(`REPORTS_DATABASE_USER=reports_ro\nREPORTS_DATABASE_PASSWORD=s3cret\n${line}\n`),
        ),
      ).to.throw(/by hand/);
    }
  });

  it('accepts the main values spelled out', () => {
    const secrets = readCoolifyAppSecrets(
      deployment({ database: true }),
      io('REPORTS_DATABASE_USER=reports_ro\nREPORTS_DATABASE_PASSWORD=s3cret\nREPORTS_DATABASE_PORT=5432\nREPORTS_DATABASE_SCHEMA=prod_db\n'),
    );

    expect(secrets.reportsRole?.has('prod')).to.equal(true);
  });

  it('leaves an external database alone: with no back.database there is no resource to run SQL in', () => {
    const secrets = readCoolifyAppSecrets(
      deployment({ database: false }),
      io('REPORTS_DATABASE_USER=reports_ro\nREPORTS_DATABASE_PASSWORD=s3cret\n'),
    );

    expect(secrets.reportsRole?.size ?? 0).to.equal(0);
  });
});
