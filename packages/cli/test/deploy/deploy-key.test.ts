import { expect } from 'chai';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  deployKeyFromSeed,
  fingerprintOfPublicKeyLine,
  generateDeployKey,
  planDeployKey,
} from '../../src/deploy/domain/deploy-key.js';
import { buildKnownHosts } from '../../src/deploy/domain/known-hosts.js';

interface DeployKeyFixture {
  comment: string;
  fingerprint: string;
  privateKey: string;
  publicKey: string;
  seedHex: string;
}

/**
 * Captured once: the serializer wrote `privateKey` from the seed, then OpenSSH
 * 10.3p1 read it back. `ssh-keygen -y -f` printed `publicKey`, and
 * `ssh-keygen -lf` printed `fingerprint`.
 */
const FIXTURE: DeployKeyFixture = JSON.parse(
  readFileSync(
    join(process.cwd(), 'test/deploy/fixtures/deploy-key/prod-seed-01.json'),
    'utf8',
  ),
);

describe('deploy key', () => {
  describe('deployKeyFromSeed', () => {
    const pair = deployKeyFromSeed(Buffer.from(FIXTURE.seedHex, 'hex'), 'prod');

    it('serializes the private half byte-equal to the OpenSSH-verified fixture', () => {
      expect(pair.privateKey).to.equal(FIXTURE.privateKey);
    });

    it('writes the OpenSSH public line with the catalyst-deploy-<env> comment', () => {
      expect(pair.publicKey).to.equal(FIXTURE.publicKey);
      expect(pair.publicKey.endsWith(` ${FIXTURE.comment}`)).to.equal(true);
      expect(FIXTURE.comment).to.equal('catalyst-deploy-prod');
    });

    it('computes the SHA256 fingerprint that ssh-keygen -lf printed', () => {
      expect(pair.fingerprint).to.equal(FIXTURE.fingerprint);
      expect(pair.fingerprint).to.match(/^SHA256:[\w+/]{43}$/);
    });

    it('is deterministic for a seed and changes with it', () => {
      const other = deployKeyFromSeed(Buffer.alloc(32, 7), 'prod');

      expect(deployKeyFromSeed(Buffer.from(FIXTURE.seedHex, 'hex'), 'prod'))
        .to.deep.equal(pair);
      expect(other.privateKey).to.not.equal(pair.privateKey);
      expect(other.fingerprint).to.not.equal(pair.fingerprint);
    });

    it('rejects a seed that is not 32 bytes', () => {
      expect(() => deployKeyFromSeed(Buffer.alloc(31), 'prod')).to.throw('32');
    });
  });

  describe('generateDeployKey', () => {
    it('generates a fresh pair whose parts agree with each other', () => {
      const first = generateDeployKey('dev');
      const second = generateDeployKey('dev');

      expect(first.privateKey).to.not.equal(second.privateKey);
      expect(first.publicKey.startsWith('ssh-ed25519 ')).to.equal(true);
      expect(first.publicKey.endsWith(' catalyst-deploy-dev')).to.equal(true);
      expect(fingerprintOfPublicKeyLine(first.publicKey)).to.equal(
        first.fingerprint,
      );
      expect(first.privateKey.startsWith('-----BEGIN OPENSSH PRIVATE KEY-----\n')).to.equal(true);
      expect(first.privateKey.endsWith('\n-----END OPENSSH PRIVATE KEY-----\n')).to.equal(true);
    });

    it('embeds the generated public key in the private block', () => {
      const pair = generateDeployKey('dev');
      const body = pair.privateKey
        .replace('-----BEGIN OPENSSH PRIVATE KEY-----', '')
        .replace('-----END OPENSSH PRIVATE KEY-----', '')
        .replaceAll('\n', '');
      const bytes = Buffer.from(body, 'base64');
      const blob = Buffer.from(pair.publicKey.split(' ')[1], 'base64');

      expect(bytes.subarray(0, 15).toString('latin1')).to.equal('openssh-key-v1\0');
      expect(bytes.includes(blob)).to.equal(true);
    });
  });

  describe('fingerprintOfPublicKeyLine', () => {
    it('ignores the comment', () => {
      expect(
        fingerprintOfPublicKeyLine(`${FIXTURE.publicKey.split(' ').slice(0, 2).join(' ')} other-comment`),
      ).to.equal(FIXTURE.fingerprint);
    });

    it('rejects a line that is not an ed25519 public key', () => {
      expect(() => fingerprintOfPublicKeyLine('ssh-rsa AAAA x')).to.throw(
        'ssh-ed25519',
      );
    });
  });

  describe('planDeployKey', () => {
    const SERVER = 'SHA256:server';
    const cases: Array<{
      entry: string | undefined;
      expected: 'keep' | 'rotate';
      secret: boolean;
      variable: string | undefined;
    }> = [];

    for (const entry of [SERVER, undefined]) {
      for (const secret of [true, false]) {
        for (const variable of [SERVER, 'SHA256:other', undefined]) {
          cases.push({
            entry,
            expected:
              entry !== undefined && secret && variable === SERVER
                ? 'keep'
                : 'rotate',
            secret,
            variable,
          });
        }
      }
    }

    for (const { entry, expected, secret, variable } of cases) {
      it(`${expected}s with entry ${entry ?? 'absent'}, secret ${secret ? 'present' : 'absent'}, variable ${variable ?? 'absent'}`, () => {
        expect(
          planDeployKey({
            fingerprintVariable: variable,
            secretExists: secret,
            serverEntryFingerprint: entry,
          }),
        ).to.equal(expected);
      });
    }

    it('keeps in exactly one of the twelve combinations', () => {
      expect(cases.filter((entry) => entry.expected === 'keep')).to.have.length(1);
      expect(cases).to.have.length(12);
    });
  });

  describe('buildKnownHosts', () => {
    const KEYS = [
      'ssh-ed25519 AAAAC3Nza host-ed25519 root@srv\n',
      'ssh-rsa AAAAB3Nza host-rsa root@srv\n',
    ];

    it('writes one host-qualified line per key on the default port', () => {
      expect(
        buildKnownHosts({ host: '203.0.113.10', hostKeys: KEYS, port: 22 }),
      ).to.equal(
        '203.0.113.10 ssh-ed25519 AAAAC3Nza\n203.0.113.10 ssh-rsa AAAAB3Nza',
      );
    });

    it('qualifies the host as [host]:port when the port is not 22', () => {
      expect(
        buildKnownHosts({ host: '203.0.113.10', hostKeys: KEYS, port: 2222 }),
      ).to.equal(
        '[203.0.113.10]:2222 ssh-ed25519 AAAAC3Nza\n[203.0.113.10]:2222 ssh-rsa AAAAB3Nza',
      );
    });

    it('drops the comment and blank lines', () => {
      const lines = buildKnownHosts({
        host: 'srv.example.com',
        hostKeys: ['\n', 'ssh-ed25519 AAAA comment with spaces\n\n'],
        port: 22,
      });

      expect(lines).to.equal('srv.example.com ssh-ed25519 AAAA');
    });

    it('fails when the server returned no host key', () => {
      expect(() =>
        buildKnownHosts({ host: 'h', hostKeys: ['\n'], port: 22 }),
      ).to.throw('host key');
    });
  });

  describe('private material stays in memory', () => {
    for (const file of ['deploy-key.ts', 'known-hosts.ts']) {
      it(`${file} imports no file-system module`, () => {
        const source = readFileSync(
          join(process.cwd(), 'src/deploy/domain', file),
          'utf8',
        );

        expect(source).to.not.match(/node:fs|from 'fs'|writeFile|createWriteStream/);
      });
    }
  });
});
