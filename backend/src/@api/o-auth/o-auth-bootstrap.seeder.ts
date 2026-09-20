/**
 * OAuthBootstrapSeeder — creates the minimum OAuth records for local-provider
 * password-grant login to work out of the box.
 *
 * Idempotent: each entity is queried before creation. Re-running on every
 * boot is a no-op when the data already exists.
 *
 * Gate: only runs when BOOTSTRAP_SEED=true OR NODE_ENV !== 'production'.
 *
 * Registration: registered directly as a provider in OAuthModule. Because it is
 * a provider OF OAuthModule, it injects OAuthModule's own handlers/services via
 * standard intra-module DI — no exports needed.
 *
 * Ordering note: this seeder creates OAuthClient BEFORE IamBootstrapSeeder (which
 * runs in IamModule) creates the IamAccount that references it. OnApplicationBootstrap
 * order across modules is not guaranteed; if the account seeder runs first it will
 * succeed (the FK is set from a constant, not a live lookup) and the DB constraint
 * is safe because the OAuthClient FK is declared with `constraints: false` in the
 * Sequelize association — the DB allows the insert regardless of insertion order.
 */

import { OAuthClientGrantTypeEnum } from '@api/graphql.js';
import {
  OAuthCreateApplicationHandler,
  OAuthFindApplicationService,
  OAuthUpdateApplicationByIdHandler,
} from '@app/o-auth/application/index.js';
import {
  OAuthCreateApplicationClientService,
  OAuthFindApplicationClientByIdService,
} from '@app/o-auth/application-client/index.js';
import { OAuthCreateClientHandler, OAuthFindClientService } from '@app/o-auth/client/index.js';
import { bootstrapSeederIsEnabled } from '@aurora/services/index.js';
import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import * as bcrypt from 'bcrypt';

// ---------------------------------------------------------------------------
// Shared bootstrap constants — must match IamBootstrapSeeder exactly.
// Override with env vars before first production deployment.
// ---------------------------------------------------------------------------
export const BOOTSTRAP_OAUTH_APP_ID =
  process.env.BOOTSTRAP_OAUTH_APP_ID ?? '8bb03dc8-c97b-4e06-b1b0-3c62e108fd80';
export const BOOTSTRAP_OAUTH_APP_CODE = process.env.BOOTSTRAP_OAUTH_APP_CODE ?? 'aurora';
// PLAINTEXT secret presented by the frontend on the password grant.
// The create handler's @ApplySchema hashes it via the password type handler before storing.
// Must match the `oAuth.applicationSecret` in all frontend environment*.ts files.
// Override with env var in production (use a strong random value, NOT this dev default).
export const BOOTSTRAP_OAUTH_APP_SECRET =
  process.env.BOOTSTRAP_OAUTH_APP_SECRET ?? 'aurora-dev-secret';
export const BOOTSTRAP_OAUTH_CLIENT_ID =
  process.env.BOOTSTRAP_OAUTH_CLIENT_ID ?? '333910d9-394b-42d7-b3e0-0c7ae7a54478';

