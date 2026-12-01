// T-457 — per-account isolation of the hub API surface.
//
// Threat: the generated `app-account` pivot endpoints take `accountId` from the client payload, so
// one account could read, create or delete another account's launchpad preferences
// (BR-HUB-APP-ACCOUNT-001: the account always comes from the JWT). The pivot keeps only its
// internal services, used by toggle-favorite, save-my-launchpad-layout and my-preferences.

import { HubModule } from './hub.module.js';

describe('HubModule registers no generic app-account transport', () => {
  const names = (key: 'controllers' | 'providers'): string[] =>
    (Reflect.getMetadata(key, HubModule) as unknown[])
      .map((entry) => (typeof entry === 'function' ? entry.name : ''))
      .filter(Boolean);

  it('has no app-account controller', () => {
    expect(names('controllers').filter((n) => /AppAccount|AppsAccounts/.test(n))).toEqual([]);
  });

  it('has no app-account resolver', () => {
    expect(
      names('providers').filter((n) => /Resolver$/.test(n) && /AppAccount|AppsAccounts/.test(n)),
    ).toEqual([]);
  });
});
