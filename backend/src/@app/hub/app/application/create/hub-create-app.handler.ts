/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED BLOCK (design D3 — first multi-write transaction):
 *   The transaction ORIGINATES here and TRAVELS THROUGH THE PORT.
 *   Pattern for reuse: open the transaction in the handler that owns the use case;
 *   thread it as `repositoryOptions.transaction` through every service and cross-BC port;
 *   the port contract takes `RepositoryOptions` so the transaction crosses the BC boundary
 *   without leaking Sequelize types into the consumer.
 *
 *   Any throw inside the callback rolls back the entire sequence — HubApp + OAuthApplication
 *   + OAuthClient + pivot — leaving no orphan rows (atomicity, correctness-over-throughput).
 *
 * @see openspec/changes/add-hub-oauth-provisioning/design.md — decision D3
 */
import { HubApp, HubAppCredentials, HubCreateAppInput } from '@api/graphql';
import { HubCreateAppService, HubFindAppByIdService } from '@app/hub/app';
import { HubAppFieldSchema } from '@app/hub/app/domain';
import type { IOAuthApplicationProvisioner } from '@bridges/o-auth/application/ports';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application/ports/o-auth-application-provisioner.token';
import { ApplySchema, EmitEvent, HandlerMeta } from '@aurorajs.dev/core-back';
import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { randomUUID } from 'node:crypto';
import { Sequelize } from 'sequelize-typescript';
import { validateRedirectUri } from '@bridges/o-auth/application/adapters/validate-redirect-uri';

@Injectable()
export class HubCreateAppHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly createService: HubCreateAppService,
    private readonly findByIdService: HubFindAppByIdService,
    // ———————————————————————————————————————————————————————————————————————————
    // MANUALLY MAINTAINED: cross-BC provisioner (zero-leak port, design D2/D3)
    // ———————————————————————————————————————————————————————————————————————————
    @Inject(OAUTH_APPLICATION_PROVISIONER)
    private readonly provisioner: IOAuthApplicationProvisioner,
    private readonly sequelize: Sequelize,
  ) {}

  @EmitEvent('hub.app.created')
  @ApplySchema(HubAppFieldSchema)
  async main(payload: HubCreateAppInput, handlerMeta?: HandlerMeta): Promise<HubApp> {
    // ————————————————————————————————————————————————————————————————————————
    // MANUALLY MAINTAINED: validate redirectUri before opening the transaction
    // ————————————————————————————————————————————————————————————————————————
    validateRedirectUri(payload.redirectUri);

    // ————————————————————————————————————————————————————————————————————————
    // MANUALLY MAINTAINED: fail fast if APP_URL is not configured.
    // APP_URL = this central backend's public base URL.
    // Satellites consume it as OAUTH_HUB_SERVER_URL in their .env.
    // hubServerUrl is shown once in the credential bundle — an empty value
    // produces a broken .env for the operator. Throw before opening the
    // transaction so no rows are written under a misconfigured environment.
    // ————————————————————————————————————————————————————————————————————————
    const hubServerUrl = process.env.APP_URL;
    if (!hubServerUrl) {
      throw new InternalServerErrorException(
        'APP_URL environment variable is not set. Cannot build the credential bundle hubServerUrl (satellite env: OAUTH_HUB_SERVER_URL).',
      );
    }

    // A stable clientId for the OAuthClient; derived here so both writes share
    // the same pair (applicationId ↔ clientId) atomically.
    const clientId = randomUUID();

    // ————————————————————————————————————————————————————————————————————————
    // MANUALLY MAINTAINED: Sequelize transaction — all writes join this transaction.
    // Any throw inside the callback rolls the whole operation back (atomicity).
    // D3: transaction originates here, travels through the port as repositoryOptions.transaction.
    // ————————————————————————————————————————————————————————————————————————
    let credentialBundle: { applicationId: string; code: string; secret: string; redirectUri: string } | undefined;

    await this.sequelize.transaction(async (t) => {
      const txOptions: HandlerMeta = {
        ...handlerMeta,
        timezone: handlerMeta?.timezone ?? process.env.TZ,
        repositoryOptions: {
          ...handlerMeta?.repositoryOptions,
          transaction: t,
        },
      };

      // 1. Persist HubApp (joins the transaction)
      await this.createService.main(payload, txOptions);

      // 2. Provision OAuthApplication + OAuthClient + pivot atomically
      credentialBundle = await this.provisioner.provision(
        {
          applicationId: payload.applicationId,
          clientId,
          code: payload.code as string,
          name: payload.name as string,
          redirectUri: payload.redirectUri as string,
        },
        txOptions.repositoryOptions ?? {},
      );
    });

    // 3. Fetch the committed HubApp post-transaction with the application association
    //    included so the create response is complete. The read runs post-commit because
    //    SequelizeCatalystRepository.findById passes repositoryOptions as a second arg
    //    to Model.findOne (which Sequelize silently ignores), meaning the transaction
    //    cannot be threaded through to the read path. Post-commit, both hub_app and
    //    o_auth_application are visible to any connection so the join succeeds.
    const app = await this.findByIdService.main(
      payload.id,
      { include: [{ association: 'application' }] },
      handlerMeta,
    );

    // ————————————————————————————————————————————————————————————————————————
    // MANUALLY MAINTAINED: attach one-time credential bundle (D4).
    // credentials is populated ONLY on the create response; all reads return null.
    // The secret is never stored; copy before closing the dialog.
    //
    // FIX: We return a plain object instead of mutating the Sequelize model
    // instance. @Format serializes via JSON.parse(JSON.stringify(record)) which
    // triggers Sequelize .toJSON() → .get({ plain: true }) → only dataValues
    // survive. A runtime-assigned property on the model instance is NOT in
    // dataValues and is therefore stripped before the GraphQL response is built.
    //
    // JSON.parse(JSON.stringify(app)) extracts the same plain-object snapshot
    // that @Format would produce; spreading credentials on top puts the bundle
    // in the plain object so it survives the decorator's serialization pass.
    // ————————————————————————————————————————————————————————————————————————
    const plainApp = JSON.parse(JSON.stringify(app)) as HubApp;

    const credentials: HubAppCredentials | null = credentialBundle
      ? {
          hubServerUrl,
          code: credentialBundle.code,
          secret: credentialBundle.secret,
          redirectUri: credentialBundle.redirectUri,
        }
      : null;

    return { ...plainApp, credentials };
  }
}