@Injectable()
export class OAuthBootstrapSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(OAuthBootstrapSeeder.name);

  constructor(
    private readonly findApplicationService: OAuthFindApplicationService,
    private readonly createApplicationHandler: OAuthCreateApplicationHandler,
    // Uses the UPDATE HANDLER (which carries @ApplySchema → hashes on write),
    // NOT the bare service (which has no hashing). Using the service would store
    // the plaintext and break bcrypt.compare on the next boot — the double-hash trap.
    private readonly updateApplicationByIdHandler: OAuthUpdateApplicationByIdHandler,
    private readonly findClientService: OAuthFindClientService,
    private readonly createClientHandler: OAuthCreateClientHandler,
    private readonly findApplicationClientByIdService: OAuthFindApplicationClientByIdService,
    private readonly createApplicationClientService: OAuthCreateApplicationClientService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (!bootstrapSeederIsEnabled()) {
      this.logger.log(
        'OAuthBootstrapSeeder disabled (NODE_ENV=production and BOOTSTRAP_SEED not set)',
      );
      return;
    }

    this.logger.log('OAuthBootstrapSeeder starting...');

    try {
      await this.seedOAuthApplication();
      await this.seedOAuthClient();
      await this.seedOAuthApplicationClient();
      this.logger.log('OAuthBootstrapSeeder done.');
    } catch (err) {
      // Non-fatal: a seeder failure must not prevent the application from starting.
      this.logger.error(
        'OAuthBootstrapSeeder failed: ' + (err instanceof Error ? err.message : String(err)),
      );
    }
  }

  private async seedOAuthApplication(): Promise<void> {
    const existing = await this.findApplicationService.main({
      where: { code: { eq: BOOTSTRAP_OAUTH_APP_CODE } },
    });
    if (existing) {
      // Reconcile the secret using bcrypt.compare:
      // - bcrypt.compare(plaintext, storedHash) === true → stored hash already matches the
      //   configured plaintext → healthy second boot, do nothing.
      // - bcrypt.compare(plaintext, storedHash) === false → stored value is a legacy pre-computed
      //   hash-literal or a genuinely drifted value → write exactly ONE hashing update.
      //
      // Routing the write through the UPDATE HANDLER (not the service) ensures the plaintext
      // is hashed by @ApplySchema before it is stored. A second boot after this update will
      // find bcrypt.compare true and skip the write — convergent and idempotent.
      const alreadyMatches = await bcrypt.compare(BOOTSTRAP_OAUTH_APP_SECRET, existing.secret);
      if (!alreadyMatches) {
        this.logger.log(
          'OAuthApplication secret drift — updating to the configured plaintext (will be hashed by handler)',
        );
        await this.updateApplicationByIdHandler.main({
          id: existing.id,
          secret: BOOTSTRAP_OAUTH_APP_SECRET,
        });
      } else {
        this.logger.debug('OAuthApplication already exists with the correct secret, skipping');
      }
      return;
    }

    this.logger.log('Creating OAuthApplication...');
    await this.createApplicationHandler.main({
      id: BOOTSTRAP_OAUTH_APP_ID,
      code: BOOTSTRAP_OAUTH_APP_CODE,
      name: 'Aurora',
      secret: BOOTSTRAP_OAUTH_APP_SECRET,
      isMaster: true,
      clientIds: [],
    });
  }

  private async seedOAuthClient(): Promise<void> {
    const exists = await this.safeFind(() =>
      this.findClientService.main({ where: { id: { eq: BOOTSTRAP_OAUTH_CLIENT_ID } } }),
    );
    if (exists) {
      this.logger.debug('OAuthClient already exists, skipping');
      return;
    }

    this.logger.log('Creating OAuthClient (PASSWORD grant)...');
    await this.createClientHandler.main({
      id: BOOTSTRAP_OAUTH_CLIENT_ID,
      grantType: OAuthClientGrantTypeEnum.PASSWORD,
      name: 'Aurora Password Grant Client',
      // Note: OAuthClient.secret was removed (refactor b359028/d5a0b48).
      // Authentication uses OAuthApplication.secret; the client is grant-type config only.
      isMaster: true,
      isActive: true,
      scopeOptions: null,
      applicationIds: [],
      authUrl: null,
      redirect: null,
      accessTokenLifetimeSeconds: null,
      refreshTokenLifetimeSeconds: null,
    });
  }

  private async seedOAuthApplicationClient(): Promise<void> {
    const exists = await this.safeFind(() =>
      this.findApplicationClientByIdService.main(
        BOOTSTRAP_OAUTH_APP_ID,
        BOOTSTRAP_OAUTH_CLIENT_ID,
        {},
      ),
    );
    if (exists) {
      this.logger.debug('OAuthApplicationClient pivot already exists, skipping');
      return;
    }

    this.logger.log('Creating OAuthApplicationClient pivot...');
    await this.createApplicationClientService.main({
      applicationId: BOOTSTRAP_OAUTH_APP_ID,
      clientId: BOOTSTRAP_OAUTH_CLIENT_ID,
    });
  }

  // ─── Helpers ───────────────────────────────────────────────────────────────

  /**
   * Runs a find query and returns true if the entity exists.
   * Aurora repositories return null when not found — !!result handles that.
   * Genuine infrastructure errors are intentionally allowed to propagate so
   * they surface as real failures instead of being silently swallowed.
   */
  private async safeFind(fn: () => Promise<unknown>): Promise<boolean> {
    const result = await fn();
    return !!result;
  }
}
