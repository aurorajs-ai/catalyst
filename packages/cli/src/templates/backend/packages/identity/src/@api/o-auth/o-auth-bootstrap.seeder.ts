/**
 * OAuthBootstrapSeeder — creates the minimum OAuth records for the SPA login to work out of the
 * box: the `aurora` application as a CONFIDENTIAL client (`CLIENT_SECRET_BASIC`, the secret of
 * `OAUTH_APPLICATION_SECRET`: the backend of the SPA holds it), the AUTHORIZATION_CODE client the
 * SPA signs in through, and the pivot that links them.
 *
 * Seeds only an EMPTY `o_auth_application` table. On an initialized system it neither creates nor
 * reconciles anything: an operator who edited or deleted these rows keeps their decision. Existing
 * databases are moved to this shape by the `o-auth-confidential-central-application` data
 * migration and `OAuthCentralApplicationInitializer`, which stores the missing secret.
 *
 * Gate: only runs when BOOTSTRAP_SEED=true OR NODE_ENV !== 'production'.
 *
 * Registration: registered directly as a provider in OAuthModule. Because it is
 * a provider OF OAuthModule, it injects OAuthModule's own handlers/services via
 * standard intra-module DI — no exports needed.
 *
 * Ordering note: this seeder creates the OAuthClient that IamBootstrapSeeder (in IamModule) links
 * the admin account to by its literal id. `iam_account.client_id` has no foreign key, so the order
 * across modules does not matter.
 */

import {
  OAuthApplicationTokenEndpointAuthMethodEnum,
  OAuthClientGrantTypeEnum,
} from '@api/graphql.js';
import { OAuthCreateApplicationClientService } from '@app/o-auth/application-client/index.js';
import {
  OAuthCreateApplicationHandler,
  OAuthFindApplicationService,
} from '@app/o-auth/application/index.js';
import { OAuthCreateClientHandler } from '@app/o-auth/client/index.js';
import { bootstrapSeederIsEnabled } from '@aurora/services/index.js';
import { DRIZZLE_CONNECTION, type HandlerMeta, WithSystemContext } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';

/**
 * Minimal transaction-opening surface of the Drizzle connection this seeder needs (structural,
 * so unit tests mock it without Postgres). The callback-scoped `tx` travels through every
 * write's `handlerMeta.repositoryOptions.transaction`.
 */
interface OAuthTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

// ---------------------------------------------------------------------------
// Shared bootstrap constants — must match IamBootstrapSeeder exactly.
// Override with env vars before first production deployment.
// ---------------------------------------------------------------------------
export const BOOTSTRAP_OAUTH_APP_ID =
  process.env.BOOTSTRAP_OAUTH_APP_ID ?? '8bb03dc8-c97b-4e06-b1b0-3c62e108fd80';
export const BOOTSTRAP_OAUTH_APP_CODE = process.env.BOOTSTRAP_OAUTH_APP_CODE ?? 'aurora';
export const BOOTSTRAP_OAUTH_CLIENT_ID =
  process.env.BOOTSTRAP_OAUTH_CLIENT_ID ?? 'a0000000-0000-4000-8000-000000000011';

@Injectable()
export class OAuthBootstrapSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(OAuthBootstrapSeeder.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: OAuthTransactionalConnection,
    private readonly findApplicationService: OAuthFindApplicationService,
    private readonly createApplicationHandler: OAuthCreateApplicationHandler,
    private readonly createClientHandler: OAuthCreateClientHandler,
    private readonly createApplicationClientService: OAuthCreateApplicationClientService,
  ) {}

  /** @rule BR-OAUTH-APPLICATION-004 */
  @WithSystemContext('o-auth.bootstrap-seeder')
  async onApplicationBootstrap(): Promise<void> {
    if (!bootstrapSeederIsEnabled()) {
      this.logger.log(
        'OAuthBootstrapSeeder disabled (NODE_ENV=production and BOOTSTRAP_SEED not set)',
      );
      return;
    }

    this.logger.log('OAuthBootstrapSeeder starting...');

    try {
      // Empty-table gate: any application row means the system is already initialized.
      const anyApplication = await this.findApplicationService.main();
      if (anyApplication) {
        this.logger.log('OAuth applications already exist — nothing to seed');
        return;
      }

      const secret = process.env.OAUTH_APPLICATION_SECRET;
      if (!secret) {
        this.logger.warn('OAUTH_APPLICATION_SECRET is not set — nothing to seed');
        return;
      }

      // ONE transaction: a failure partway leaves the table empty, so the next boot retries
      // instead of the empty-table gate skipping a half-seeded installation forever.
      await this.db.transaction(async (tx) => {
        const handlerMeta: HandlerMeta = {
          timezone: process.env.TZ,
          repositoryOptions: { transaction: tx },
        };

        await this.seedOAuthApplication(secret, handlerMeta);
        await this.seedOAuthClient(handlerMeta);
        await this.seedOAuthApplicationClient(handlerMeta);
      });
      this.logger.log('OAuthBootstrapSeeder done.');
    } catch (err) {
      // Non-fatal: a seeder failure must not prevent the application from starting.
      this.logger.error(
        'OAuthBootstrapSeeder failed: ' + (err instanceof Error ? err.message : String(err)),
      );
    }
  }

  private async seedOAuthApplication(secret: string, handlerMeta: HandlerMeta): Promise<void> {
    this.logger.log('Creating OAuthApplication (confidential client)...');
    await this.createApplicationHandler.main(
      {
        id: BOOTSTRAP_OAUTH_APP_ID,
        code: BOOTSTRAP_OAUTH_APP_CODE,
        name: 'Aurora',
        tokenEndpointAuthMethod: OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC,
        secret,
        clientIds: [],
      },
      handlerMeta,
    );
  }

  private async seedOAuthClient(handlerMeta: HandlerMeta): Promise<void> {
    const frontendUrl = process.env.OAUTH_SIGN_IN_FRONTEND_URL ?? 'http://localhost:4200';

    this.logger.log('Creating OAuthClient (AUTHORIZATION_CODE grant)...');
    await this.createClientHandler.main(
      {
        id: BOOTSTRAP_OAUTH_CLIENT_ID,
        grantType: OAuthClientGrantTypeEnum.AUTHORIZATION_CODE,
        name: 'Aurora SPA Client',
        isMaster: true,
        isActive: true,
        scopeOptions: null,
        applicationIds: [],
        authUrl: null,
        redirect: `${frontendUrl}/auth/callback`,
        accessTokenLifetimeSeconds: null,
        refreshTokenLifetimeSeconds: null,
      },
      handlerMeta,
    );
  }

  private async seedOAuthApplicationClient(handlerMeta: HandlerMeta): Promise<void> {
    this.logger.log('Creating OAuthApplicationClient pivot...');
    await this.createApplicationClientService.main(
      {
        applicationId: BOOTSTRAP_OAUTH_APP_ID,
        clientId: BOOTSTRAP_OAUTH_CLIENT_ID,
      },
      handlerMeta,
    );
  }
}
