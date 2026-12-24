/**
 * E2E acceptance test — a supplier-document upload that fails (T-529): rejected data, a cut
 * connection or a file over the maximum size answer with an error, leave no file behind and never
 * raise an exception nobody handles, which would end the backend process for every user.
 *
 * Strategy: boot the full `AppModule` and drive the two GraphQL mutations over a real multipart
 * request sent in steps. The lookups and the persistence around the upload are spied, so the suite
 * needs no portal rows; the resolver, the handler, the storage provider and the transport are real.
 */
import { BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService } from '@app/business-partner-portal/business-partner-legal-entity/index.js';
import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/index.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import {
  BusinessPartnerPortalUploadFilesSupplierDocumentHandler,
  BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler,
} from '@app/business-partner-portal/supplier-document/index.js';
import { BusinessPartnerPortalSupplierDocumentReceptionService } from '@app/business-partner-portal/supplier-document/shared/index.js';
// Sub-barrel import, not the '@aurora/modules' root barrel (HR-MODGRAPH-001 keeps AuthenticationModule a leaf).
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { generateKeyPairSync, randomUUID } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';
import {
  captureUncaughtExceptions,
  PacedUpload,
} from '../storage-account/storage-account-paced-upload.fixture.js';

const MAX_FILE_SIZE = 1_000_000;
const PART = Buffer.alloc(1_000, 'a');
const OVERFLOW = Buffer.alloc(MAX_FILE_SIZE, 'a');

const RUN_KEY = randomUUID().slice(0, 8);
const ACCOUNT_ID = randomUUID();
const TENANT_ID = randomUUID();
const BUSINESS_PARTNER_ID = randomUUID();
const LEGAL_ENTITY_ID = randomUUID();

const PERMISSIONS = [
  'businessPartnerPortal.tenantSupplierDocument.create',
  'businessPartnerPortal.supplierDocument.create',
];

const MUTATIONS = {
  supplier: `
    mutation ($payload: BusinessPartnerPortalUploadFilesSupplierDocumentTenantInput!) {
      businessPartnerPortalUploadFilesSupplierDocumentTenant(payload: $payload) {
        id
      }
    }
  `,
  'back office': `
    mutation ($payload: BusinessPartnerPortalUploadFilesSupplierDocumentInput!) {
      businessPartnerPortalUploadFilesSupplierDocument(payload: $payload) {
        id
      }
    }
  `,
};
type Mutation = keyof typeof MUTATIONS;

const HANDLERS = {
  supplier: BusinessPartnerPortalUploadFilesSupplierDocumentTenantHandler,
  'back office': BusinessPartnerPortalUploadFilesSupplierDocumentHandler,
};

