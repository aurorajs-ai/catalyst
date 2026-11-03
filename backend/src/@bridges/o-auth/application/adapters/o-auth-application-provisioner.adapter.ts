/**
 * Supplier-side adapter (o-auth territory) for the IOAuthApplicationProvisioner port.
 *
 * provision()  — Orchestrates the canonical 3-step sequence from o-auth-bootstrap.seeder.ts:
 *   1. OAuthCreateApplicationHandler  — creates the OAuthApplication (code, name, secret)
 *   2. OAuthCreateClientHandler       — creates the OAuthClient (AUTHORIZATION_CODE grant)
 *   3. OAuthCreateApplicationClientService — creates the M2M pivot linking them
 *
 * setActive()  — Flips `isActive` on the exclusively-owned clients (BR-HUB-APP-018), same
 *   transaction contract as deprovision().
 *
 * deprovision() — Mirror teardown (add-hub-app-deprovisioning, design D3/D4):
 *   All writes receive the SAME Drizzle `tx` handle via `repositoryOptions.transaction`
 *   (design D6 — "transaction travels through the port"; F1's
 *   DrizzleRepositoryBase.getConnection() consumes it). Any throw rolls back the entire
 *   sequence atomically. The handler that calls this port owns the transaction boundary
 *   (callback-scoped `db.transaction(async tx => ...)`).
 *   Hard-delete order: refresh tokens → pivot → client(s) → application.
 *   Access tokens are deliberately NOT deleted (D5 — left to expire via TokenRetentionService).
 *
 * Zero-leak variant: this adapter is registered AND exported in OAuthModule (not in
 * BridgesModule), so internal services (handler, service) never leak out.
 *
 * See: catalyst-cross-bounded-context-ports SKILL.md, "Alternative pattern: zero-leak".
 * See: openspec/changes/add-hub-oauth-provisioning/design.md, decision D2 + D3.
 * See: openspec/changes/add-hub-app-deprovisioning/design.md, decision D3 + D4.
 */
import {
  OAuthApplicationTokenEndpointAuthMethodEnum,
  OAuthClientGrantTypeEnum,
} from '@api/graphql.js';
import { OAuthDrizzleAccessTokenRepository } from '@app/o-auth/access-token/index.js';
import {
  OAuthCreateApplicationClientService,
  OAuthDrizzleApplicationClientRepository,
} from '@app/o-auth/application-client/index.js';
import {
  OAuthCreateApplicationHandler,
  OAuthDrizzleApplicationRepository,
} from '@app/o-auth/application/index.js';
import {
  OAuthCreateClientHandler,
  OAuthDrizzleClientRepository,
} from '@app/o-auth/client/index.js';
import { OAuthDrizzleRefreshTokenRepository } from '@app/o-auth/refresh-token/index.js';
import { generateApplicationSecret } from '@app/o-auth/shared/index.js';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import type {
  IOAuthApplicationProvisioner,
  OAuthProvisionInput,
  OAuthProvisionResult,
} from '../ports/index.js';

@Injectable()
export class OAuthApplicationProvisionerAdapter implements IOAuthApplicationProvisioner {
  constructor(
    private readonly createApplicationHandler: OAuthCreateApplicationHandler,
    private readonly createClientHandler: OAuthCreateClientHandler,
    private readonly createApplicationClientService: OAuthCreateApplicationClientService,
    // ─── repositories injected for deprovision() (design D3) ────────────────
    private readonly pivotRepo: OAuthDrizzleApplicationClientRepository,
    private readonly accessTokenRepo: OAuthDrizzleAccessTokenRepository,
    private readonly refreshTokenRepo: OAuthDrizzleRefreshTokenRepository,
    private readonly clientRepo: OAuthDrizzleClientRepository,
    private readonly applicationRepo: OAuthDrizzleApplicationRepository,
  ) {}

