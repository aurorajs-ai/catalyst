/**
 * Supplier-side adapter (o-auth territory) for the IOAuthApplicationProvisioner port.
 *
 * Orchestrates the canonical 3-step sequence from o-auth-bootstrap.seeder.ts:
 *   1. OAuthCreateApplicationHandler  — creates the OAuthApplication (code, name, secret)
 *   2. OAuthCreateClientHandler       — creates the OAuthClient (AUTHORIZATION_CODE grant)
 *   3. OAuthCreateApplicationClientService — creates the M2M pivot linking them
 *
 * All three writes receive the SAME Sequelize transaction via `repositoryOptions.transaction`
 * (design D3 — "transaction travels through the port"). Any throw rolls back the entire
 * sequence atomically. The handler that calls this port owns the transaction boundary.
 *
 * Zero-leak variant: this adapter is registered AND exported in OAuthModule (not in
 * BridgesModule), so internal services (handler, service) never leak out.
 *
 * See: catalyst-cross-bounded-context-ports SKILL.md, "Alternative pattern: zero-leak".
 * See: openspec/changes/add-hub-oauth-provisioning/design.md, decision D2 + D3.
 */
import { OAuthClientGrantTypeEnum } from '@api/graphql';
import { OAuthCreateApplicationHandler } from '@app/o-auth/application';
import { OAuthCreateApplicationClientService } from '@app/o-auth/application-client';
import { OAuthCreateClientHandler } from '@app/o-auth/client';
import type { RepositoryOptions } from '@aurorajs.dev/core-back';
import type {
  IOAuthApplicationProvisioner,
  OAuthProvisionInput,
  OAuthProvisionResult,
} from '@bridges/o-auth/application/ports';
import { Injectable } from '@nestjs/common';
import { generateApplicationSecret } from './generate-application-secret';

@Injectable()
export class OAuthApplicationProvisionerAdapter implements IOAuthApplicationProvisioner {
  constructor(
    private readonly createApplicationHandler: OAuthCreateApplicationHandler,
    private readonly createClientHandler: OAuthCreateClientHandler,
    private readonly createApplicationClientService: OAuthCreateApplicationClientService,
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

    // Step 1 — Create OAuthApplication (code = public client_id)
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
}
