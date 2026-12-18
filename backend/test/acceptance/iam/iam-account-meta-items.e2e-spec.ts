/**
 * E2E — owner-writable `meta` lists (change `add-in-app-user-manual`, BR-IAM-ACCOUNT-009).
 *
 * Proves, through a fully-booted `AppModule`, a real database and the real HTTP pipeline, that
 * `iamAddMeMetaItems` and `iamRemoveMeMetaItems`:
 *
 *   - write only the token account's user, and only the list under a catalogued key: a REST body
 *     `id` / `meta` never selects a target nor reaches the write, and every other `meta` key is kept
 *   - add idempotently, remove by identity, and refuse a key outside the catalog or any malformed
 *     item for the whole request, leaving `meta` unchanged
 *   - need no permission, and are refused with 401 without a token (REST and GraphQL)
 *   - are visible through `iamMeAccount` right after the write (the cached principal is evicted)
 *
 * FIXTURE ISOLATION. Every account and user is owned by the suite, keyed to ids generated per run,
 * and removed in `afterAll`. Runs against the shared database: executed by the owner, not by CI.
 */

import { BOOTSTRAP_OAUTH_CLIENT_ID } from '@api/o-auth/o-auth-bootstrap.seeder.js';
import { JWT_SIGNER, type IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../../../src/app.module.js';
import {
  createAccessTokenFixture,
  deleteAccessTokenFixtures,
} from '../authentication/authentication-access-token.fixture.js';

describe('iam/account — owner meta lists (e2e)', () => {
  let app: INestApplication<App>;
  let db: NodePgDatabase;
  let jwtSigner: IJwtSigner;

  interface Principal {
    accountId: string;
    userId: string;
    token: string;
  }
  const principals: Principal[] = [];

  /** A fresh account (NO permissions) + user with the given meta; one per test. */
  const createPrincipal = async (meta: Record<string, unknown> | null): Promise<Principal> => {
    const accountId = randomUUID();
    const userId = randomUUID();
    await db.execute(sql`
      INSERT INTO iam_account (id, type, email, username, is_active, client_id, d_application_codes, d_permissions, d_tenants, created_at)
      VALUES (
        ${accountId}, 'USER', ${`e2e-meta-${accountId}@test.local`}, ${`e2e-meta-${accountId}`},
        true, ${BOOTSTRAP_OAUTH_CLIENT_ID}, ARRAY[]::varchar[], ${JSON.stringify({ all: [] })}::jsonb,
        ARRAY[]::uuid[], NOW()
      )
    `);
    await db.execute(sql`
      INSERT INTO iam_user (id, account_id, name, password, meta, created_at)
      VALUES (${userId}, ${accountId}, 'E2E Meta', 'not-a-real-hash', ${meta === null ? null : JSON.stringify(meta)}::jsonb, NOW())
    `);
    const { token } = await createAccessTokenFixture(db, jwtSigner, { accountId });
    const principal = { accountId, userId, token };
    principals.push(principal);
    return principal;
  };

  const userMeta = async (userId: string) => {
    const { rows } = await db.execute<{ meta: Record<string, unknown> | null; name: string }>(
      sql`SELECT meta, name FROM iam_user WHERE id = ${userId}`,
    );
    return rows[0];
  };

  const rest = (operation: 'add' | 'remove', token: string, body: Record<string, unknown>) =>
    request(app.getHttpServer())
      .post(`/iam/account/${operation}-me-meta-items`)
      .set('Authorization', `Bearer ${token}`)
      .set('Content-Type', 'application/json')
      .send(body);

  const graphql = (token: string | null, query: string, variables?: Record<string, unknown>) => {
    const req = request(app.getHttpServer()).post('/graphql');
    if (token) req.set('Authorization', `Bearer ${token}`);
    return req.set('Content-Type', 'application/json').send({ query, variables });
  };

  const ADD = `
    mutation ($payload: IamMeMetaItemsInput!) {
      iamAddMeMetaItems(payload: $payload)
    }
  `;
  const REMOVE = `
    mutation ($payload: IamMeMetaItemsInput!) {
      iamRemoveMeMetaItems(payload: $payload)
    }
  `;

  const me = (token: string) =>
    request(app.getHttpServer()).get('/iam/account/me').set('Authorization', `Bearer ${token}`);

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.listen(0, '127.0.0.1');

    db = moduleRef.get(DRIZZLE_CONNECTION, { strict: false });
    jwtSigner = moduleRef.get(JWT_SIGNER, { strict: false });
  }, 60_000);

  afterAll(async () => {
    try {
      if (db) {
        await deleteAccessTokenFixtures(db);
        for (const { accountId } of principals) {
          await db.execute(sql`DELETE FROM iam_user WHERE account_id = ${accountId}`);
          await db.execute(sql`DELETE FROM iam_account WHERE id = ${accountId}`);
        }
      }
    } finally {
      await app?.close();
    }
  }, 30_000);

  describe('add', () => {
    it('records a tour next to the other meta keys, with no permission', async () => {
      const owner = await createPrincipal({ theme: 'dark' });

      const res = await rest('add', owner.token, {
        key: 'tours',
        items: 'iam.account.list',
      }).expect(200);

      expect(res.body).toEqual(['iam.account.list']);
      expect((await userMeta(owner.userId)).meta).toEqual({
        theme: 'dark',
        tours: ['iam.account.list'],
      });
    });

    it('creates meta when the user has none, with a list of items, over GraphQL', async () => {
      const owner = await createPrincipal(null);

      const res = await graphql(owner.token, ADD, {
        payload: { key: 'tours', items: ['iam.account.list', 'iam.role.list'] },
      }).expect(200);

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.iamAddMeMetaItems).toEqual(['iam.account.list', 'iam.role.list']);
      expect((await userMeta(owner.userId)).meta).toEqual({
        tours: ['iam.account.list', 'iam.role.list'],
      });
    });

    it('is idempotent: adding the same tour twice leaves one entry', async () => {
      const owner = await createPrincipal({ theme: 'dark' });

      await rest('add', owner.token, { key: 'tours', items: 'iam.account.list' }).expect(200);
      const second = await rest('add', owner.token, {
        key: 'tours',
        items: ['iam.account.list', 'iam.role.list', 'iam.role.list'],
      }).expect(200);
      expect(second.body).toEqual(['iam.account.list', 'iam.role.list']);

      // Nothing new to add: no write, but the answer is still the current list.
      const third = await rest('add', owner.token, {
        key: 'tours',
        items: 'iam.role.list',
      }).expect(200);
      expect(third.body).toEqual(['iam.account.list', 'iam.role.list']);

      expect((await userMeta(owner.userId)).meta).toEqual({
        theme: 'dark',
        tours: ['iam.account.list', 'iam.role.list'],
      });
    });

    it('ignores an id and a meta in the REST body: only the token user changes, only the list', async () => {
      const owner = await createPrincipal({ theme: 'dark' });
      const bystander = await createPrincipal({ theme: 'light' });

      await rest('add', owner.token, {
        key: 'tours',
        items: 'iam.account.list',
        id: bystander.userId,
        userId: bystander.userId,
        accountId: bystander.accountId,
        meta: { managedBy: 'x', theme: 'hijacked' },
      }).expect(200);

      expect((await userMeta(owner.userId)).meta).toEqual({
        theme: 'dark',
        tours: ['iam.account.list'],
      });
      expect((await userMeta(bystander.userId)).meta).toEqual({ theme: 'light' });
    });

    it('rejects an id inside the GraphQL payload at document validation and writes nothing', async () => {
      const owner = await createPrincipal({ theme: 'dark' });

      const res = await graphql(owner.token, ADD, {
        payload: { key: 'tours', items: 'iam.account.list', id: owner.userId },
      });

      expect(res.body.errors).toBeDefined();
      expect(res.body.data?.iamAddMeMetaItems).toBeUndefined();
      expect((await userMeta(owner.userId)).meta).toEqual({ theme: 'dark' });
    });

    it.each([['managedBy'], ['theme'], ['__proto__']])(
      'refuses the key %s outside the catalog with 400 and leaves meta unchanged',
      async (key) => {
        const owner = await createPrincipal({ theme: 'dark', managedBy: 'hub' });

        const res = await rest('add', owner.token, { key, items: 'iam.account.list' }).expect(400);

        expect(res.body).toMatchObject({
          statusCode: 400,
          translation: 'iam.error.metaKeyNotWritable',
        });
        expect((await userMeta(owner.userId)).meta).toEqual({ theme: 'dark', managedBy: 'hub' });
      },
    );

    it.each([
      ['one segment', 'tour'],
      ['upper case', 'Iam.account.list'],
      ['five segments', 'a.b.c.d.e'],
      ['too long', `a.${'b'.repeat(119)}`],
      ['not a string', 7],
    ])('refuses a malformed tour (%s) with 400 and leaves meta unchanged', async (_label, item) => {
      const owner = await createPrincipal({ theme: 'dark' });

      const res = await rest('add', owner.token, { key: 'tours', items: item }).expect(400);

      expect(res.body).toMatchObject({ statusCode: 400, translation: 'iam.error.invalidMetaItem' });
      expect((await userMeta(owner.userId)).meta).toEqual({ theme: 'dark' });
    });

    it('refuses the whole request when one item of a list is malformed: no valid item is written', async () => {
      const owner = await createPrincipal({ theme: 'dark' });

      await rest('add', owner.token, {
        key: 'tours',
        items: ['iam.account.list', 'Bad Tour'],
      }).expect(400);

      expect((await userMeta(owner.userId)).meta).toEqual({ theme: 'dark' });
    });

    it('shows the recorded tour in iamMeAccount right after the write (principal cache evicted)', async () => {
      const owner = await createPrincipal({ theme: 'dark' });

      // Warm the cached principal first: a stale entry is what the write must evict.
      const before = await me(owner.token).expect(200);
      expect(before.body.user.meta?.tours).toBeUndefined();

      await rest('add', owner.token, { key: 'tours', items: 'iam.account.list' }).expect(200);

      const after = await me(owner.token).expect(200);
      expect(after.body.user.meta).toEqual({ theme: 'dark', tours: ['iam.account.list'] });
    });
  });

  describe('remove', () => {
    it('removes the tour by value and keeps the other keys and tours', async () => {
      const owner = await createPrincipal({
        theme: 'dark',
        tours: ['iam.account.list', 'iam.role.list'],
      });

      const res = await rest('remove', owner.token, {
        key: 'tours',
        items: 'iam.account.list',
      }).expect(200);

      expect(res.body).toEqual(['iam.role.list']);
      expect((await userMeta(owner.userId)).meta).toEqual({
        theme: 'dark',
        tours: ['iam.role.list'],
      });
    });

    it('removes a list of items over GraphQL', async () => {
      const owner = await createPrincipal({ tours: ['iam.account.list', 'iam.role.list'] });

      const res = await graphql(owner.token, REMOVE, {
        payload: { key: 'tours', items: ['iam.account.list', 'iam.role.list'] },
      }).expect(200);

      expect(res.body.errors).toBeUndefined();
      expect(res.body.data.iamRemoveMeMetaItems).toEqual([]);
      expect((await userMeta(owner.userId)).meta).toEqual({ tours: [] });
    });

    it('changes nothing when the item is not in the list, or the user has no list', async () => {
      const withList = await createPrincipal({ theme: 'dark', tours: ['iam.role.list'] });
      const withoutList = await createPrincipal({ theme: 'dark' });
      const withoutMeta = await createPrincipal(null);

      const answers = [];
      for (const owner of [withList, withoutList, withoutMeta]) {
        answers.push(
          (
            await rest('remove', owner.token, { key: 'tours', items: 'iam.account.list' }).expect(
              200,
            )
          ).body,
        );
      }
      // The answer is the list as stored: `[]` when the user has none.
      expect(answers).toEqual([['iam.role.list'], [], []]);

      expect((await userMeta(withList.userId)).meta).toEqual({
        theme: 'dark',
        tours: ['iam.role.list'],
      });
      expect((await userMeta(withoutList.userId)).meta).toEqual({ theme: 'dark' });
      expect((await userMeta(withoutMeta.userId)).meta).toBeNull();
    });

    it('ignores an id and a meta in the REST body: the bystander is untouched', async () => {
      const owner = await createPrincipal({ tours: ['iam.account.list'] });
      const bystander = await createPrincipal({ tours: ['iam.account.list'] });

      await rest('remove', owner.token, {
        key: 'tours',
        items: 'iam.account.list',
        id: bystander.userId,
        userId: bystander.userId,
        meta: { tours: ['forged'] },
      }).expect(200);

      expect((await userMeta(owner.userId)).meta).toEqual({ tours: [] });
      expect((await userMeta(bystander.userId)).meta).toEqual({ tours: ['iam.account.list'] });
    });

    it('refuses a key outside the catalog and a malformed item with 400', async () => {
      const owner = await createPrincipal({ managedBy: 'hub', tours: ['iam.account.list'] });

      await rest('remove', owner.token, { key: 'managedBy', items: 'hub' }).expect(400);
      await rest('remove', owner.token, {
        key: 'tours',
        items: ['iam.account.list', 'Bad'],
      }).expect(400);

      expect((await userMeta(owner.userId)).meta).toEqual({
        managedBy: 'hub',
        tours: ['iam.account.list'],
      });
    });

    it('shows the removal in iamMeAccount right after the write (principal cache evicted)', async () => {
      const owner = await createPrincipal({ tours: ['iam.account.list'] });
      await me(owner.token).expect(200);

      await rest('remove', owner.token, { key: 'tours', items: 'iam.account.list' }).expect(200);

      expect((await me(owner.token).expect(200)).body.user.meta).toEqual({ tours: [] });
    });
  });

  it('rejects an unauthenticated call with 401 and writes nothing', async () => {
    for (const operation of ['add', 'remove'] as const) {
      await request(app.getHttpServer())
        .post(`/iam/account/${operation}-me-meta-items`)
        .set('Content-Type', 'application/json')
        .send({ key: 'tours', items: 'iam.account.list' })
        .expect(401);
    }

    for (const query of [ADD, REMOVE]) {
      const res = await graphql(null, query, {
        payload: { key: 'tours', items: 'iam.account.list' },
      });
      // GraphQL carries the refusal in the body (HTTP 200) with the 401 inside the error.
      expect(res.body.errors[0].extensions).toMatchObject({
        code: 'UNAUTHENTICATED',
        originalError: { statusCode: 401 },
      });
      expect(res.body.data).toBeNull();
    }
  });
});