  /**
   * Provisions: OAuthApplication → OAuthClient (AUTHORIZATION_CODE) → pivot.
   *
   * Transaction threading (D3): the `options` object carries the Drizzle `tx`
   * handle from HubCreateAppHandler. All three service calls spread it into their
   * `repositoryOptions` so every write joins the same transaction (design D6).
   *
   * @rule BR-HUB-APP-014
   */
  async provision(
    input: OAuthProvisionInput,
    options: RepositoryOptions,
  ): Promise<OAuthProvisionResult> {
    // D6 contract — fail fast if called outside a transaction. Mirrors deprovision()'s guard:
    // this method is only safe inside the caller's transaction (callback-scoped Drizzle `tx`).
    if (!options.transaction) {
      throw new InternalServerErrorException('provision requires an active transaction');
    }

    const handlerMeta = {
      timezone: process.env.TZ,
      repositoryOptions: { ...options },
    };

    const secret = generateApplicationSecret();

    // Step 1 — Create OAuthApplication (code = public client_id).
    // The handler carries @ApplySchema({ schema: OAuthApplicationFieldSchema, operation: 'create' })
    // which bcrypt-hashes `secret` via the password type handler before persisting. The
    // plaintext is returned in the credential bundle (see `return` below) and is NEVER
    // re-readable from the stored hash. BR-HUB-APP-003: one-time plaintext delivery reinforced.
    await this.createApplicationHandler.main(
      {
        id: input.applicationId,
        code: input.code,
        name: input.name,
        // Satellites authenticate through their BFF with the secret returned in the bundle.
        tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC,
        secret,
        isMaster: false,
        clientIds: [],
      },
      handlerMeta,
    );

    // Step 2 — Create OAuthClient (AUTHORIZATION_CODE grant, empty scopeOptions)
    // Note: OAuthClient no longer holds a secret (removed in refactor b359028).
    await this.createClientHandler.main(
      {
        id: input.clientId,
        grantType: OAuthClientGrantTypeEnum.AUTHORIZATION_CODE,
        name: `${input.name} — Authorization Code Client`,
        isMaster: false,
        isActive: input.isActive,
        scopeOptions: [],
        applicationIds: [],
        authUrl: null,
        redirect: input.redirectUri,
        accessTokenLifetimeSeconds: null,
        refreshTokenLifetimeSeconds: null,
      },
      handlerMeta,
    );

    // Step 3 — Create pivot linking application ↔ client
    await this.createApplicationClientService.main(
      { applicationId: input.applicationId, clientId: input.clientId },
      handlerMeta,
    );

    return {
      applicationId: input.applicationId,
      code: input.code,
      secret,
      redirectUri: input.redirectUri,
    };
  }

  /**
   * Atomically deprovisions the OAuth identity linked to a HUB satellite app.
   *
   * MANUALLY MAINTAINED (add-hub-app-deprovisioning, design D3/D4).
   * Runs entirely on the caller's transaction (`options.transaction`).
   *
   * D6 contract: `options.transaction` MUST be present — this method is only
   * safe inside a transaction (the caller's Drizzle `tx` callback). Callers that
   * omit it receive an InternalServerErrorException immediately (fail-fast, no
   * partial deletes).
   *
   * @rule BR-HUB-APP-015
   *
   * Criteria chain (D4):
   *   1. Resolve clientIds via pivot (applicationId → clientIds)
   *   2. Filter out shared clients — clients referenced by OTHER applications
   *      are excluded from deletion and token collection (blast-radius guard).
   *   3. Resolve accessTokenIds via access-token table (owned clientIds only)
   *   4. Hard-delete refresh tokens WHERE accessTokenId IN accessTokenIds  — REVOKE
   *   5. Hard-delete pivot rows WHERE applicationId = applicationId
   *      (the link dies; shared clients survive)
   *   6. Hard-delete exclusively-owned clients WHERE id IN ownedClientIds
   *   7. Hard-delete application WHERE id = applicationId
   *
   * All id lists are resolved BEFORE any delete to avoid read-after-delete within
   * the same transaction. Access tokens are NOT deleted (D5).
   *
   * Drizzle port: `repo.delete({ queryStatement: { where(DSL) }, deleteOptions:
   * { transaction } })` — hard delete is the repository's only mode (the incumbent's
   * `force: true` has no counterpart), and the `tx` handle travels via deleteOptions.
   *
   * @rule BR-HUB-APP-015
   */
  async deprovision(applicationId: string, options: RepositoryOptions): Promise<void> {
    const transaction = options.transaction;

    // D6 contract — fail fast if called outside a transaction.
    if (!transaction) {
      throw new InternalServerErrorException('deprovision requires an active transaction');
    }

    // Reads must thread the SAME transaction as the writes below: they run inside the
    // caller's transaction boundary, so they must see any writes already made within it
    // (read-your-own-writes) and hold the same row-level locks as the deletes that follow.
    const handlerMeta = { repositoryOptions: { transaction } };

    // ── Steps 1–2: resolve client IDs from pivot + shared-client blast-radius guard ──
    // Only clients NOT referenced by any OTHER application's pivot row are owned.
    // Shared clients survive; the link (pivot row) is removed but the client entity
    // and its tokens are left intact.
    const ownedClientIds = await this.resolveOwnedClientIds(applicationId, transaction);

    // ── Step 3: resolve access token IDs for exclusively-owned clients ────────
    let accessTokenIds: string[] = [];
    if (ownedClientIds.length > 0) {
      const accessTokenRows = await this.accessTokenRepo.get({
        queryStatement: { where: { clientId: { in: ownedClientIds } } },
        handlerMeta,
      });
      accessTokenIds = this.extractIds(accessTokenRows);
    }

    // ── Step 4: hard-delete refresh tokens (the renewal vector) ───────────────
    if (accessTokenIds.length > 0) {
      await this.refreshTokenRepo.delete({
        queryStatement: { where: { accessTokenId: { in: accessTokenIds } } },
        deleteOptions: { transaction },
      });
    }

    // ── Step 5: hard-delete pivot rows (the link dies for ALL clients) ─────────
    await this.pivotRepo.delete({
      queryStatement: { where: { applicationId: { eq: applicationId } } },
      deleteOptions: { transaction },
    });

    // ── Step 6: hard-delete exclusively-owned client(s) ───────────────────────
    if (ownedClientIds.length > 0) {
      await this.clientRepo.delete({
        queryStatement: { where: { id: { in: ownedClientIds } } },
        deleteOptions: { transaction },
      });
    }

    // ── Step 7: hard-delete the application itself ────────────────────────────
    await this.applicationRepo.delete({
      queryStatement: { where: { id: { eq: applicationId } } },
      deleteOptions: { transaction },
    });
  }

