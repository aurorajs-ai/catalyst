import { type OAuthClient, OAuthClientGrantTypeEnum } from '@api/graphql.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
import { InternalServerErrorException, Logger } from '@nestjs/common';
import { InvalidRequestError, UnauthorizedClientError } from '../../flows/domain/errors/index.js';
import type { OAuthClientIdentification } from '../../flows/domain/index.js';
import {
  oAuthAuthenticateApplication,
  type OAuthFindApplicationPort,
} from './o-auth-authenticate-application.function.js';

const logger = new Logger('oAuthResolveApplicationClient');

/**
 * Phase 2 of client resolution (shared between `oAuthResolveApplicationClient`,
 * `oAuthResolveApplicationClientWithoutSecret` and the client credentials grant): selects the
 * unique OAuthClient whose grantType matches the requested grant.
 *
 * An inactive client is treated exactly as if it did not exist (the `isActive` contract of
 * `OAuthClient`): it is discarded BEFORE the candidates are counted, so a lone inactive client is
 * `UnauthorizedClientError` and an inactive one next to an active one never makes the pick
 * ambiguous. The rule has no identifier until `/business-rules:promote` assigns it.
 *
 *   - 0 active matches → UnauthorizedClientError.
 *   - >1 active matches → server-side misconfiguration → InternalServerErrorException (never a
 *     heuristic pick).
 */
export const oAuthSelectApplicationClient = (
  clients: (OAuthClient | null | undefined)[] | null | undefined,
  clientId: string,
  grantType: OAuthClientGrantTypeEnum,
): OAuthClient => {
  const matching = (clients ?? []).filter(
    (client): client is OAuthClient =>
      !!client && client.isActive && client.grantType === grantType,
  );

  if (matching.length === 0) throw new UnauthorizedClientError();
  if (matching.length > 1) {
    logger.error(
      `application "${clientId}" has ${matching.length} clients for grant ${grantType}: ambiguous configuration`,
    );
    throw new InternalServerErrorException();
  }

  return matching[0];
};

/**
 * Finds an OAuthApplication by `code` (= public `client_id`) with clients eager-loaded.
 * Used exclusively by `oAuthResolveApplicationClientWithoutSecret` (the `/authorize` path).
 *
 * Throws `InvalidRequestError` (HTTP 400) when the application is not found.
 * Per RFC 6749 §4.1.2.1 + spec §4.1, an unknown `client_id` at the Authorization endpoint
 * is a bad request (400), NOT a client authentication failure (401). The 401 path belongs
 * exclusively to the `/token` endpoint where the client secret is verified.
 *
 * Unexpected errors (e.g. transient DB faults) are propagated as-is (→ 500),
 * so only a genuine "not found" result (null return) is converted to `InvalidRequestError`.
 */
const findApplicationByCode = async (findApplication: OAuthFindApplicationPort, code: string) => {
  // Aurora Query DSL: filter by scalar `code` and eager-load the `clients`
  // relation via the `relations` block (D3a — dar-forma-a-hijos).
  const application = await findApplication.main({
    where: { code: { eq: code } },
    relations: { clients: true },
  } satisfies QueryStatement);
  if (!application) throw new InvalidRequestError();
  return application;
};

/**
 * Two-phase client resolution (RFC 6749 §2.2/§2.3.1 + Aurora's Application/Client model):
 *
 *   1. AUTHENTICATE: delegate to `oAuthAuthenticateApplication` — find the `OAuthApplication`
 *      by `code` (the public client_id) and verify the presented `secret` against the stored
 *      bcrypt hash via `bcrypt.compare`. Not-found and mismatch both raise
 *      `InvalidClientError`, indistinguishable to the caller (dummy compare on not-found).
 *   2. AUTHORIZE/RESOLVE: from the application's linked clients, select the one whose
 *      `grantType` matches the flow. `grantType` is single-valued, so this MUST resolve to
 *      exactly one client: zero → `UnauthorizedClientError`; more than one → ambiguous
 *      server-side misconfiguration → `InternalServerErrorException` (NEVER a heuristic pick).
 *
 * The returned `OAuthClient` is the technical client whose `id` flows into downstream
 * persistence (`OAuthAccessToken.clientId`, `OAuthCredential.clientId`).
 *
 * Use this function for flows that require client authentication at this step (e.g.
 * token exchange at `/token`). For the Authorization Code `/authorize` endpoint — where the
 * public client is identified by `client_id` but no secret is presented (per RFC 6749 §4.1.1,
 * the browser redirect is a public channel) — use `oAuthResolveApplicationClientWithoutSecret`.
 */
export const oAuthResolveApplicationClient = async (
  findApplication: OAuthFindApplicationPort,
  args: OAuthClientIdentification & { grantType: OAuthClientGrantTypeEnum },
): Promise<OAuthClient> => {
  const application = await oAuthAuthenticateApplication(findApplication, args);
  return oAuthSelectApplicationClient(application.clients, args.clientId, args.grantType);
};

/**
 * Client resolution WITHOUT secret authentication (RFC 6749 §4.1.1 — Authorization Request).
 *
 * At the `/authorize` endpoint the browser issues a GET redirect — there is no secure channel
 * to carry a client secret. Per RFC 6749 §4.1.1, the Authorization Request only requires
 * `client_id`; the client secret is verified at the token-exchange step (§4.1.3 + §4.1.4).
 *
 * This function:
 *   1. Looks up the `OAuthApplication` by `code` (= `client_id`). Unknown code → throws
 *      `InvalidRequestError` (HTTP 400, per RFC 6749 §4.1.2.1 — an unknown client_id at the
 *      Authorization endpoint is a bad request, NOT a client authentication failure).
 *   2. Selects the unique OAuthClient for the requested grant type (shared phase-2 logic).
 *      Zero or ambiguous clients → thrown as above.
 *
 * Secret comparison is intentionally absent. Do NOT replace this with
 * `oAuthResolveApplicationClient` + `clientSecret: ''`: `bcrypt.compare('', storedHash)`
 * always fails for any real application secret, breaking the Authorization Code flow (RFC
 * 6749 §4.1.1 correctness regression).
 */
export const oAuthResolveApplicationClientWithoutSecret = async (
  findApplication: OAuthFindApplicationPort,
  args: { clientId: string; grantType: OAuthClientGrantTypeEnum },
): Promise<OAuthClient> => {
  const application = await findApplicationByCode(findApplication, args.clientId);
  return oAuthSelectApplicationClient(application.clients, args.clientId, args.grantType);
};
