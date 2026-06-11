/**
 * Supplier-side adapter (o-auth territory) for the IOAuthApplicationProvisioner port.
 *
 * provision()  — Orchestrates the canonical 3-step sequence from o-auth-bootstrap.seeder.ts:
 *   1. OAuthCreateApplicationHandler  — creates the OAuthApplication (code, name, secret)
 *   2. OAuthCreateClientHandler       — creates the OAuthClient (AUTHORIZATION_CODE grant)
 *   3. OAuthCreateApplicationClientService — creates the M2M pivot linking them
 *
 * deprovision() — Mirror teardown (add-hub-app-deprovisioning, design D3/D4):
 *   All writes receive the SAME Sequelize transaction via `repositoryOptions.transaction`
 *   (design D6 — "transaction travels through the port"). Any throw rolls back the entire
 *   sequence atomically. The handler that calls this port owns the transaction boundary.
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
import { OAuthClientGrantTypeEnum } from '@api/graphql';
import { OAuthSequelizeAccessTokenRepository } from '@app/o-auth/access-token';
import {
  OAuthCreateApplicationHandler,
  OAuthSequelizeApplicationRepository,
} from '@app/o-auth/application';
import {
  OAuthCreateApplicationClientService,
  OAuthSequelizeApplicationClientRepository,
} from '@app/o-auth/application-client';
import { OAuthCreateClientHandler, OAuthSequelizeClientRepository } from '@app/o-auth/client';
import { OAuthSequelizeRefreshTokenRepository } from '@app/o-auth/refresh-token';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import { Operator } from '@aurorajs.dev/core-common';
import type {
  IOAuthApplicationProvisioner,
  OAuthProvisionInput,
  OAuthProvisionResult,
} from '@bridges/o-auth/application/ports';
import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { Op, Transaction } from 'sequelize';
import { generateApplicationSecret } from './generate-application-secret';

@Injectable()
export class OAuthApplicationProvisionerAdapter implements IOAuthApplicationProvisioner {
  constructor(
    private readonly createApplicationHandler: OAuthCreateApplicationHandler,
    private readonly createClientHandler: OAuthCreateClientHandler,
    private readonly createApplicationClientService: OAuthCreateApplicationClientService,
    // ─── repositories injected for deprovision() (design D3) ────────────────
    private readonly pivotRepo: OAuthSequelizeApplicationClientRepository,
    private readonly accessTokenRepo: OAuthSequelizeAccessTokenRepository,
    private readonly refreshTokenRepo: OAuthSequelizeRefreshTokenRepository,
    private readonly clientRepo: OAuthSequelizeClientRepository,
    private readonly applicationRepo: OAuthSequelizeApplicationRepository,
  ) {}

  /**
   * Provisions: OAuthApplication → OAuthClient (AUTHORIZATION_CODE) → pivot.
   *
   * Transaction threading (D3): the `options` object contains the Sequelize
   * transaction from HubCreateAppHandler.  All three service calls spread it
   * into their `repositoryOptions` so Sequelize joins them to the same transaction.
   */
  async provision(
    input: OAuthProvisionInput,
    options: RepositoryOptions,
  ): Promise<OAuthProvisionResult> {
    const handlerMeta = {
      timezone: process.env.TZ,
      repositoryOptions: { ...options },
    };

    const secret = generateApplicationSecret();

    // Step 1 — Create OAuthApplication (code = public client_id).
    // The handler carries @ApplySchema(OAuthApplicationFieldSchema) which bcrypt-hashes
    // `secret` via the password type handler before persisting. The plaintext is returned
    // in the credential bundle (see `return` below) and is NEVER re-readable from the stored
    // hash. BR-HUB-APP-003: one-time plaintext delivery reinforced.
    await this.createApplicationHandler.main(
      {
        id: input.applicationId,
        code: input.code,
        name: input.name,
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
        isActive: true,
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
   * safe inside a Sequelize transaction. Callers that omit it receive an
   * InternalServerErrorException immediately (fail-fast, no partial deletes).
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
   * Pattern: TokenRetentionService → repo.repository.destroy({ where, force: true, transaction }).
   */
  async deprovision(applicationId: string, options: RepositoryOptions): Promise<void> {
    const transaction = options.transaction as Transaction | undefined;

    // D6 contract — fail fast if called outside a transaction.
    if (!transaction) {
      throw new InternalServerErrorException('deprovision requires an active transaction');
    }

    // ── Step 1: resolve client IDs from pivot ─────────────────────────────────
    const pivotRows = await this.pivotRepo.get({
      queryStatement: { where: { applicationId } },
    });
    const allClientIds = this.extractClientIds(pivotRows);

    // ── Step 2: shared-client blast-radius guard ──────────────────────────────
    // Filter to only clients NOT referenced by any OTHER application's pivot row.
    // Shared clients survive; the link (pivot row) is removed but the client entity
    // and its tokens are left intact.
    const ownedClientIds = await this.filterOwnedClients(allClientIds, applicationId);

    // ── Step 3: resolve access token IDs for exclusively-owned clients ────────
    let accessTokenIds: string[] = [];
    if (ownedClientIds.length > 0) {
      const accessTokenRows = await this.accessTokenRepo.get({
        queryStatement: { where: { clientId: { [Operator.in]: ownedClientIds } } },
      });
      accessTokenIds = this.extractIds(accessTokenRows);
    }

    // ── Step 4: hard-delete refresh tokens (the renewal vector) ───────────────
    if (accessTokenIds.length > 0) {
      await this.refreshTokenRepo.repository.destroy({
        where: { accessTokenId: { [Op.in]: accessTokenIds } },
        force: true,
        transaction,
      });
    }

    // ── Step 5: hard-delete pivot rows (the link dies for ALL clients) ─────────
    await this.pivotRepo.repository.destroy({
      where: { applicationId },
      force: true,
      transaction,
    });

    // ── Step 6: hard-delete exclusively-owned client(s) ───────────────────────
    if (ownedClientIds.length > 0) {
      await this.clientRepo.repository.destroy({
        where: { id: { [Op.in]: ownedClientIds } },
        force: true,
        transaction,
      });
    }

    // ── Step 7: hard-delete the application itself ────────────────────────────
    await this.applicationRepo.repository.destroy({
      where: { id: applicationId },
      force: true,
      transaction,
    });
  }

  // ─── private helpers ──────────────────────────────────────────────────────

  /**
   * Returns the subset of `clientIds` that belong EXCLUSIVELY to `applicationId`
   * (not referenced by any other application in the pivot table).
   *
   * Shared clients are left out — the link dies when pivot rows are removed in
   * Step 5, but the client entity and its tokens survive.
   */
  private async filterOwnedClients(clientIds: string[], applicationId: string): Promise<string[]> {
    if (clientIds.length === 0) {
      return [];
    }

    // Query pivot for any row where clientId is in our set AND applicationId is NOT ours.
    const sharedRows = await this.pivotRepo.get({
      queryStatement: {
        where: {
          clientId: { [Operator.in]: clientIds },
          applicationId: { [Operator.notIn]: [applicationId] },
        },
      },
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
