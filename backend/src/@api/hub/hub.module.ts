/**
 * @aurora-catalyst-generated
 * @source cliter/hub
 *
 * MANUALLY MAINTAINED — re-apply after regen:
 *   - HubPerAppPermissionSeeder: boot migration seeder for H2.5 per-app IAM provisioning.
 *     Registered directly in providers so it has access to HubModule's own services.
 */
import { HubHandlers, HubModels, HubRepositories, HubServices } from '@app/hub';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { HubAppApiControllers, HubAppApiResolvers } from './app';
import { HubAppAccountApiControllers, HubAppAccountApiResolvers } from './app-account';
import { HubPerAppPermissionSeeder } from './hub-per-app-permission.seeder';
import { HubSeeder } from './hub.seeder';

@Module({
  imports: [SharedModule, SequelizeModule.forFeature([...HubModels])],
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