  /**
   * Switches `isActive` on the OAuthClients exclusively owned by the application, inside
   * the caller's transaction. Clients shared with another application are left untouched
   * (same blast-radius guard as deprovision()). Every OAuth flow already rejects an
   * inactive client (BR-OAUTH-CLIENT-001), so this is what cuts or restores access.
   *
   * @rule BR-HUB-APP-018
   */
  async setActive(
    applicationId: string,
    isActive: boolean,
    options: RepositoryOptions,
  ): Promise<void> {
    const transaction = options.transaction;

    // D6 contract — fail fast if called outside a transaction.
    if (!transaction) {
      throw new InternalServerErrorException('setActive requires an active transaction');
    }

    const ownedClientIds = await this.resolveOwnedClientIds(applicationId, transaction);

    if (ownedClientIds.length === 0) {
      return;
    }

    await this.clientRepo.update(
      { isActive },
      {
        queryStatement: { where: { id: { in: ownedClientIds } } },
        updateOptions: { transaction },
      },
    );
  }

  // ─── private helpers ──────────────────────────────────────────────────────

  /**
   * Resolves the clients linked to `applicationId` through the pivot and keeps only those
   * it owns exclusively. Reads join the caller's transaction.
   */
  private async resolveOwnedClientIds(
    applicationId: string,
    transaction: RepositoryOptions['transaction'],
  ): Promise<string[]> {
    const pivotRows = await this.pivotRepo.get({
      queryStatement: { where: { applicationId: { eq: applicationId } } },
      handlerMeta: { repositoryOptions: { transaction } },
    });

    return this.filterOwnedClients(this.extractClientIds(pivotRows), applicationId, transaction);
  }

  /**
   * Returns the subset of `clientIds` that belong EXCLUSIVELY to `applicationId`
   * (not referenced by any other application in the pivot table).
   *
   * Shared clients are left out — the link dies when pivot rows are removed in
   * Step 5, but the client entity and its tokens survive.
   */
  private async filterOwnedClients(
    clientIds: string[],
    applicationId: string,
    transaction: RepositoryOptions['transaction'],
  ): Promise<string[]> {
    if (clientIds.length === 0) {
      return [];
    }

    // Query pivot for any row where clientId is in our set AND applicationId is NOT ours.
    const sharedRows = await this.pivotRepo.get({
      queryStatement: {
        where: {
          clientId: { in: clientIds },
          applicationId: { notIn: [applicationId] },
        },
      },
      handlerMeta: { repositoryOptions: { transaction } },
    });
    const sharedClientIds = new Set(this.extractClientIds(sharedRows));

    return clientIds.filter((id) => !sharedClientIds.has(id));
  }

  private extractClientIds(rows: { clientId?: string }[]): string[] {
    return (rows ?? []).map((r) => r.clientId).filter((id): id is string => Boolean(id));
  }

  private extractIds(rows: { id?: string }[]): string[] {
    return (rows ?? []).map((r) => r.id).filter((id): id is string => Boolean(id));
  }
}
