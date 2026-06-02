import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { JwtSignerAdapter } from './jwt-signer.adapter';

describe('JwtSignerAdapter', () => {
  let tempDir: string;
  let privateKeyPath: string;
  let publicKey: string;
  let adapter: JwtSignerAdapter;
  let verifier: JwtService;

  beforeAll(() => {
    const keypair = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { format: 'pem', type: 'pkcs1' },
      publicKeyEncoding: { format: 'pem', type: 'pkcs1' },
    });
    publicKey = keypair.publicKey;

    tempDir = mkdtempSync(join(tmpdir(), 'jwt-signer-spec-'));
    privateKeyPath = join(tempDir, 'oauth-private.key');
    writeFileSync(privateKeyPath, keypair.privateKey);

    verifier = new JwtService({ publicKey });
  });

  afterAll(() => {
    rmSync(tempDir, { recursive: true, force: true });
  });

  beforeEach(async () => {
    const config = {
      get: jest.fn((key: string, fallback?: unknown) => {
        if (key === 'OAUTH_STRATEGY') return 'local-provider';
        if (key === 'OAUTH_PRIVATE_KEY_PATH') return privateKeyPath;
        if (key === 'JWT_ACCESS_TTL_SECONDS') return 3600;
        if (key === 'JWT_REFRESH_TTL_SECONDS') return 2592000;
        return fallback;
      }),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [JwtSignerAdapter, { provide: ConfigService, useValue: config }],
    }).compile();

    adapter = module.get(JwtSignerAdapter);
  });

  describe('signAccess', () => {
    it('issues a JWT with iss="Aurora Catalyst" and exactly the claims {aci, iss, iat, exp}', async () => {
      const aci = randomUUID();

      const { token, expiresAt } = await adapter.signAccess({ aci });

      const decoded = verifier.verify<Record<string, unknown>>(token, { algorithms: ['RS256'] });

      expect(Object.keys(decoded).sort()).toEqual(['aci', 'exp', 'iat', 'iss']);
      expect(decoded.aci).toBe(aci);
      expect(decoded.iss).toBe('Aurora Catalyst');
      expect(typeof decoded.iat).toBe('number');
      expect(typeof decoded.exp).toBe('number');
      expect(expiresAt).toBeInstanceOf(Date);
    });

    it('signs with RS256 algorithm in the JWT header', async () => {
      const { token } = await adapter.signAccess({ aci: randomUUID() });

      const header = JSON.parse(
        Buffer.from(token.split('.')[0], 'base64url').toString('utf-8'),
      ) as Record<string, unknown>;

      expect(header.alg).toBe('RS256');
      expect(header.typ).toBe('JWT');
    });

    it('respects JWT_ACCESS_TTL_SECONDS: exp - iat equals configured value', async () => {
      const { token } = await adapter.signAccess({ aci: randomUUID() });

      const decoded = verifier.verify<Record<string, number>>(token, { algorithms: ['RS256'] });

      expect(decoded.exp - decoded.iat).toBe(3600);
    });
  });

  describe('signRefresh', () => {
    it('returns an opaque 64-character URL-safe string (not a JWT)', async () => {
      const { token, expiresAt } = await adapter.signRefresh();

      expect(token).toHaveLength(64);
      expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
      expect(token.split('.')).toHaveLength(1); // not a JWT (no dots)
      expect(expiresAt).toBeInstanceOf(Date);
    });

    it('issues different refresh tokens on consecutive calls', async () => {
      const a = await adapter.signRefresh();
      const b = await adapter.signRefresh();
      expect(a.token).not.toBe(b.token);
    });

    it('respects JWT_REFRESH_TTL_SECONDS: expiresAt is now + configured seconds', async () => {
      const before = Date.now();
      const { expiresAt } = await adapter.signRefresh();
      const after = Date.now();

      // expiresAt should be between (before + 30d) and (after + 30d)
      const thirtyDaysMs = 2592000 * 1000;
      expect(expiresAt.getTime()).toBeGreaterThanOrEqual(before + thirtyDaysMs);
      expect(expiresAt.getTime()).toBeLessThanOrEqual(after + thirtyDaysMs);
    });
  });
});
