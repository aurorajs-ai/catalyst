import { authenticatedAccountToRequestIdentity } from './authenticated-account-to-request-identity.js';

describe('authenticatedAccountToRequestIdentity', () => {
  it('maps an account to an account actor with its impersonator and tenants', () => {
    expect(
      authenticatedAccountToRequestIdentity({
        id: 'B',
        impersonatedBy: 'A',
        dTenants: ['t1', 't2'],
      }),
    ).toEqual({
      actor: { kind: 'account', id: 'B' },
      impersonatedBy: 'A',
      tenants: ['t1', 't2'],
    });
  });

  it('keeps a null impersonator and an empty tenant list as they are', () => {
    expect(
      authenticatedAccountToRequestIdentity({ id: 'B', impersonatedBy: null, dTenants: [] }),
    ).toEqual({ actor: { kind: 'account', id: 'B' }, impersonatedBy: null, tenants: [] });
  });

  it('copies the tenants so a later change of the account does not reach the identity', () => {
    const account = { id: 'B', impersonatedBy: null, dTenants: ['t1'] };

    const identity = authenticatedAccountToRequestIdentity(account);
    account.dTenants.push('t2');

    expect(identity.tenants).toEqual(['t1']);
  });
});
