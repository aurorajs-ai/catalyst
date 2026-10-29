import { pgTable, text, uuid } from 'drizzle-orm/pg-core';
import { generateKeyPairSync } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Crypt } from '../../../../domain/shared/crypt.js';
import { ApplySchema } from '../../../../modules/type-handlers/decorators/apply-schema.decorator.js';
import { FieldSchema } from '../../../../modules/type-handlers/shared/type-handler.types.js';
import { DrizzleCriteria } from '../drizzle.criteria.js';
import { DrizzleCatalystRepository } from './drizzle-catalyst.repository.js';

/**
 * Round trip through a REAL `DrizzleCatalystRepository`: a handler decorated with
 * `@ApplySchema` writes an `encrypted` field, the persisted column is read back through the
 * repository (bypassing `@Format`'s masking — this simulates the server-side raw read `secret`
 * already relies on), and the ciphertext decrypts to the original plaintext. A second step
 * proves an update that omits the key never touches it in the compiled SET, and a third proves
 * an update that SENDS a new plaintext persists exactly one encryption of it.
 *
 * Fixture shape mirrors `drizzle-catalyst.repository.spec.ts` (fake thenable builder + fake `db`),
 * duplicated locally rather than imported — those helpers are module-private consts there.
 */

const secrets = pgTable('secrets', {
  id: uuid('id').primaryKey(),
  name: text('name'),
  mailboxPassword: text('mailbox_password'),
});

const EncryptedFieldSchema: FieldSchema[] = [
  { name: 'id', type: 'id', nullable: false },
  { name: 'name', type: 'varchar', nullable: true, maxLength: 128 },
  { name: 'mailboxPassword', type: 'encrypted', nullable: true, maxLength: 200 },
];

interface SecretModel {
  id: string;
  name: string | null;
  mailboxPassword: string | null;
}

class TestRepository extends DrizzleCatalystRepository<SecretModel> {}

function createThenableBuilder(result: unknown, calls: Record<string, unknown[][]> = {}) {
  const record = (name: string, args: unknown[]) => {
    (calls[name] ??= []).push(args);
    return builder;
  };
  const builder: any = {
    select: (...args: unknown[]) => record('select', args),
    from: (...args: unknown[]) => record('from', args),
    where: (...args: unknown[]) => record('where', args),
    orderBy: (...args: unknown[]) => record('orderBy', args),
    groupBy: (...args: unknown[]) => record('groupBy', args),
    limit: (...args: unknown[]) => record('limit', args),
    offset: (...args: unknown[]) => record('offset', args),
    values: (...args: unknown[]) => record('values', args),
    set: (...args: unknown[]) => record('set', args),
    onConflictDoUpdate: (...args: unknown[]) => record('onConflictDoUpdate', args),
    onConflictDoNothing: (...args: unknown[]) => record('onConflictDoNothing', args),
    returning: (...args: unknown[]) => record('returning', args),
    then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
      Promise.resolve(result).then(resolve, reject),
  };
  return { builder, calls };
}

function createRepo({ row = null as unknown, builderResult = [] as unknown } = {}) {
  const { builder, calls: builderCalls } = createThenableBuilder(builderResult);
  // The pre-read is a core select; `row` is what it finds, `builderResult` what a write returns.
  const { builder: readBuilder } = createThenableBuilder(row ? [row] : [], builderCalls);
  const db = {
    select: readBuilder.select,
    insert: vi.fn().mockReturnValue(builder),
    update: vi.fn().mockReturnValue(builder),
  };
  const repo = new TestRepository();
  Object.assign(repo, {
    db,
    table: secrets,
    queryKey: 'secrets',
    criteria: new DrizzleCriteria(),
    aggregateName: 'Secret',
    auditingRunner: { create: vi.fn() },
  });
  return { repo, db, builderCalls };
}

const RECORD_ID = '44444444-4444-4444-8444-444444444444';

