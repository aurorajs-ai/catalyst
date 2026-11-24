/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * MANUALLY MAINTAINED: strip of immutable fields before Obj.diff.
 *   - `code` is the OAuth client_id of the satellite — immutable after registration.
 *     Implements BR-HUB-APP-012: code uniqueness and namespace integrity must not be
 *     broken by an update payload.
 *   - `applicationId` is the 1:1 link to OAuthApplication — immutable after registration.
 *     Implements BR-HUB-APP-006 (unique owner) and BR-HUB-APP-009 (no re-linking).
 *
 * SECURITY DIVERGENCE — do NOT remove this block on regeneration.
 * `constraint` passes through hubSanitizeEagerLoads() before it reaches any service, the same
 * way the four hub/app READ paths do it. BR-HUB-APP-003 scopes that strip to the reads, and the
 * omission here was harmless only while `application` was the sole cross-BC relation: its
 * `secret` is `type: 'password'`, so an eager load leaked a bcrypt hash. `HubApp.accounts`
 * (cross-BC to IamAccount) removed that accident — `IamAccount` declares NO masked-type scalar,
 * so an eager load returns the whole row, `dPermissions` included, to a caller holding nothing
 * but `hub.app.update`. Found by the security review of change generate-cross-bc-drizzle-relations.
 *
 * MANUALLY MAINTAINED: `isActive` reaches the OAuth clients (BR-HUB-APP-018). When the
 * `Obj.diffAtomic` delta carries `isActive`, the HubApp write and the clients' switch
 * (`IOAuthApplicationProvisioner.setActive`) run in ONE Drizzle transaction; without it the
 * update path is unchanged and never touches o-auth.
 *
 * @rule BR-HUB-APP-003 BR-HUB-APP-006 BR-HUB-APP-009 BR-HUB-APP-012 BR-HUB-APP-018
 * (New rule — immutability of code/applicationId in HubApp update — will be promoted to
 * the catalog after /opsx:archive of change add-hub-app-edit.)
 */
import { HubApp, HubUpdateAppByIdInput } from '@api/graphql.js';
import { HubFindAppByIdService } from '@app/hub/app/application/find/hub-find-app-by-id.service.js';
import { HubUpdateAppByIdService } from '@app/hub/app/application/update/hub-update-app-by-id.service.js';
import { HubAppFieldSchema } from '@app/hub/app/domain/index.js';
import { hubAssertNoAccountsReference, hubSanitizeEagerLoads } from '@app/hub/app/shared/index.js';
import {
  ApplySchema,
  DRIZZLE_CONNECTION,
  EmitEvent,
  HandlerMeta,
  Obj,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import type { IOAuthApplicationProvisioner } from '@bridges/o-auth/application/index.js';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

/**
 * Minimal transaction-opening surface of the Drizzle connection this handler needs (kept
 * structural so unit tests mock it without a live Postgres). Same shape as the create handler.
 */
interface HubTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

@Injectable()
export class HubUpdateAppByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly updateByIdService: HubUpdateAppByIdService,
    private readonly findByIdService: HubFindAppByIdService,
    /* #region customizations */
    @Inject(OAUTH_APPLICATION_PROVISIONER)
    private readonly provisioner: IOAuthApplicationProvisioner,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: HubTransactionalConnection,
    /* #endregion customizations */
  ) {}

  @EmitEvent('hub.app.updated')
  @ApplySchema({ schema: HubAppFieldSchema, operation: 'update' })
  async main(
    payload: HubUpdateAppByIdInput,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<HubApp> {
    // Reject before sanitizing: a reference to `accounts` is an EXISTS oracle over IamAccount.
    hubAssertNoAccountsReference(constraint);

    const safeConstraint = hubSanitizeEagerLoads(constraint);
    const app = await this.findByIdService.main(payload.id, safeConstraint, handlerMeta);

    if (!app) {
      throw new NotFoundException(`HubApp with id: ${payload.id}, not found`);
    }

    // Strip immutable fields before delta computation so they are never persisted,
    // regardless of what the client sends. See JSDoc above for business-rule citations.
    delete (payload as Partial<HubUpdateAppByIdInput>).code;
    delete (payload as Partial<HubUpdateAppByIdInput>).applicationId;

    // HR-PERSISTENCE-001: compute this delta with Obj.diffAtomic, never Obj.diff.
    // Obj.diff recurses into arrays/objects and would emit only the changed
    // fragment, which then overwrites the whole column on persist (silent
    // data loss, reproduced twice in production) — see
    // blueprint/harness-rules/persistence-integrity.md.
    const dataToUpdate = Obj.diffAtomic(payload, app);

    const updateApp = (meta?: HandlerMeta): Promise<void> =>
      this.updateByIdService.main(
        {
          ...dataToUpdate,
          id: payload.id,
        },
        safeConstraint,
        meta,
      );

    // @rule BR-HUB-APP-018 — only a real isActive change reaches the OAuth clients, and it
    // does so atomically with the HubApp write: either both commit or neither does.
    if (dataToUpdate.isActive === undefined) {
      await updateApp(handlerMeta);
    } else {
      const isActive = dataToUpdate.isActive as boolean;

      await this.db.transaction(async (tx) => {
        const txMeta: HandlerMeta = {
          ...handlerMeta,
          timezone: handlerMeta?.timezone ?? process.env.TZ,
          repositoryOptions: { ...handlerMeta?.repositoryOptions, transaction: tx },
        };

        await updateApp(txMeta);
        await this.provisioner.setActive(
          app.applicationId,
          isActive,
          txMeta.repositoryOptions ?? {},
        );
      });
    }

    return await this.findByIdService.main(payload.id, safeConstraint, handlerMeta);
  }
}
