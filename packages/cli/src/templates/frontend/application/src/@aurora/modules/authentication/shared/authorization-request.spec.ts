import { vi } from 'vitest';

vi.mock('environments/environment', () => ({
  environment: {
    api: { rest: 'http://localhost:8080/api', graphql: 'http://localhost:8080/graphql' },
    authStrategy: 'local',
    oAuth: { applicationCode: 'aurora' },
  },
}));

import { startSignIn, takeRedirectURL } from './authorization-request';

let assignedHref: string;

beforeEach(() => {
  sessionStorage.clear();
  assignedHref = '';
  vi.stubGlobal('location', {
    get href() {
      return assignedHref;
    },
    set href(value: string) {
      assignedHref = value;
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

describe('startSignIn', () => {
  it('navigates to the backend login and keeps only redirectURL', () => {
    startSignIn('/iam/accounts');

    expect(assignedHref).toBe('http://localhost:8080/api/auth/login');
    expect(sessionStorage.length).toBe(1);
    expect(sessionStorage.getItem('redirectURL')).toBe('/iam/accounts');
  });

  it('keeps a pending redirectURL when the caller has no URL of its own', () => {
    sessionStorage.setItem('redirectURL', '/iam/accounts');

    startSignIn();

    expect(sessionStorage.getItem('redirectURL')).toBe('/iam/accounts');
    expect(assignedHref).toContain('/auth/login');
  });
});

describe('takeRedirectURL', () => {
  it('reads the pending value once', () => {
    sessionStorage.setItem('redirectURL', '/iam/accounts');

    expect(takeRedirectURL()).toBe('/iam/accounts');
    expect(takeRedirectURL()).toBeNull();
  });
});
