import '@angular/compiler';
import { deriveCodeChallenge, generateCodeVerifier, generateState } from './pkce';

describe('pkce helpers', () => {
  it('generates a 43-character verifier from the RFC 7636 unreserved alphabet', () => {
    const verifier = generateCodeVerifier();

    expect(verifier).toHaveLength(43);
    expect(verifier).toMatch(/^[A-Za-z0-9\-._~]+$/);
  });

  it('generates a distinct verifier and state on every call', () => {
    expect(generateCodeVerifier()).not.toBe(generateCodeVerifier());
    expect(generateState()).not.toBe(generateState());
  });

  it('generates a URL-safe state', () => {
    expect(generateState()).toMatch(/^[A-Za-z0-9\-_]{22,}$/);
  });

  it('derives the S256 challenge of the RFC 7636 Appendix B vector', async () => {
    const challenge = await deriveCodeChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk');

    expect(challenge).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });
});