describe('business-partner-portal/supplier-document — an upload that fails (e2e)', () => {
  let app: INestApplication<App>;
  let moduleRef: TestingModule;
  let db: NodePgDatabase;
  let token: string;
  let tmpKeysDir: string;
  let privateRoot: string;
  let uncaught: ReturnType<typeof captureUncaughtExceptions>;

  beforeAll(async () => {
    process.env.OAUTH_STRATEGY = 'local-provider';

    // An isolated private storage root: nothing of this suite lands in a shared folder.
    privateRoot = mkdtempSync(join(tmpdir(), 'aurora-e2e-failed-upload-private-'));
    process.env.STORAGE_ACCOUNT_PRIVATE_PATH = privateRoot;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-e2e-failed-upload-keys-'));
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      publicKeyEncoding: { type: 'spki', format: 'pem' },
    });
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    const publicKeyPath = join(tmpKeysDir, 'oauth-public.key');
    writeFileSync(privateKeyPath, privateKey);
    writeFileSync(publicKeyPath, publicKey);
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
    process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;

    moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();

    // `main.ts` registers this middleware; the Nest testing application does not.
    const { default: graphqlUploadExpress } =
      await import('graphql-upload/graphqlUploadExpress.mjs');
    app.use('/graphql', graphqlUploadExpress({ maxFileSize: MAX_FILE_SIZE, maxFiles: 2 }));
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    await db.execute(sql`
      INSERT INTO iam_account
        (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${ACCOUNT_ID}, 'USER', ${`e2e-failed-upload-${RUN_KEY}@test.local`}, ${`e2e-failed-upload-${RUN_KEY}`},
        true, ${randomUUID()}, ARRAY[]::varchar[], ${JSON.stringify({ all: PERMISSIONS })}::jsonb,
        ${sql.raw(`ARRAY['${TENANT_ID}']::uuid[]`)}, NOW()
      )
    `);
    const jwtSigner = moduleRef.get<IJwtSigner>(JWT_SIGNER, { strict: false });
    token = (await createAccessTokenFixture(db, jwtSigner, { accountId: ACCOUNT_ID })).token;
  }, 60_000);

  afterAll(async () => {
    if (db) {
      await deleteAccessTokenFixtures(db);
      await db.execute(sql`DELETE FROM iam_account WHERE id = ${ACCOUNT_ID}`);
    }
    delete process.env.OAUTH_STRATEGY;
    delete process.env.OAUTH_PRIVATE_KEY_PATH;
    delete process.env.OAUTH_PUBLIC_KEY_PATH;
    delete process.env.STORAGE_ACCOUNT_PRIVATE_PATH;
    rmSync(tmpKeysDir, { recursive: true, force: true });
    rmSync(privateRoot, { recursive: true, force: true });
    await app?.close();
  }, 30_000);

  beforeEach(() => {
    vi.spyOn(
      moduleRef.get(BusinessPartnerPortalGetBusinessPartnersLegalEntitiesService, {
        strict: false,
      }),
      'main',
    ).mockResolvedValue([{ legalEntityId: LEGAL_ENTITY_ID }] as never);
    spyOnContacts().mockResolvedValue(CONTACTS);
    uncaught = captureUncaughtExceptions();
  });

  afterEach(() => uncaught.stop());

  const CONTACTS = [{ tenantId: TENANT_ID, businessPartnerId: BUSINESS_PARTNER_ID }] as never;

  const spyOnContacts = () =>
    vi.spyOn(
      moduleRef.get(BusinessPartnerPortalGetPartnerContactsService, { strict: false }),
      'main',
    );

  const upload = (mutation: Mutation, fileCount = 1) => {
    const indexes = Array.from({ length: fileCount }, (_, index) => index);
    return new PacedUpload(
      app.getHttpServer() as unknown as Server,
      token,
      {
        query: MUTATIONS[mutation],
        variables: {
          payload: {
            id: randomUUID(),
            legalEntityId: LEGAL_ENTITY_ID,
            files: indexes.map(() => ({ id: randomUUID(), file: null, relativePathSegments: [] })),
          },
        },
      },
      Object.fromEntries(
        indexes.map((index) => [String(index), [`variables.payload.files.${index}.file`]]),
      ),
    );
  };

  const storedFiles = (): string[] =>
    readdirSync(privateRoot, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => join(entry.parentPath, entry.name));

  describe.each(Object.keys(MUTATIONS) as Mutation[])('%s', (mutation) => {
    it('rejected data followed by a cut connection is not an uncaught exception', async () => {
      const handler = vi.spyOn(
        moduleRef.get<{ main: () => Promise<unknown> }>(HANDLERS[mutation], { strict: false }),
        'main',
      );
      const request = upload(mutation);
      await request.startFile('0', 'file.txt', 'text/plain', PART);
      await vi.waitFor(() => expect(handler.mock.settledResults[0]?.type).toBe('rejected'));
      await request.disconnect();

      expect(uncaught.errors).toEqual([]);
      expect(storedFiles()).toEqual([]);
    });

    it('rejected data followed by a file over the maximum size returns the rejection', async () => {
      const request = upload(mutation);
      await request.startFile('0', 'file.txt', 'text/plain', PART);
      await request.sendBytes(OVERFLOW);
      await request.endFile();
      const { body } = await request.finish();

      expect(uncaught.errors).toEqual([]);
      expect(body.errors?.[0].message).toContain('does not accept files of type "text/plain"');
      expect(storedFiles()).toEqual([]);
    });

    it('a file over the maximum size returns an error and leaves no file', async () => {
      const request = upload(mutation);
      await request.startFile('0', 'invoice.pdf', 'application/pdf', PART);
      await request.sendBytes(OVERFLOW);
      await request.endFile();
      const { body } = await request.finish();

      expect(uncaught.errors).toEqual([]);
      expect(body.errors?.[0].message).toContain('exceeds the 1000000 byte size limit');
      expect(storedFiles()).toEqual([]);
    });

    it('two files are rejected even when the first one is over the maximum size', async () => {
      const request = upload(mutation, 2);
      await request.startFile('0', 'first.pdf', 'application/pdf', PART);
      await request.sendBytes(OVERFLOW);
      await request.endFile();
      await request.startFile('1', 'second.pdf', 'application/pdf', PART);
      await request.endFile();
      const { body } = await request.finish();

      expect(uncaught.errors).toEqual([]);
      expect(body.errors?.[0].message).toContain('accepts exactly one file per upload');
      expect(storedFiles()).toEqual([]);
    });
  });

  it('a file that fails while the supplier is looked up returns the error and leaves no file', async () => {
    let finishLookup!: () => void;
    const contacts = spyOnContacts().mockReturnValue(
      new Promise((resolve) => (finishLookup = () => resolve(CONTACTS))),
    );

    const request = upload('supplier');
    await request.startFile('0', 'invoice.pdf', 'application/pdf', PART);
    await vi.waitFor(() => expect(contacts).toHaveBeenCalled());
    await request.sendBytes(OVERFLOW);
    finishLookup();
    await request.endFile();
    const { body } = await request.finish();

    expect(uncaught.errors).toEqual([]);
    expect(body.errors?.[0].message).toContain('exceeds the 1000000 byte size limit');
    expect(storedFiles()).toEqual([]);
  });

  it('a correct document is stored with its contents', async () => {
    const reception = vi
      .spyOn(
        moduleRef.get(BusinessPartnerPortalSupplierDocumentReceptionService, { strict: false }),
        'main',
      )
      .mockResolvedValue(undefined as never);
    vi.spyOn(
      moduleRef.get(BusinessPartnerPortalFindSupplierDocumentByIdService, { strict: false }),
      'main',
    ).mockImplementation((id) => Promise.resolve({ id } as never));

    const request = upload('supplier');
    await request.startFile('0', 'invoice.pdf', 'application/pdf', Buffer.from('%PDF-'));
    await request.sendBytes(Buffer.from('1.7'));
    await request.endFile();
    const { body } = await request.finish();

    expect(body.errors).toBeUndefined();
    expect(uncaught.errors).toEqual([]);
    expect(reception).toHaveBeenCalledTimes(1);
    expect(storedFiles().map((path) => readFileSync(path, 'utf-8'))).toEqual(['%PDF-1.7']);
  });
});
