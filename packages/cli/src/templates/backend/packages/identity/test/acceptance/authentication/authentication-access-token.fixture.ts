/**
 * Shared e2e fixture: a Bearer token the guard accepts.
 *
 * The guard only trusts a signed access token whose `o_auth_access_token` row (id = the `jti`
 * claim) is live, so a spec that needs a bearer must persist that row AND sign the token with the
 * real `JWT_SIGNER`. Test support, not production code: it sits under `test/acceptance/`, which
 * the packager excludes from the scaffold.
 */

import {
  BOOTSTRAP_OAUTH_APP_CODE,
  BOOTSTRAP_OAUTH_CLIENT_ID,
} from '@api/o-auth/o-auth-bootstrap.seeder.js';
import type { IJwtSigner } from '@aurora/modules/authentication/domain/ports/index.js';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { randomUUID } from 'node:crypto';

/**
 * Rows created by this module instance. Vitest isolates each spec file, so the list is per spec
 * and `deleteAccessTokenFixtures` needs no arguments beyond the connection.
 */
const createdIds: string[] = [];

export interface AccessTokenFixtureOptions {
  /** Account the token acts as (`sub`, and `account_id` of the row). */
  accountId: string;
  /** `OAuthClient.id` stored on the row. Defaults to the bootstrap client. */
  clientId?: string;
  /** `OAuthApplication.code` signed as `client_id` and `aud`. Defaults to the bootstrap application. */
  clientCode?: string;
  /** Real operator behind an impersonated token (`act.sub`). */
  actorId?: string;
  /** Overrides `JWT_ACCESS_TTL_SECONDS` for this token; a negative value mints an expired one. */
  ttlSeconds?: number;
}

export interface AccessTokenFixture {
  /** The signed JWT to send as `Authorization: Bearer <token>`. */
  token: string;
  /** Id of the persisted row, equal to the `jti` claim. */
  jti: string;
  expiresAt: Date;
}

/** Inserts the access-token row and signs the matching token through the real signer. */
export async function createAccessTokenFixture(
  db: NodePgDatabase,
  jwtSigner: IJwtSigner,
  options: AccessTokenFixtureOptions,
): Promise<AccessTokenFixture> {
  const jti = randomUUID();
  const clientId = options.clientId ?? BOOTSTRAP_OAUTH_CLIENT_ID;

  const signed = await jwtSigner.signAccess(
    {
      sub: options.accountId,
      jti,
      clientId: options.clientCode ?? BOOTSTRAP_OAUTH_APP_CODE,
      ...(options.actorId ? { act: { sub: options.actorId } } : {}),
    },
    options.ttlSeconds === undefined ? undefined : { ttlSeconds: options.ttlSeconds },
  );

  await db.execute(sql`
    INSERT INTO o_auth_access_token (id, client_id, account_id, is_revoked, expires_at, created_at)
    VALUES (${jti}, ${clientId}, ${options.accountId}, false, ${signed.expiresAt.toISOString()}, NOW())
  `);

  createdIds.push(jti);

  return { token: signed.token, jti, expiresAt: signed.expiresAt };
}

/** Removes every row created by `createAccessTokenFixture` in this spec file. */
export async function deleteAccessTokenFixtures(db: NodePgDatabase): Promise<void> {
  for (const id of createdIds.splice(0)) {
    await db.execute(sql`DELETE FROM o_auth_access_token WHERE id = ${id}`);
  }
}
