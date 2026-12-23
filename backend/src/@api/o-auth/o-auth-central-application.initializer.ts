/**
 * OAuthCentralApplicationInitializer — the part of the confidential central application that the
 * bootstrap seeder cannot own: it is off in production and its failures do not stop the boot.
 *
 * In `local-provider` mode every boot demands `OAUTH_APPLICATION_SECRET` and stores its hash in a
 * confidential `aurora` that has no secret (the state the upgrade migration leaves). Such an
 * application cannot authenticate, so the write replaces no value of an operator.
 *
 * `OnApplicationBootstrap` runs after every `OnModuleInit`, so after the boot migrations.
 */
import { OAuthApplicationTokenEndpointAuthMethodEnum } from '@api/graphql.js';
import {
  OAuthFindApplicationService,
  OAuthUpdateApplicationByIdHandler,
} from '@app/o-auth/application/index.js';
import { resolveAuthenticationMode } from '@aurora/modules/authentication/index.js';
import { DRIZZLE_CONNECTION, type HandlerMeta, WithSystemContext } from '@aurorajs.dev/core-back';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { type SQL, sql } from 'drizzle-orm';

interface OAuthLockingTransaction {
  execute(query: SQL): Promise<unknown>;
}

interface OAuthTransactionalConnection {
  transaction<T>(callback: (tx: OAuthLockingTransaction) => Promise<T>): Promise<T>;
}

// The literal code the upgrade migration makes confidential, not the seeder's configurable one.
const CENTRAL_APPLICATION_CODE = 'aurora';

@Injectable()
export class OAuthCentralApplicationInitializer implements OnApplicationBootstrap {
  private readonly logger = new Logger(OAuthCentralApplicationInitializer.name);

  constructor(
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: OAuthTransactionalConnection,
    private readonly configService: ConfigService,
    private readonly findApplicationService: OAuthFindApplicationService,
    private readonly updateApplicationHandler: OAuthUpdateApplicationByIdHandler,
  ) {}

  /** @rule BR-OAUTH-APPLICATION-003 */
  @WithSystemContext('o-auth.central-application-initializer')
  async onApplicationBootstrap(): Promise<void> {
    const mode = resolveAuthenticationMode(this.configService.get<string>('OAUTH_STRATEGY'));
    if (mode !== 'local-provider') return;

    const secret = this.configService.get<string>('OAUTH_APPLICATION_SECRET');
    if (!secret) {
      throw new Error('OAUTH_APPLICATION_SECRET is required when OAUTH_STRATEGY=local-provider');
    }

    await this.db.transaction(async (tx) => {
      // Several instances can boot at once: the lock makes "no secret yet" stay true until commit.
      await tx.execute(
        sql`SELECT pg_advisory_xact_lock(hashtext('o-auth.central-application-initializer'))`,
      );
      const handlerMeta: HandlerMeta = {
        timezone: process.env.TZ,
        repositoryOptions: { transaction: tx },
      };

      const application = await this.findApplicationService.main(
        { where: { code: { eq: CENTRAL_APPLICATION_CODE } } },
        {},
        handlerMeta,
      );
      if (
        !application ||
        application.tokenEndpointAuthMethod !==
          OAuthApplicationTokenEndpointAuthMethodEnum.CLIENT_SECRET_BASIC ||
        application.secret
      ) {
        return;
      }

      // The handler hashes the plaintext.
      await this.updateApplicationHandler.main(
        { id: application.id, secret },
        undefined,
        handlerMeta,
      );
      this.logger.log(`Secret stored for the application "${CENTRAL_APPLICATION_CODE}"`);
    });
  }
}
