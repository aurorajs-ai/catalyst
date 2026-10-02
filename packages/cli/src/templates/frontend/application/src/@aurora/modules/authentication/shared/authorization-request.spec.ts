import '@angular/compiler';
import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local',
    oAuth: { applicationCode: 'aurora' },
  },
}));

import {
  AUTHORIZATION_REQUEST_KEY,
  clearPendingAuthorizationRequest,
  readPendingAuthorizationRequest,
  startAuthorizationRequest,
} from './authorization-request';
import { deriveCodeChallenge } from './pkce';

let assigned = '';

beforeEach(() => {
  sessionStorage.clear();
  assigned = '';
  vi.stubGlobal('location', {
    ...window.location,
    origin: 'http://localhost:4200',
    get href() {
      return assigned;
    },
    set href(value: string) {
      assigned = value;
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

describe('startAuthorizationRequest', () => {
  it('stores { state, codeVerifier, redirectURL } in sessionStorage', async () => {
    await startAuthorizationRequest('/iam/accounts');

    const stored = JSON.parse(sessionStorage.getItem(AUTHORIZATION_REQUEST_KEY) ?? 'null');
    expect(Object.keys(stored).sort()).toEqual(['codeVerifier', 'redirectURL', 'state']);
    expect(stored.redirectURL).toBe('/iam/accounts');
    expect(stored.codeVerifier).toHaveLength(43);
    expect(readPendingAuthorizationRequest()).toEqual(stored);
  });

  it('navigates to /o-auth/authorize with the S256 challenge of the stored verifier', async () => {
    await startAuthorizationRequest('/iam/accounts');

    const stored = readPendingAuthorizationRequest()!;
    const url = new URL(assigned);
    expect(`${url.origin}${url.pathname}`).toBe('http://localhost:8080/api/o-auth/authorize');
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('client_id')).toBe('aurora');
    expect(url.searchParams.get('redirect_uri')).toBe('http://localhost:4200/auth/callback');
    expect(url.searchParams.get('state')).toBe(stored.state);
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toBe(
      await deriveCodeChallenge(stored.codeVerifier),
    );
  });

  it('uses a fresh state and verifier for every request', async () => {
    await startAuthorizationRequest('/a');
    const first = readPendingAuthorizationRequest()!;
    await startAuthorizationRequest('/b');
    const second = readPendingAuthorizationRequest()!;

    expect(second.state).not.toBe(first.state);
    expect(second.codeVerifier).not.toBe(first.codeVerifier);
  });
});

describe('pending authorization request', () => {
  it('reads null when nothing is pending or the stored value is malformed', () => {
    expect(readPendingAuthorizationRequest()).toBeNull();
    sessionStorage.setItem(AUTHORIZATION_REQUEST_KEY, '{not json');
    expect(readPendingAuthorizationRequest()).toBeNull();
  });

  it('clears the pending request', async () => {
    await startAuthorizationRequest('/a');
    clearPendingAuthorizationRequest();

    expect(readPendingAuthorizationRequest()).toBeNull();
  });
});
