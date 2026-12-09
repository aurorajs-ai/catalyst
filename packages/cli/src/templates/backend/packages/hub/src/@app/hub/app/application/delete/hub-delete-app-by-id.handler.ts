/**
 * @aurora-catalyst-generated
 * @source blueprint/hub/app.module.yaml
 *
 * MANUALLY MAINTAINED BLOCK (design D6 — atomic OAuth deprovisioning on delete):
 *   The transaction ORIGINATES here and TRAVELS THROUGH THE PORT (mirror of
 *   HubCreateAppHandler's D3 block). Pattern for reuse:
 *     1. Read the HubApp BEFORE opening the transaction (fail fast on NotFound,
 *        capture applicationId for the provisioner).
 *     2. Open a Drizzle transaction (callback-scoped `db.transaction`).
 *     3. Inside the callback: deprovision OAuth identity → delete HubApp.
 *        Both writes join the same transaction — any throw rolls everything back.
 *     4. Return the pre-fetched app (post-commit read not required; app is already gone).
 *
 *   Single-owner invariant: this handler is the ONLY route that deprovisions a
 *   satellite OAuth identity (HR-BRIDGES-002 / BR-HUB-APP derogated + new rules).
 *
 *   Read transactionality: the Drizzle engine DOES thread
 *   `repositoryOptions.transaction` through reads (DrizzleRepositoryBase.
 *   getConnection() — same mechanism as writes; there is no platform limitation).
 *   - The Step-1 findByIdService read is non-transactional BY DESIGN: it runs
 *     BEFORE the transaction opens, so a missing app fails fast (NotFound)
 *     without ever opening a TX.
 *   - The deleteByIdService call receives txMeta, so its internal existence
 *     read AND the destroy both join the TX (as do the IAM removals below).
 *   A concurrent delete can still win between the pre-TX read and the TX: the
 *   in-TX existence read then throws NotFoundException, rolling this TX back
 *   (deprovision writes included) — a safe outcome (idempotent net result:
 *   rows gone, deleted once by the winner).
 *
 * @see openspec/changes/add-hub-app-deprovisioning/design.md — decisions D2, D4, D6
 */
