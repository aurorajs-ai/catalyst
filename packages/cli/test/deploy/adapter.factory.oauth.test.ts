import { expect } from 'chai';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { ResolvedDeployment } from '../../src/deploy/domain/deployment-resolver.ts';

import { deployKeyFromSeed } from '../../src/deploy/domain/deploy-key.ts';
import { defaultCoolifyInputsIo, readCoolifyAppSecrets } from '../../src/deploy/factories/adapter.factory.ts';

describe('readCoolifyAppSecrets OAuth pairs', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'factory-oauth-'));
  });

  afterEach(() => {
    rmSync(dir, { force: true, recursive: true });
  });

  it('hands each environment its own pair when both share the backend directory', () => {
    const names = ['development', 'quality'];
    mkdirSync(join(dir, '.keys'));
    for (const name of names) {
      writeFileSync(join(dir, '.keys', `oauth-private.${name}.key`), `PRIV-${name}`);
      writeFileSync(join(dir, '.keys', `oauth-public.${name}.key`), `PUB-${name}`);
    }

    const deployment = {
      servers: [
        {
          environments: names.map((name) => ({
            back: { dir, dotEnvEnc: `.env.${name}.enc`, redis: false },
            front: {},
            name,
            project: { name: 'example', repo: 'o/r' },
          })),
        },
      ],
    } as unknown as ResolvedDeployment;

    const { oauth } = readCoolifyAppSecrets(deployment, {
      ...defaultCoolifyInputsIo(),
      decrypt: () => 'APP=1\n',
      env: {},
      generateDeployKey: (identity) => deployKeyFromSeed(Buffer.alloc(32, 1), identity),
      resolveKeyFile: () => '/k',
    });

    expect(Object.fromEntries(oauth)).to.deep.equal({
      development: { privateKey: 'PRIV-development', publicKey: 'PUB-development' },
      quality: { privateKey: 'PRIV-quality', publicKey: 'PUB-quality' },
    });
  });
});
