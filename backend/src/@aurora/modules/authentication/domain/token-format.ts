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
