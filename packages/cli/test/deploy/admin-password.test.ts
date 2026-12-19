import { expect } from 'chai';

import { assertCoolifyAdminPassword } from '../../src/deploy/domain/admin-password.ts';

function errorOf(password?: string): string {
  try {
    assertCoolifyAdminPassword(password);
  } catch (error) {
    return (error as Error).message;
  }

  throw new Error('expected the password to be rejected');
}

describe('assertCoolifyAdminPassword', () => {
  it('accepts a password that meets every rule', () => {
    expect(() => assertCoolifyAdminPassword('Str0ng!pass')).to.not.throw();
  });

  it('names the variable when the password is absent', () => {
    expect(errorOf()).to.include('CATALYST_COOLIFY_ADMIN_PASSWORD');
  });

  it('states that the admin account does not exist yet, which also covers the recovery path', () => {
    expect(errorOf()).to.include('Coolify admin account does not exist on the server yet');
  });

  it('names the variable when the password is empty', () => {
    expect(errorOf('')).to.include('CATALYST_COOLIFY_ADMIN_PASSWORD');
  });

  it('rejects fewer than 8 characters', () => {
    const message = errorOf('Ab1!xyz');

    expect(message).to.include('CATALYST_COOLIFY_ADMIN_PASSWORD');
    expect(message).to.include('at least 8 characters');
  });

  it('rejects a password without an uppercase letter', () => {
    expect(errorOf('str0ng!pass')).to.include('an uppercase letter');
  });

  it('rejects a password without a lowercase letter', () => {
    expect(errorOf('STR0NG!PASS')).to.include('a lowercase letter');
  });

  it('rejects a password without a digit', () => {
    expect(errorOf('Strong!pass')).to.include('a digit');
  });

  it('rejects a password without a symbol', () => {
    expect(errorOf('Str0ngpass1')).to.include('a symbol');
  });

  it('lists every unmet rule for the weak password "password"', () => {
    const message = errorOf('password');

    expect(message).to.include('an uppercase letter');
    expect(message).to.include('a digit');
    expect(message).to.include('a symbol');
    expect(message).to.not.include('a lowercase letter');
  });

  it('never echoes the password in the error', () => {
    expect(errorOf('weakpw')).to.not.include('weakpw');
  });
});