describe('DrizzleCatalystRepository — encrypted field round trip', () => {
  let tmpKeysDir: string;
  let previousPublicKeyPath: string | undefined;
  let previousPrivateKeyPath: string | undefined;

  beforeAll(() => {
    previousPublicKeyPath = process.env.OAUTH_PUBLIC_KEY_PATH;
    previousPrivateKeyPath = process.env.OAUTH_PRIVATE_KEY_PATH;

    tmpKeysDir = mkdtempSync(join(tmpdir(), 'aurora-repo-encrypted-round-trip-keys-'));
    const { publicKey, privateKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    const publicKeyPath = join(tmpKeysDir, 'oauth-public.key');
    const privateKeyPath = join(tmpKeysDir, 'oauth-private.key');
    writeFileSync(publicKeyPath, publicKey);
    writeFileSync(privateKeyPath, privateKey);

    process.env.OAUTH_PUBLIC_KEY_PATH = publicKeyPath;
    process.env.OAUTH_PRIVATE_KEY_PATH = privateKeyPath;
  });

  afterAll(() => {
    if (previousPublicKeyPath === undefined) delete process.env.OAUTH_PUBLIC_KEY_PATH;
    else process.env.OAUTH_PUBLIC_KEY_PATH = previousPublicKeyPath;

    if (previousPrivateKeyPath === undefined) delete process.env.OAUTH_PRIVATE_KEY_PATH;
    else process.env.OAUTH_PRIVATE_KEY_PATH = previousPrivateKeyPath;

    rmSync(tmpKeysDir, { recursive: true, force: true });
  });

  it('stores ciphertext, decryptable to the plaintext, and leaves it byte-identical when a later update omits the key', async () => {
    const plaintext = 'mailbox-credential-Sentinel-123!';

    // ── step 1: create, through a handler decorated exactly like a generated create handler ──
    class CreateHandler {
      constructor(private readonly repo: TestRepository) {}

      @ApplySchema({ schema: EncryptedFieldSchema, operation: 'create' })
      async main(payload: Record<string, unknown>): Promise<void> {
        await this.repo.create(payload as unknown as SecretModel);
      }
    }

    const { repo: createRepoInstance, builderCalls: createCalls } = createRepo({
      row: null, // no existing row with this id — the pre-check finds nothing
      builderResult: [{ id: RECORD_ID }],
    });
    const createHandler = new CreateHandler(createRepoInstance);

    await createHandler.main({ id: RECORD_ID, name: 'Ana', mailboxPassword: plaintext });

    const [insertedRow] = createCalls.values[0] as [Record<string, unknown>];
    const storedCiphertext = insertedRow.mailboxPassword as string;

    // stored value differs from the plaintext…
    expect(storedCiphertext).not.toBe(plaintext);
    // …and decrypts back to it with the framework's private key (acceptance criterion 2).
    expect(Crypt.decryptWithAuroraPrivateKey(storedCiphertext)).toBe(plaintext);

    // ── read back through the repository (raw read, bypassing @Format's masking) ──
    const { repo: readRepoInstance } = createRepo({
      row: { id: RECORD_ID, name: 'Ana', mailboxPassword: storedCiphertext },
    });
    const readBack = await readRepoInstance.findById(RECORD_ID);

    // this only proves the fake `db.query.findFirst` echoes the row it was stubbed with —
    // it is fixture plumbing, not evidence that encryption happened; the decrypt assertion
    // right below it is the real proof that the stored value is the plaintext's ciphertext.
    expect(readBack!.mailboxPassword).toBe(storedCiphertext);
    expect(Crypt.decryptWithAuroraPrivateKey(readBack!.mailboxPassword!)).toBe(plaintext);

    // ── step 2: update-by-id WITHOUT the encrypted key — must stay byte-identical ──
    class UpdateHandler {
      constructor(private readonly repo: TestRepository) {}

      @ApplySchema({ schema: EncryptedFieldSchema, operation: 'update' })
      async main(payload: Record<string, unknown>): Promise<void> {
        await this.repo.updateById(payload as unknown as SecretModel);
      }
    }

    const { repo: updateRepoInstance, builderCalls: updateCalls } = createRepo({
      row: { id: RECORD_ID, name: 'Ana', mailboxPassword: storedCiphertext },
      builderResult: [{ id: RECORD_ID }],
    });
    const updateHandler = new UpdateHandler(updateRepoInstance);

    await updateHandler.main({ id: RECORD_ID, name: 'Ana Updated' });

    const [updateSet] = updateCalls.set[0] as [Record<string, unknown>];
    // the captured SET never carries the omitted key (acceptance criterion 5) —
    // the stored ciphertext is neither re-encrypted nor cleared.
    expect(updateSet).not.toHaveProperty('mailboxPassword');
    expect(updateSet).toHaveProperty('name', 'Ana Updated');
  });

  it('update with a new plaintext persists exactly one encryption of it, not a double encryption', async () => {
    const originalPlaintext = 'mailbox-credential-original-456!';
    const newPlaintext = 'mailbox-credential-rotated-789!';

    class CreateHandler {
      constructor(private readonly repo: TestRepository) {}

      @ApplySchema({ schema: EncryptedFieldSchema, operation: 'create' })
      async main(payload: Record<string, unknown>): Promise<void> {
        await this.repo.create(payload as unknown as SecretModel);
      }
    }

    const { repo: createRepoInstance, builderCalls: createCalls } = createRepo({
      row: null,
      builderResult: [{ id: RECORD_ID }],
    });
    await new CreateHandler(createRepoInstance).main({
      id: RECORD_ID,
      name: 'Ana',
      mailboxPassword: originalPlaintext,
    });
    const [insertedRow] = createCalls.values[0] as [Record<string, unknown>];
    const originalCiphertext = insertedRow.mailboxPassword as string;

    class UpdateHandler {
      constructor(private readonly repo: TestRepository) {}

      @ApplySchema({ schema: EncryptedFieldSchema, operation: 'update' })
      async main(payload: Record<string, unknown>): Promise<void> {
        await this.repo.updateById(payload as unknown as SecretModel);
      }
    }

    const { repo: updateRepoInstance, builderCalls: updateCalls } = createRepo({
      row: { id: RECORD_ID, name: 'Ana', mailboxPassword: originalCiphertext },
      builderResult: [{ id: RECORD_ID }],
    });
    await new UpdateHandler(updateRepoInstance).main({
      id: RECORD_ID,
      mailboxPassword: newPlaintext,
    });

    const [updateSet] = updateCalls.set[0] as [Record<string, unknown>];
    const persistedCiphertext = updateSet.mailboxPassword as string;

    // exactly one encryption of the new plaintext: decrypting the SET value once must
    // recover it verbatim. A double-encrypted or identity-passthrough sanitize breaks this.
    expect(Crypt.decryptWithAuroraPrivateKey(persistedCiphertext)).toBe(newPlaintext);
    expect(persistedCiphertext).not.toBe(newPlaintext);
    expect(persistedCiphertext).not.toBe(originalCiphertext);
  });

  it('encrypts the SAME plaintext to a different stored value on a second, independent record', async () => {
    const plaintext = 'same-mailbox-credential';

    class CreateHandler {
      constructor(private readonly repo: TestRepository) {}

      @ApplySchema({ schema: EncryptedFieldSchema, operation: 'create' })
      async main(payload: Record<string, unknown>): Promise<void> {
        await this.repo.create(payload as unknown as SecretModel);
      }
    }

    const RECORD_ID_A = '55555555-5555-4555-8555-555555555555';
    const RECORD_ID_B = '66666666-6666-4666-8666-666666666666';

    const { repo: repoA, builderCalls: callsA } = createRepo({
      row: null,
      builderResult: [{ id: RECORD_ID_A }],
    });
    await new CreateHandler(repoA).main({ id: RECORD_ID_A, mailboxPassword: plaintext });
    const [rowA] = callsA.values[0] as [Record<string, unknown>];

    const { repo: repoB, builderCalls: callsB } = createRepo({
      row: null,
      builderResult: [{ id: RECORD_ID_B }],
    });
    await new CreateHandler(repoB).main({ id: RECORD_ID_B, mailboxPassword: plaintext });
    const [rowB] = callsB.values[0] as [Record<string, unknown>];

    expect(rowA.mailboxPassword).not.toBe(rowB.mailboxPassword);
  });
});
