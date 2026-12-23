/**
 * Boots the full `AppModule` for the load specs, with the three pieces that would call the network
 * replaced by simulated ones — through `overrideProvider`, never by touching the product bindings:
 * - the OCR port (Anthropic adapter) and the extraction step two port (Anthropic adapter), each with a
 *   configurable latency;
 * - the storage file manager, because the extraction worker reads the document's file through it
 *   and a load document has no real file: the fake returns a few fixed bytes.
 */
import { BusinessPartnerPortalExtractionStepTwoService } from '@app/business-partner-portal/shared/extraction-step-two/index.js';
import { BusinessPartnerPortalInvoiceOcrService } from '@app/business-partner-portal/shared/invoice-ocr/index.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import {
  STORAGE_ACCOUNT_FILE_MANAGER,
  type IStorageAccountFileManager,
} from '@bridges/storage-account/file-manager/index.js';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../../acceptance/authentication/authentication-access-token.fixture.js';
import { SimulatedExtractionStepTwoService } from './simulated-extraction-step-two.service.js';
import { SimulatedInvoiceOcrService } from './simulated-invoice-ocr.service.js';

const FAKE_FILE_CONTENT = Buffer.from('%PDF-1.4 simulated load document');

/** Stands in for the storage adapter: reads return fixed bytes; nothing is ever written. */
export const inMemoryFileManager: IStorageAccountFileManager = {
  uploadFiles: () => Promise.reject(new Error('The load harness file manager is read-only')),
  deleteFile: () => Promise.resolve(),
  readFile: () => Promise.resolve(FAKE_FILE_CONTENT),
};

export interface LoadApp {
  app: INestApplication;
  moduleRef: TestingModule;
  db: NodePgDatabase;
  jwtSigner: IJwtSigner;
  close(): Promise<void>;
}

export async function createLoadApp(latencies: {
  ocrLatencyMs: number;
  stepTwoLatencyMs: number;
}): Promise<LoadApp> {
  // No scheduler of the portal may wake up and reach an external system.
  process.env.BPP_MAILBOX_INGESTION_ENABLED = 'false';
  process.env.OAUTH_STRATEGY = 'local-provider';
  // The boot demands them in local-provider mode.
  process.env.OAUTH_APPLICATION_CODE ??= 'aurora';
  process.env.OAUTH_APPLICATION_SECRET ??= 'load-test-secret';

  const keysDirectory = mkdtempSync(join(tmpdir(), 'aurora-load-keys-'));
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
    publicKeyEncoding: { type: 'spki', format: 'pem' },
  });
  process.env.OAUTH_PRIVATE_KEY_PATH = join(keysDirectory, 'oauth-private.key');
  process.env.OAUTH_PUBLIC_KEY_PATH = join(keysDirectory, 'oauth-public.key');
  writeFileSync(process.env.OAUTH_PRIVATE_KEY_PATH, privateKey);
  writeFileSync(process.env.OAUTH_PUBLIC_KEY_PATH, publicKey);

  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(BusinessPartnerPortalInvoiceOcrService)
    .useValue(new SimulatedInvoiceOcrService(latencies.ocrLatencyMs))
    .overrideProvider(BusinessPartnerPortalExtractionStepTwoService)
    .useValue(new SimulatedExtractionStepTwoService(latencies.stepTwoLatencyMs))
    .overrideProvider(STORAGE_ACCOUNT_FILE_MANAGER)
    .useValue(inMemoryFileManager)
    .compile();

  const app = moduleRef.createNestApplication<INestApplication>();
  await app.listen(0, '127.0.0.1');

  return {
    app,
    moduleRef,
    db: moduleRef.get(DRIZZLE_CONNECTION, { strict: false }),
    jwtSigner: moduleRef.get(JWT_SIGNER, { strict: false }),
    close: async () => {
      await app.close();
      rmSync(keysDirectory, { recursive: true, force: true });
    },
  };
}

export interface LoadAccount {
  token: string;
  cleanup(): Promise<void>;
}

/** An account (with role) holding `permissions`, and a bearer token for it. Removes itself. */
export async function createLoadAccount(
  { db, jwtSigner }: Pick<LoadApp, 'db' | 'jwtSigner'>,
  permissions: string[],
): Promise<LoadAccount> {
  const roleId = randomUUID();
  const accountId = randomUUID();

  await db.execute(sql`INSERT INTO iam_role (id, name, is_master, created_at)
    VALUES (${roleId}, ${`load-role-${roleId}`}, false, NOW())`);
  await db.execute(sql`
    INSERT INTO iam_account
      (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
    VALUES (
      ${accountId}, 'USER', ${`load-${accountId}@test.local`}, ${`load-${accountId}`},
      true, ${randomUUID()}, ARRAY[]::varchar[], ${JSON.stringify({ all: permissions })}::jsonb,
      ARRAY[]::uuid[], NOW()
    )`);
  await db.execute(
    sql`INSERT INTO iam_role_account (role_id, account_id) VALUES (${roleId}, ${accountId})`,
  );
  const { token } = await createAccessTokenFixture(db, jwtSigner, { accountId });

  return {
    token,
    cleanup: async () => {
      await deleteAccessTokenFixtures(db);
      await db.execute(sql`DELETE FROM iam_role_account WHERE account_id = ${accountId}`);
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${accountId}`);
      await db.execute(sql`DELETE FROM iam_role WHERE id = ${roleId}`);
    },
  };
}

export async function readPostgresVersion(db: NodePgDatabase): Promise<string> {
  const { rows } = await db.execute<{ version: string }>(sql`SELECT version() AS version`);

  return rows[0].version;
}
