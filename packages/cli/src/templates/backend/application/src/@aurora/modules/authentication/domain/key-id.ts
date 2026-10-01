import { createHash, createPublicKey } from 'node:crypto';

/**
 * `kid` of the signing key: first 16 hex chars of sha256 over the SPKI PEM. The signer stamps it
 * in every token header and the JWKS endpoint publishes it; both call this function so they can
 * never disagree. The key is re-exported as SPKI first so the id depends on the key material, not
 * on how the PEM file happens to be formatted.
 */
export function buildKeyId(publicKeyPem: string): string {
  const spki = createPublicKey({ key: publicKeyPem, format: 'pem' }).export({
    format: 'pem',
    type: 'spki',
  });
  return createHash('sha256').update(spki).digest('hex').substring(0, 16);
}