import { HubApp } from '@api/graphql.js';
// Deep service imports (NOT the '@app/hub/app' barrel) — see
// hub-create-app.handler.ts: self-barrel imports break under the hub e2e
// specs' deep-import-first module order (undefined entry in HubAppHandlers).
import { HubDeleteAppByIdService } from '@app/hub/app/application/delete/hub-delete-app-by-id.service.js';
import { HubFindAppByIdService } from '@app/hub/app/application/find/hub-find-app-by-id.service.js';
import { HubAppFieldSchema, hubAppAccessPermissionName } from '@app/hub/app/domain/index.js';
import { hubAssertNoAccountsReference } from '@app/hub/app/shared/functions/hub-assert-no-accounts-reference.function.js';
import { hubSanitizeEagerLoads } from '@app/hub/app/shared/functions/hub-sanitize-eager-loads.function.js';
import {
  DRIZZLE_CONNECTION,
  EmitEvent,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import type { IIamBoundedContextWriter } from '@bridges/iam/bounded-context/index.js';
import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context/index.js';
import type { IIamPermissionWriter } from '@bridges/iam/permission/index.js';
import { IAM_PERMISSION_WRITER } from '@bridges/iam/permission/index.js';
import type { IOAuthApplicationProvisioner } from '@bridges/o-auth/application/index.js';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application/index.js';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';

/**
 * Minimal transaction-opening surface of the Drizzle connection this handler
 * needs (kept structural so unit tests mock it without a live Postgres).
 */
interface HubTransactionalConnection {
  transaction<T>(callback: (tx: unknown) => Promise<T>): Promise<T>;
}

@Injectable()
export class HubDeleteAppByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: HubDeleteAppByIdService,
    private readonly findByIdService: HubFindAppByIdService,
    /* #region customizations */
    @Inject(OAUTH_APPLICATION_PROVISIONER)
    private readonly provisioner: IOAuthApplicationProvisioner,
    @Inject(DRIZZLE_CONNECTION)
    private readonly db: HubTransactionalConnection,
    // ─────────────────────────────────────────────────────────────────────────
    // MANUALLY MAINTAINED: cross-BC IAM writer ports (H2.5, design D4)
    // Leaf-first deprovision: permission_role pivots → permission → bounded_context
    // ─────────────────────────────────────────────────────────────────────────
    @Inject(IAM_PERMISSION_WRITER)
    private readonly permissionWriter: IIamPermissionWriter,
    @Inject(IAM_BOUNDED_CONTEXT_WRITER)
    private readonly boundedContextWriter: IIamBoundedContextWriter,
    /* #endregion customizations */
  ) {}

  @EmitEvent('hub.app.deleted')
  @Format(HubAppFieldSchema)
  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<HubApp> {
    // Reject before sanitizing, and before the transaction below: a reference to `accounts` is an
    // EXISTS oracle over IamAccount, and a rejected delete must leave no side effect behind.
    hubAssertNoAccountsReference(constraint);

    // SECURITY DIVERGENCE — do NOT remove on regeneration. `constraint` is sanitised the same way
    // the four hub/app READ paths sanitise it (BR-HUB-APP-003). The omission was harmless only
    // while `application` was the sole cross-BC relation, whose `secret` is `type: 'password'`
    // and therefore leaked a bcrypt hash. `HubApp.accounts` targets `IamAccount`, which declares
    // NO masked-type scalar: an eager load returns the whole row, `dPermissions` included, to a
    // caller holding only `hub.app.delete`. Found by the security review of change
    // generate-cross-bc-drizzle-relations.
    //
    // Bound ONCE and used on EVERY service call — the shape
    // `hub-update-app-by-id.handler.ts` already uses. Sanitising at the first call site only is
    // what this handler used to do, and it is why the raw `constraint` still reached
    // `deleteByIdService.main` below while this very comment claimed otherwise (Judgment Day
    // round 2). A new service call added here MUST take `safeConstraint`, never `constraint`.
    const safeConstraint = hubSanitizeEagerLoads(constraint);

    // ── Step 1: resolve the app BEFORE the transaction (NotFound = no TX opened) ──
    const app = await this.findByIdService.main(id, safeConstraint, handlerMeta);

    if (!app) {
      throw new NotFoundException(`HubApp with id: ${id}, not found`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // MANUALLY MAINTAINED: Drizzle transaction (callback-scoped) — both writes join
    // this TX (the tx handle travels via repositoryOptions.transaction, design D6).
    // @rule BR-HUB-APP-015
    // Any throw inside the callback rolls everything back (atomicity).
    // D6: deprovision BEFORE deleteById so that if deprovision fails the
    //     HubApp delete never ran; either order rolls back identically under
    //     the transaction, but deprovision-first keeps the causal read correct.
    // ─────────────────────────────────────────────────────────────────────────
    await this.db.transaction(async (t) => {
      const txMeta: HandlerMeta = {
        ...handlerMeta,
        timezone: handlerMeta?.timezone ?? process.env.TZ,
        repositoryOptions: {
          ...handlerMeta?.repositoryOptions,
          transaction: t,
        },
      };

      // 1. Deprovision OAuth identity (cross-BC port, zero-leak)
      await this.provisioner.deprovision(app.applicationId, txMeta.repositoryOptions ?? {});

      // 2. Delete the HubApp (joins the same transaction)
      await this.deleteByIdService.main(id, safeConstraint, txMeta);

      // ───────────────────────────────────────────────────────────────────────
      // MANUALLY MAINTAINED: IAM deprovision (H2.5, design D4)
      // Leaf-first order: permission_role pivots are removed inside
      // permissionWriter.deleteByName, then the permission row, then the
      // bounded-context row. Any throw here rolls back the entire TX.
      // ───────────────────────────────────────────────────────────────────────

      // 3. Remove the per-app permission (and its role pivots) first
      await this.permissionWriter.deleteByName(
        hubAppAccessPermissionName(app.code as string),
        txMeta.repositoryOptions ?? {},
      );

      // 4. Remove the per-app bounded-context last (after permission is gone)
      await this.boundedContextWriter.deleteByName(
        app.code as string,
        txMeta.repositoryOptions ?? {},
      );
    });

    return app;
  }
}
