import { type OAuthApplication, type OAuthClient, OAuthClientGrantTypeEnum } from '@api/graphql';
import type { QueryStatement } from '@aurorajs.dev/core-common';
import { InternalServerErrorException, Logger } from '@nestjs/common';
import { InvalidClientError, UnauthorizedClientError } from '../../flows/domain/errors';
import { oAuthSafeStringCompare } from './o-auth-safe-string-compare.function';

/**
 * Minimal port over the Cliter-generated `OAuthFindApplicationService`. The service's
 * `main(queryStatement?, constraint?, handlerMeta?)` is structurally assignable to this.
 */
export interface OAuthFindApplicationPort {
  main(queryStatement?: QueryStatement): Promise<OAuthApplication>;
}

// 60-char constant matching a bcrypt-length secret, used purely to equalize timing on the
// application-not-found path (the real secrets are arbitrary length, but a fixed dummy is
// enough to avoid an obvious early-return timing signal).
const DUMMY_SECRET = '0'.repeat(60);

const logger = new Logger('oAuthResolveApplicationClient');

/**
 * Two-phase client resolution (RFC 6749 §2.2/§2.3.1 + Aurora's Application/Client model):
 *
 *   1. AUTHENTICATE: find the `OAuthApplication` by `code` (the public client_id) and
 *      timing-safe compare its `secret`. Not-found and mismatch both raise
 *      `InvalidClientError`, indistinguishable to the caller (no code enumeration).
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
  const application = await tryFindApplicationByCode(findApplication, args.clientId);

  if (!application) {
    oAuthSafeStringCompare(DUMMY_SECRET, args.clientSecret);
    throw new InvalidClientError();
  }

  if (!oAuthSafeStringCompare(application.secret, args.clientSecret)) {
    throw new InvalidClientError();
  }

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

const tryFindApplicationByCode = async (
  findApplication: OAuthFindApplicationPort,
  code: string,
): Promise<OAuthApplication | null> => {
  try {
    const application = await findApplication.main({
      where: { code },
      include: [{ association: 'clients' }],
    });
    return application ?? null;
  } catch {
    return null;
  }
};
