/**
 * @aurora-catalyst-generated
 * @source cliter/hub
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - HubPerAppPermissionSeeder: boot migration seeder for H2.5 per-app IAM provisioning.
 *     Registered directly in providers so it has access to HubModule's own services.
 */
import { HubHandlers, HubRepositories, HubServices } from '@app/hub/index.js';
import { SharedModule } from '@aurora/shared.module.js';
import { Module } from '@nestjs/common';
import { HubAppApiControllers, HubAppApiResolvers } from './app/index.js';
import { HubAppAccountApiControllers, HubAppAccountApiResolvers } from './app-account/index.js';
import { HubPerAppPermissionSeeder } from './hub-per-app-permission.seeder.js';
import { HubSeeder } from './hub.seeder.js';

@Module({
  imports: [SharedModule],
  controllers: [...HubAppApiControllers, ...HubAppAccountApiControllers],
  providers: [
    HubSeeder,
    // ─────────────────────────────────────────────────────────────────────────
    // MANUALLY MAINTAINED: boot migration for H2.5 per-app IAM provisioning.
    // Ensures every existing HubApp has a BC + permission + admin attach on boot.
    // ─────────────────────────────────────────────────────────────────────────
    HubPerAppPermissionSeeder,
    ...HubHandlers,
    ...HubServices,
    ...HubRepositories,
    ...HubAppApiResolvers,
    ...HubAppAccountApiResolvers,
  ],
})
export class HubModule {}
