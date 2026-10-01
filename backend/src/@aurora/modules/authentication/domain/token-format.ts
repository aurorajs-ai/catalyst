/**
 * Single issuer for every token the platform signs (access JWT and hub session). The signer, the
 * local-provider verifier and the satellite consumer must all use this one value, or a hub token
 * is rejected by its own consumers.
 */
export const TOKEN_ISSUER = 'Aurora Catalyst';

/**
 * Both token kinds share one RS256 key, so the JOSE header `typ` is what tells them apart
 * (RFC 9068 for the access token). A verifier must check it, or a hub session cookie could be
 * replayed as a bearer token and the other way round.
 */
export const ACCESS_TOKEN_TYP = 'at+jwt';
export const HUB_SESSION_TOKEN_TYP = 'hub-session+jwt';

/**
 * Reads the RFC 8693 actor id (`act.sub`) from a verified access-token payload; null on a normal
 * token. One reader shared by the signer's verifier and the passport strategy, so the two can
 * never disagree on what counts as an impersonation token.
 */
export const readActorId = (payload: Record<string, unknown>): string | null => {
  const actor = payload.act;
  if (typeof actor !== 'object' || actor === null) return null;
  const actorId = (actor as { sub?: unknown }).sub;
  return typeof actorId === 'string' ? actorId : null;
};
