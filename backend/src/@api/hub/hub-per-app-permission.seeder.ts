/**
 * HubPerAppPermissionSeeder — boot migration for H2.5 per-app IAM provisioning.
 *
 * For every existing HubApp this seeder ensures:
 *   1. An IamBoundedContext named `app.code` exists (BC).
 *   2. An IamPermission named `app.code.access` tied to that BC exists.
 *   3. The permission is attached to the bootstrap Administrator role.
 *
 * This covers apps that were registered before H2.5 was deployed. Apps registered
 * after H2.5 are provisioned at creation time (HubCreateAppHandler, tasks 3.1–3.2).
 *
 * Idempotent — BC and permission checks are INDEPENDENT:
 *   - If the BC already exists (findIdByName non-null) → skip BC creation, REUSE its id.
 *   - Always check permission independently; create + attach if missing (regardless of BC state).
 *   - If the permission already exists → skip permission creation + admin attach.
 *   - attachToRole is idempotent internally (no-op if pivot exists).
 *
 * This design handles half-converged apps: BC present but permission missing (e.g. a failed
 * first-run) is repaired on the next boot.
 *
 * Gate: only runs when bootstrapSeederIsEnabled() → true (non-production or BOOTSTRAP_SEED=true).
 *
 * Registration: registered as a provider directly in HubModule (not exported).
 * Uses the IAM writer ports (zero-leak cross-BC) already wired via BridgesModule.
 *
 * MANUALLY MAINTAINED — H2.5, design D6 (boot migration).
 */
import { BOOTSTRAP_ADMIN_ROLE_ID } from '@api/iam/iam-bootstrap.seeder';
import { HubGetAppsService } from '@app/hub/app';
import { bootstrapSeederIsEnabled } from '@aurora/services/bootstrap-gate';
import type { IIamBoundedContextWriter } from '@bridges/iam/bounded-context/ports';
import { IAM_BOUNDED_CONTEXT_WRITER } from '@bridges/iam/bounded-context/ports/iam-bounded-context-writer.token';
import type { IIamPermissionWriter } from '@bridges/iam/permission/ports';
import { IAM_PERMISSION_WRITER } from '@bridges/iam/permission/ports/iam-permission-writer.token';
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
        this.logger.log('HubPerAppPermissionSeeder — no apps found, nothing to migrate');
        return;
      }

      let created = 0;
      let skipped = 0;

      for (const app of apps) {
        const code = app.code as string;
        const permissionName = `${code}.access`;
        const repoOptions = { auditing: null };

        // ── idempotency: resolve or create the BC independently ────────────
        // BC and permission checks are INDEPENDENT — a half-converged app (BC
        // exists but permission missing) must still have its permission created.
        const existingBcId = await this.boundedContextWriter.findIdByName(code, repoOptions);
        let bcId: string;

        if (existingBcId) {
          this.logger.debug(
            `HubPerAppPermissionSeeder — BC "${code}" already exists, reusing id ${existingBcId}`,
          );
          bcId = existingBcId;
        } else {
          // ── create BC ─────────────────────────────────────────────────────
          bcId = randomUUID();
          await this.boundedContextWriter.createForApp(
            { id: bcId, name: code, root: code, sort: 0, isActive: true },
            repoOptions,
          );
        }

        // ── idempotency: skip if permission already exists ──────────────────
        const existingPermId = await this.permissionWriter.findIdByName(
          permissionName,
          repoOptions,
        );
        if (existingPermId) {
          this.logger.debug(
            `HubPerAppPermissionSeeder — permission "${permissionName}" already exists, skipping`,
          );
          skipped++;
          continue;
        }

        // ── create permission (using the resolved or newly-created BC id) ───
        const permissionId = randomUUID();
        await this.permissionWriter.createForBoundedContext(
          { id: permissionId, name: permissionName, boundedContextId: bcId },
          repoOptions,
        );

        // ── attach to admin role (idempotent) ───────────────────────────────
        await this.permissionWriter.attachToRole(
          permissionId,
          BOOTSTRAP_ADMIN_ROLE_ID,
          repoOptions,
        );

        created++;
      }

      this.logger.log(
        `HubPerAppPermissionSeeder done — ${created} app(s) provisioned, ${skipped} skipped`,
      );
    } catch (err) {
      // Non-fatal: seeder failure must not prevent the application from starting.
      this.logger.error(
        'HubPerAppPermissionSeeder failed: ' + (err instanceof Error ? err.message : String(err)),
        err instanceof Error ? err.stack : undefined,
      );
    }
  }
}
