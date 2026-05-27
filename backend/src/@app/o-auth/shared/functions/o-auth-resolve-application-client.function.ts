import { type OAuthClient, OAuthClientGrantTypeEnum } from '@api/graphql';
import { InternalServerErrorException, Logger } from '@nestjs/common';
import { UnauthorizedClientError } from '../../flows/domain/errors';
import {
  oAuthAuthenticateApplication,
  type OAuthFindApplicationPort,
} from './o-auth-authenticate-application.function';

const logger = new Logger('oAuthResolveApplicationClient');

/**
 * Two-phase client resolution (RFC 6749 §2.2/§2.3.1 + Aurora's Application/Client model):
 *
 *   1. AUTHENTICATE: delegate to `oAuthAuthenticateApplication` — find the `OAuthApplication`
 *      by `code` (the public client_id) and timing-safe compare its `secret`. Not-found and
 *      mismatch both raise `InvalidClientError`, indistinguishable to the caller.
 *   2. AUTHORIZE/RESOLVE: from the application's linked clients, select the one whose
 *      `grantType` matches the flow. `grantType` is single-valued, so this MUST resolve to
 *      exactly one client: zero → `UnauthorizedClientError`; more than one → ambiguous
 *      server-side misconfiguration → `InternalServerErrorException` (NEVER a heuristic pick).
 *
 * The returned `OAuthClient` is the technical client whose `id` flows into downstream
 * persistence (`OAuthAccessToken.clientId`, `OAuthCredential.clientId`).
 */
export const oAuthResolveApplicationClient = async (
  findApplication: OAuthFindApplicationPort,
  args: { clientId: string; clientSecret: string; grantType: OAuthClientGrantTypeEnum },
): Promise<OAuthClient> => {
  const application = await oAuthAuthenticateApplication(findApplication, args);

  const matching = (application.clients ?? []).filter(
    (client): client is OAuthClient => !!client && client.grantType === args.grantType,
  );

  if (matching.length === 0) throw new UnauthorizedClientError();
  if (matching.length > 1) {
    logger.error(
      `application "${args.clientId}" has ${matching.length} clients for grant ${args.grantType}: ambiguous configuration`,
    );
    throw new InternalServerErrorException();
  }

  return matching[0];
};
