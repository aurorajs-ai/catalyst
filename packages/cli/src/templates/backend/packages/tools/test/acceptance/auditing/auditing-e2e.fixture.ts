import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

export interface AuditingE2eApp {
  app: INestApplication<App>;
  db: NodePgDatabase;
  /** `impersonatorId` signs the token as an impersonated session (`act.sub`). */
  tokenFor: (accountId: string, impersonatorId?: string) => Promise<string>;
  graphql: (
    token: string,
    query: string,
    variables?: Record<string, unknown>,
    headers?: Record<string, string>,
  ) => request.Test;
  close: () => Promise<void>;
}

/**
 * Boots the real `AppModule` with a local-provider strategy and an ephemeral RSA keypair of its own,
 * never the dev environment's `.keys/`. `env` is applied before the testing module compiles (e.g.
 * `AUDITING_DATA_CHANGE_ENABLED`) and removed on `close`.
 */
export async function bootAuditingApp(env: Record<string, string> = {}): Promise<AuditingE2eApp> {
  const applied = { OAUTH_STRATEGY: 'local-provider', ...env };
  Object.assign(process.env, applied);

  const keysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-auditing-keys-'));
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  writeFileSync(join(keysDir, 'oauth-private.key'), privateKey);
  writeFileSync(join(keysDir, 'oauth-public.key'), publicKey);
  process.env.OAUTH_PRIVATE_KEY_PATH = join(keysDir, 'oauth-private.key');
  process.env.OAUTH_PUBLIC_KEY_PATH = join(keysDir, 'oauth-public.key');

  const moduleRef: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  await app.listen(0, '127.0.0.1');

  const db: NodePgDatabase = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
  const jwtSigner: IJwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });

  return {
    app,
    db,
    tokenFor: async (accountId, impersonatorId) =>
      (
        await createAccessTokenFixture(db, jwtSigner, {
          accountId,
          ...(impersonatorId ? { actorId: impersonatorId } : {}),
        })
      ).token,
    graphql: (token, query, variables, headers = {}) =>
      request(app.getHttpServer())
        .post('/graphql')
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .set(headers)
        .send({ query, variables }),
    close: async () => {
      try {
        await deleteAccessTokenFixtures(db);
      } finally {
        for (const key of [
          ...Object.keys(applied),
          'OAUTH_PRIVATE_KEY_PATH',
          'OAUTH_PUBLIC_KEY_PATH',
        ]) {
          delete process.env[key];
        }
        rmSync(keysDir, { recursive: true, force: true });
        await app.close();
      }
    },
  };
}

export async function insertAccount(
  db: NodePgDatabase,
  id: string,
  label: string,
  permissions: string[],
  tenants: string[] = [],
): Promise<void> {
  const name = `e2e-auditing-${label}-${id.slice(0, 8)}`;
  await db.execute(sql`
    INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
    VALUES (
      ${id}, 'USER', ${`${name}@test.local`}, ${name},
      true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${JSON.stringify({ all: permissions })}::jsonb,
      ${`{${tenants.join(',')}}`}::uuid[], NOW()
    )
  `);
}

/** Inserts a data-change row directly; `createdAt` lets a test age it past the retention. */
export async function insertDataChange(
  db: NodePgDatabase,
  row: { correlationId: string; createdAt?: Date; actorKind?: string | null; modelName?: string },
): Promise<string> {
  const id = randomUUID();
  await db.execute(sql`
    INSERT INTO auditing_data_change (id, event, model_path, model_name, actor_kind, actor_id, tenant_ids, correlation_id, created_at)
    VALUES (
      ${id}, 'CREATED', 'e2e/fixture', ${row.modelName ?? 'E2eFixture'}, ${row.actorKind ?? 'SYSTEM'},
      'e2e.fixture', ARRAY[]::uuid[], ${row.correlationId}, ${(row.createdAt ?? new Date()).toISOString()}
    )
  `);
  return id;
}

/** Inserts an http-communication row directly; `createdAt` lets a test age it past the retention. */
export async function insertHttpCommunication(
  db: NodePgDatabase,
  row: {
    correlationId: string;
    createdAt?: Date;
    system?: string;
    businessKey?: string | null;
    actorKind?: string | null;
  },
): Promise<string> {
  const id = randomUUID();
  await db.execute(sql`
    INSERT INTO auditing_http_communication (id, system, capture_level, method, url, status, duration_ms, actor_kind, actor_id, tenant_ids, correlation_id, business_key, started_at, created_at)
    VALUES (
      ${id}, ${row.system ?? 'e2e-fixture'}, 'METADATA', 'GET', 'http://localhost/e2e', 200, 5,
      ${row.actorKind ?? 'SYSTEM'}, 'e2e.fixture', ARRAY[]::uuid[], ${row.correlationId},
      ${row.businessKey ?? null}, ${(row.createdAt ?? new Date()).toISOString()},
      ${(row.createdAt ?? new Date()).toISOString()}
    )
  `);
  return id;
}
