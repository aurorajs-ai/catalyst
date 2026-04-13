/**
 * @aurora-catalyst-generated
 * @source cliter/iam
 */
import { IamHandlers, IamModels, IamRepositories, IamServices } from '@app/iam';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { IamAccountApiControllers, IamAccountApiResolvers } from './account';
import { IamBoundedContextApiControllers, IamBoundedContextApiResolvers } from './bounded-context';
import { IamSeeder } from './iam.seeder';
import { IamPermissionApiControllers, IamPermissionApiResolvers } from './permission';
import { IamPermissionRoleApiControllers, IamPermissionRoleApiResolvers } from './permission-role';
import { IamRoleApiControllers, IamRoleApiResolvers } from './role';
import { IamRoleAccountApiControllers, IamRoleAccountApiResolvers } from './role-account';
import { IamTagApiControllers, IamTagApiResolvers } from './tag';
import { IamTenantApiControllers, IamTenantApiResolvers } from './tenant';
import { IamTenantAccountApiControllers, IamTenantAccountApiResolvers } from './tenant-account';
import { IamUserApiControllers, IamUserApiResolvers } from './user';

@Module({
  imports: [SharedModule, SequelizeModule.forFeature([...IamModels])],
  controllers: [
    ...IamTagApiControllers,
    ...IamBoundedContextApiControllers,
    ...IamPermissionApiControllers,
    ...IamPermissionRoleApiControllers,
    ...IamRoleApiControllers,
    ...IamRoleAccountApiControllers,
    ...IamAccountApiControllers,
    ...IamTenantAccountApiControllers,
    ...IamTenantApiControllers,
    ...IamUserApiControllers,
  ],
  providers: [
    IamSeeder,
    ...IamHandlers,
    ...IamServices,
    ...IamRepositories,
    ...IamTagApiResolvers,
    ...IamBoundedContextApiResolvers,
    ...IamPermissionApiResolvers,
    ...IamPermissionRoleApiResolvers,
    ...IamRoleApiResolvers,
    ...IamRoleAccountApiResolvers,
    ...IamAccountApiResolvers,
    ...IamTenantAccountApiResolvers,
    ...IamTenantApiResolvers,
    ...IamUserApiResolvers,
  ],
})
export class IamModule {}
