/**
 * HubPerAppPermissionSeeder — boot reconciliation for H2.5 per-app IAM provisioning.
 *
 * For every existing HubApp this seeder ensures the canonical `hub.app.<code>.access`
 * IAM permission exists and is attached to the bootstrap Administrator role.
 * It handles two states per app:
 *
 *   1. Already reconciled (`hub.app.<code>.access` exists) → skip entirely.
 *   2. Permission missing → resolve/create BC, create permission with the canonical
 *      name, and attach to the bootstrap Administrator role.
 *
 * Idempotent per app across both paths. BC and permission checks are INDEPENDENT:
 *   - If the BC already exists (findIdByName non-null) → reuse its id.
 *   - Always check the permission independently; repair on the next boot if missing.
 *
 * Gate: only runs when bootstrapSeederIsEnabled() → true (non-production or BOOTSTRAP_SEED=true).
 *
 * Registration: registered as a provider directly in HubModule (not exported).
 * Uses the IAM writer ports (zero-leak cross-BC) already wired via BridgesModule.
 *
 * MANUALLY MAINTAINED — H2.5, design D6 (boot reconciliation).
 */
import { WithSystemContext } from '@aurorajs.dev/core-back';
// From @app/iam/shared, NOT @api/iam/iam-bootstrap.seeder: that
// reverse-layer import (@app → @api) closes a module-load cycle — NestJS surfaces
// it as "A circular dependency has been detected inside HubModule" (an undefined
// entry in HubModule's providers array).
import { hubAppAccessPermissionName } from '@app/hub/app/domain/index.js';
import { HubGetAppsService } from '@app/hub/app/index.js';
import { BOOTSTRAP_ADMIN_ROLE_ID } from '@app/iam/shared/index.js';
import { bootstrapSeederIsEnabled } from '@aurora/services/index.js';
import type { IIamBoundedContextWriter } from '@bridges/iam/bounded-context/index.js';
import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context/index.js';
import type { IIamPermissionWriter } from '@bridges/iam/permission/index.js';
import { IAM_PERMISSION_WRITER } from '@bridges/iam/permission/index.js';
import { Inject, Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { randomUUID } from 'node:crypto';

@Injectable()
export class HubPerAppPermissionSeeder implements OnApplicationBootstrap {
  private readonly logger = new Logger(HubPerAppPermissionSeeder.name);

  constructor(
    private readonly getAppsService: HubGetAppsService,
    @Inject(IAM_PERMISSION_WRITER)
    private readonly permissionWriter: IIamPermissionWriter,
    @Inject(IAM_BOUNDED_CONTEXT_WRITER)
    private readonly boundedContextWriter: IIamBoundedContextWriter,
  ) {}

  @WithSystemContext('hub.per-app-permission-seeder')
  async onApplicationBootstrap(): Promise<void> {
    if (!bootstrapSeederIsEnabled()) {
      this.logger.log(
        'HubPerAppPermissionSeeder disabled (NODE_ENV=production and BOOTSTRAP_SEED not set)',
      );
      return;
    }

    this.logger.log('HubPerAppPermissionSeeder starting...');

    try {
      const apps = await this.getAppsService.main();

      if (apps.length === 0) {
        this.logger.log('HubPerAppPermissionSeeder — no apps found, nothing to reconcile');
        return;
      }

      let created = 0;
      let skipped = 0;

      for (const app of apps) {
        const code = app.code as string;
        const canonicalName = hubAppAccessPermissionName(code);
        const repoOptions = {};

        // ── Path 1: already reconciled → skip ─────────────────────────────────
        const existingId = await this.permissionWriter.findIdByName(canonicalName, repoOptions);
        if (existingId) {
          this.logger.debug(
            `HubPerAppPermissionSeeder — permission "${canonicalName}" already exists, skipping`,
          );
          skipped++;
          continue;
        }

        // ── Path 2: permission missing → resolve/create BC, create permission, attach ──

        // Resolve or create the BC (idempotent: BC and permission checks are INDEPENDENT)
        const existingBcId = await this.boundedContextWriter.findIdByName(code, repoOptions);
        let bcId: string;

        if (existingBcId) {
          this.logger.debug(
            `HubPerAppPermissionSeeder — BC "${code}" already exists, reusing id ${existingBcId}`,
          );
          bcId = existingBcId;
        } else {
          bcId = randomUUID();
          await this.boundedContextWriter.createForApp(
            { id: bcId, name: code, root: code, sort: 0, isActive: true },
            repoOptions,
          );
        }

        // Create permission with the canonical name
        const permissionId = randomUUID();
        await this.permissionWriter.createForBoundedContext(
          { id: permissionId, name: canonicalName, boundedContextId: bcId },
          repoOptions,
        );

        // Attach to admin role (idempotent internally)
        await this.permissionWriter.attachToRole(
          permissionId,
          BOOTSTRAP_ADMIN_ROLE_ID,
          repoOptions,
        );

        created++;
      }

      this.logger.log(`HubPerAppPermissionSeeder done — ${created} created, ${skipped} skipped`);
    } catch (err) {
      // Non-fatal: seeder failure must not prevent the application from starting.
      this.logger.error(
        'HubPerAppPermissionSeeder failed: ' + (err instanceof Error ? err.message : String(err)),
        err instanceof Error ? err.stack : undefined,
      );
    }
  }
}
