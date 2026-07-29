/**
 * @aurora-catalyst-generated
 * @source cliter/o-auth
 */
import { defineRelations } from 'drizzle-orm';

import { oAuthAccessTokenTable } from '@app/o-auth/access-token';
import { oAuthApplicationTable } from '@app/o-auth/application';
import { oAuthApplicationClientTable } from '@app/o-auth/application-client';
import { oAuthAuthorizationCodeTable } from '@app/o-auth/authorization-code';
import { oAuthClientTable } from '@app/o-auth/client';
import { oAuthCredentialTable } from '@app/o-auth/credential';
import { oAuthRefreshTokenTable } from '@app/o-auth/refresh-token';
import { oAuthScopeTable } from '@app/o-auth/scope';

export const oAuthSchema = {
  oAuthAccessToken: oAuthAccessTokenTable,
  oAuthApplication: oAuthApplicationTable,
  oAuthApplicationClient: oAuthApplicationClientTable,
  oAuthAuthorizationCode: oAuthAuthorizationCodeTable,
  oAuthClient: oAuthClientTable,
  oAuthCredential: oAuthCredentialTable,
  oAuthRefreshToken: oAuthRefreshTokenTable,
  oAuthScope: oAuthScopeTable,
};

export const oAuthRelations = defineRelations(oAuthSchema, (r) => ({
  oAuthAccessToken: {
    client: r.one.oAuthClient({
      from: r.oAuthAccessToken.clientId,
      to: r.oAuthClient.id,
    }),
    refreshToken: r.one.oAuthRefreshToken(),
  },
  oAuthApplication: {
    clients: r.many.oAuthClient({
      from: r.oAuthApplication.id.through(r.oAuthApplicationClient.applicationId),
      to: r.oAuthClient.id.through(r.oAuthApplicationClient.clientId),
    }),
  },
  oAuthApplicationClient: {
    application: r.one.oAuthApplication({
      from: r.oAuthApplicationClient.applicationId,
      to: r.oAuthApplication.id,
    }),
    client: r.one.oAuthClient({
      from: r.oAuthApplicationClient.clientId,
      to: r.oAuthClient.id,
    }),
  },
  oAuthAuthorizationCode: {
    client: r.one.oAuthClient({
      from: r.oAuthAuthorizationCode.clientId,
      to: r.oAuthClient.id,
    }),
  },
  oAuthClient: {
    applications: r.many.oAuthApplication({
      from: r.oAuthClient.id.through(r.oAuthApplicationClient.clientId),
      to: r.oAuthApplication.id.through(r.oAuthApplicationClient.applicationId),
    }),
    accessTokens: r.many.oAuthAccessToken(),
  },
  oAuthCredential: {
    accessToken: r.one.oAuthAccessToken({
      from: r.oAuthCredential.accessTokenId,
      to: r.oAuthAccessToken.id,
    }),
    refreshToken: r.one.oAuthRefreshToken({
      from: r.oAuthCredential.refreshTokenId,
      to: r.oAuthRefreshToken.id,
    }),
  },
  oAuthRefreshToken: {
    accessToken: r.one.oAuthAccessToken({
      from: r.oAuthRefreshToken.accessTokenId,
      to: r.oAuthAccessToken.id,
    }),
  },
  oAuthScope: {},
}));
