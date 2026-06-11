/**
 * @aurora-catalyst-generated
 * @source cliter/hub/app.aurora.yaml
 *
 * MANUALLY MAINTAINED BLOCK (design D6 — atomic OAuth deprovisioning on delete):
 *   The transaction ORIGINATES here and TRAVELS THROUGH THE PORT (mirror of
 *   HubCreateAppHandler's D3 block). Pattern for reuse:
 *     1. Read the HubApp BEFORE opening the transaction (fail fast on NotFound,
 *        capture applicationId for the provisioner).
 *     2. Open a Sequelize transaction.
 *     3. Inside the callback: deprovision OAuth identity → delete HubApp.
 *        Both writes join the same transaction — any throw rolls everything back.
 *     4. Return the pre-fetched app (post-commit read not required; app is already gone).
 *
 *   Single-owner invariant: this handler is the ONLY route that deprovisions a
 *   satellite OAuth identity (HR-BRIDGES-001 / BR-HUB-APP derogated + new rules).
 *
 *   Non-transactional reads (platform limitation): the findByIdService call in
 *   Step 1 and the deleteByIdService's internal existence read are NON-transactional
 *   because `repositoryOptions` is not threaded to read operations (same limitation
 *   documented on HubCreateAppHandler). Only the destroy operations join the TX.
 *   This means a concurrent delete could produce a NotFoundException or a no-op
 *   destroy — both are safe outcomes (idempotent net result: rows gone).
 *
 * @see openspec/changes/add-hub-app-deprovisioning/design.md — decisions D2, D4, D6
 */
import { HubApp } from '@api/graphql';
import { HubDeleteAppByIdService, HubFindAppByIdService } from '@app/hub/app';
import { HubAppFieldSchema } from '@app/hub/app/domain';
import { EmitEvent, Format, HandlerMeta } from '@aurorajs.dev/core-back';
import { QueryStatement } from '@aurorajs.dev/core-common';
import type { IIamBoundedContextWriter } from '@bridges/iam/bounded-context/ports';
import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context/ports/iam-bounded-context-writer.token';
import type { IIamPermissionWriter } from '@bridges/iam/permission/ports';
import { IAM_PERMISSION_WRITER } from '@bridges/iam/permission/ports/iam-permission-writer.token';
import type { IOAuthApplicationProvisioner } from '@bridges/o-auth/application/ports';
import { OAUTH_APPLICATION_PROVISIONER } from '@bridges/o-auth/application/ports/o-auth-application-provisioner.token';
import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Sequelize } from 'sequelize-typescript';

@Injectable()
export class HubDeleteAppByIdHandler {
  constructor(
    private readonly eventEmitter: EventEmitter2,
    private readonly deleteByIdService: HubDeleteAppByIdService,
    private readonly findByIdService: HubFindAppByIdService,
    // ─────────────────────────────────────────────────────────────────────────
    // MANUALLY MAINTAINED: cross-BC deprovisioner + Sequelize for the TX
    // ─────────────────────────────────────────────────────────────────────────
    @Inject(OAUTH_APPLICATION_PROVISIONER)
    private readonly provisioner: IOAuthApplicationProvisioner,
    private readonly sequelize: Sequelize,
    // ─────────────────────────────────────────────────────────────────────────
    // MANUALLY MAINTAINED: cross-BC IAM writer ports (H2.5, design D4)
    // Leaf-first deprovision: permission_role pivots → permission → bounded_context
    // ─────────────────────────────────────────────────────────────────────────
    @Inject(IAM_PERMISSION_WRITER)
    private readonly permissionWriter: IIamPermissionWriter,
    @Inject(IAM_BOUNDED_CONTEXT_WRITER)
    private readonly boundedContextWriter: IIamBoundedContextWriter,
  ) {}

  @EmitEvent('hub.app.deleted')
  @Format(HubAppFieldSchema)
  async main(id: string, constraint?: QueryStatement, handlerMeta?: HandlerMeta): Promise<HubApp> {
    // ── Step 1: resolve the app BEFORE the transaction (NotFound = no TX opened) ──
    const app = await this.findByIdService.main(id, constraint, handlerMeta);

    if (!app) {
      throw new NotFoundException(`HubApp with id: ${id}, not found`);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // MANUALLY MAINTAINED: Sequelize transaction — both writes join this TX.
    // Any throw inside the callback rolls everything back (atomicity).
    // D6: deprovision BEFORE deleteById so that if deprovision fails the
    //     HubApp delete never ran; either order rolls back identically under
    //     the transaction, but deprovision-first keeps the causal read correct.
    // ─────────────────────────────────────────────────────────────────────────
    await this.sequelize.transaction(async (t) => {
      const txMeta: HandlerMeta = {
        ...handlerMeta,
        timezone: handlerMeta?.timezone ?? process.env.TZ,
        repositoryOptions: {
          ...handlerMeta?.repositoryOptions,
          transaction: t,
        },
      };

      // 1. Deprovision OAuth identity (cross-BC port, zero-leak)
      await this.provisioner.deprovision(
        app.applicationId as string,
        txMeta.repositoryOptions ?? {},
      );

      // 2. Delete the HubApp (joins the same transaction)
      await this.deleteByIdService.main(id, constraint, txMeta);

      // ───────────────────────────────────────────────────────────────────────
      // MANUALLY MAINTAINED: IAM deprovision (H2.5, design D4)
      // Leaf-first order: permission_role pivots are removed inside
      // permissionWriter.deleteByName, then the permission row, then the
      // bounded-context row. Any throw here rolls back the entire TX.
      // ───────────────────────────────────────────────────────────────────────

      // 3. Remove the per-app permission (and its role pivots) first
      await this.permissionWriter.deleteByName(
        `${app.code as string}.access`,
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
