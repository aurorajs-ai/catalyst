/**
 * @aurora-catalyst-generated
 * @source blueprint/o-auth
 */
import { defineRelations } from 'drizzle-orm';

import { oAuthAccessTokenTable } from '@app/o-auth/access-token/index.js';
import { oAuthApplicationClientTable } from '@app/o-auth/application-client/index.js';
import { oAuthApplicationTable } from '@app/o-auth/application/index.js';
import { oAuthAuthorizationCodeTable } from '@app/o-auth/authorization-code/index.js';
import { oAuthBrowserSessionTable } from '@app/o-auth/browser-session/index.js';
import { oAuthClientTable } from '@app/o-auth/client/index.js';
import { oAuthCredentialTable } from '@app/o-auth/credential/index.js';
import { oAuthRefreshTokenTable } from '@app/o-auth/refresh-token/index.js';
import { oAuthScopeTable } from '@app/o-auth/scope/index.js';
import { oAuthSessionTable } from '@app/o-auth/session/index.js';

export const oAuthSchema = {
  oAuthAccessToken: oAuthAccessTokenTable,
  oAuthApplication: oAuthApplicationTable,
  oAuthApplicationClient: oAuthApplicationClientTable,
  oAuthAuthorizationCode: oAuthAuthorizationCodeTable,
  oAuthClient: oAuthClientTable,
  oAuthCredential: oAuthCredentialTable,
  oAuthRefreshToken: oAuthRefreshTokenTable,
  oAuthScope: oAuthScopeTable,
  oAuthSession: oAuthSessionTable,
  oAuthBrowserSession: oAuthBrowserSessionTable,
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
    authorizationCode: r.one.oAuthAuthorizationCode({
      from: r.oAuthRefreshToken.authorizationCodeId,
      to: r.oAuthAuthorizationCode.id,
    }),
  },
  oAuthScope: {},
  oAuthSession: {},
  oAuthBrowserSession: {},
}));
