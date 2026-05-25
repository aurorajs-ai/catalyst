/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth
 */
import { OAuthHandlers, OAuthModels, OAuthRepositories, OAuthServices } from '@app/o-auth';
import { IssueTokenPasswordHandler } from '@app/o-auth/issue-token/application/password/issue-token-password.handler';
import { IssueTokenRefreshHandler } from '@app/o-auth/issue-token/application/refresh/issue-token-refresh.handler';
import { AuthenticationModule } from '@aurora/modules/authentication';
import { TokenRetentionService } from '@aurora/modules/authentication/infrastructure/retention/token-retention.service';
import { SharedModule } from '@aurora/shared.module';
import { OAuthClientReaderAdapter } from '@bridges/o-auth/client/adapters/o-auth-client-reader.adapter';
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SequelizeModule } from '@nestjs/sequelize';
import { ThrottlerModule } from '@nestjs/throttler';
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
import { OAuthCredentialApiControllers, OAuthCredentialApiResolvers } from './credential';
import { OAuthSeeder } from './o-auth.seeder';
import { IssueTokenController } from './oauth-flows/issue-token.controller';
import { JwksController } from './oauth-flows/jwks.controller';
import { OAuthRefreshTokenApiControllers, OAuthRefreshTokenApiResolvers } from './refresh-token';
import { OAuthScopeApiControllers, OAuthScopeApiResolvers } from './scope';

@Module({
  imports: [
    SharedModule,
    SequelizeModule.forFeature([...OAuthModels]),
    AuthenticationModule,
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot([{ name: 'default', limit: 100, ttl: 60_000 }]),
  ],
  controllers: [
    ...OAuthClientApiControllers,
    ...OAuthApplicationClientApiControllers,
    ...OAuthApplicationApiControllers,
    ...OAuthAccessTokenApiControllers,
    ...OAuthRefreshTokenApiControllers,
    ...OAuthAuthorizationCodeApiControllers,
    ...OAuthScopeApiControllers,
    ...OAuthCredentialApiControllers,
    IssueTokenController,
    JwksController,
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
    ...OAuthCredentialApiResolvers,
    IssueTokenPasswordHandler,
    IssueTokenRefreshHandler,
    TokenRetentionService,
    OAuthClientReaderAdapter,
  ],
  exports: [OAuthClientReaderAdapter],
})
export class OAuthModule {}
