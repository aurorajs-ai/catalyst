/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth
 */
import { OAuthHandlers, OAuthModels, OAuthRepositories, OAuthServices } from '@app/o-auth';
import { OAuthFindClientByIdService } from '@app/o-auth/client';
import { SharedModule } from '@aurora/shared.module';
import { Module } from '@nestjs/common';
import { SequelizeModule } from '@nestjs/sequelize';
import { OAuthAccessTokenApiControllers, OAuthAccessTokenApiResolvers } from './access-token';
import { OAuthApplicationApiControllers, OAuthApplicationApiResolvers } from './application';
import {
  OAuthApplicationClientApiControllers,
  OAuthApplicationClientApiResolvers,
} from './application-client';
import {
  OAuthAuthorizationCodeApiControllers,
  OAuthAuthorizationCodeApiResolvers,
} from './authorization-code';
import { OAuthClientApiControllers, OAuthClientApiResolvers } from './client';
import { OAuthSeeder } from './o-auth.seeder';
import { OAuthRefreshTokenApiControllers, OAuthRefreshTokenApiResolvers } from './refresh-token';
import { OAuthScopeApiControllers, OAuthScopeApiResolvers } from './scope';

@Module({
  imports: [SharedModule, SequelizeModule.forFeature([...OAuthModels])],
  controllers: [
    ...OAuthClientApiControllers,
    ...OAuthApplicationClientApiControllers,
    ...OAuthApplicationApiControllers,
    ...OAuthAccessTokenApiControllers,
    ...OAuthRefreshTokenApiControllers,
    ...OAuthAuthorizationCodeApiControllers,
    ...OAuthScopeApiControllers,
  ],
  providers: [
    OAuthSeeder,
    ...OAuthHandlers,
    ...OAuthServices,
    ...OAuthRepositories,
    ...OAuthClientApiResolvers,
    ...OAuthApplicationClientApiResolvers,
    ...OAuthApplicationApiResolvers,
    ...OAuthAccessTokenApiResolvers,
    ...OAuthRefreshTokenApiResolvers,
    ...OAuthAuthorizationCodeApiResolvers,
    ...OAuthScopeApiResolvers,
  ],
  exports: [OAuthFindClientByIdService],
})
export class OAuthModule {}
