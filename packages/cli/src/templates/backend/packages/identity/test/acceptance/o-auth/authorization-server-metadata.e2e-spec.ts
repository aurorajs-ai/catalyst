/**
 * E2E — RFC 8414 authorization-server metadata (T-467, task 4.1).
 *
 * `GET /.well-known/oauth-authorization-server` is public and exists only while the deployment
 * declares `MCP_RESOURCE_URL`. The test app mounts no `/api` prefix, so the prefix exclusion in
 * `main.ts` is outside what this suite measures.
 */

import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';

describe('o-auth — authorization-server metadata (e2e)', () => {
  let app: INestApplication<App>;
  let tmpKeysDir: string;

  const boot = async (mcpResourceUrl: string | undefined) => {
    process.env.OAUTH_STRATEGY = 'local-provider';
    if (mcpResourceUrl) process.env.MCP_RESOURCE_URL = mcpResourceUrl;
    else delete process.env.MCP_RESOURCE_URL;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-as-metadata-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    writeFileSync(join(tmpKeysDir, 'oauth-private.key'), privateKey);
    writeFileSync(join(tmpKeysDir, 'oauth-public.key'), publicKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = join(tmpKeysDir, 'oauth-private.key');
    process.env.OAUTH_PUBLIC_KEY_PATH = join(tmpKeysDir, 'oauth-public.key');

    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');
  };

  afterEach(async () => {
    delete process.env.OAUTH_STRATEGY;
    delete process.env.MCP_RESOURCE_URL;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  it('serves the document, with every advertised field, when the MCP resource is declared', async () => {
    await boot('https://erp.example/mcp');

    const res = await request(app.getHttpServer())
      .get('/.well-known/oauth-authorization-server')
      .expect(200);

    expect(res.headers['content-type']).toContain('application/json');
    expect(res.body).toEqual({
      issuer: 'https://erp.example',
      authorization_endpoint: 'https://erp.example/api/o-auth/authorize',
      token_endpoint: 'https://erp.example/api/o-auth/token',
      revocation_endpoint: 'https://erp.example/api/o-auth/revoke',
      jwks_uri: 'https://erp.example/.well-known/jwks.json',
      client_id_metadata_document_supported: true,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none', 'client_secret_basic'],
      scopes_supported: ['offline_access'],
    });
  }, 60_000);

  it('answers 404 when the MCP resource is not declared', async () => {
    await boot(undefined);

    await request(app.getHttpServer()).get('/.well-known/oauth-authorization-server').expect(404);
  }, 60_000);
});
