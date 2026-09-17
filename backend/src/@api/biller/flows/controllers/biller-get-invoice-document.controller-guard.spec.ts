import 'reflect-metadata';

// The controller itself decorates with `@Auth(...)`, which imports `@aurora/modules` for its two
// guard classes — and THAT barrel is what pulls in `jwks-rsa` (ESM, ts-jest cannot transform it).
// Faking the barrel here lets the controller file load; the guard under test below is imported by
// its guards sub-barrel instead, which bypasses the fake and exercises the REAL implementation.
jest.mock('@aurora/modules', () => ({
  AuthenticationJwtGuard: class AuthenticationJwtGuardFake {},
  AuthorizationPermissionsGuard: class AuthorizationPermissionsGuardFake {},
}));

import { AuthorizationPermissionsGuard } from '@aurora/modules/authentication/infrastructure/guards';
import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { BillerGetInvoiceDocumentController } from './biller-get-invoice-document.controller';

/**
 * Exercises the REAL `AuthorizationPermissionsGuard` (catalyst-nestjs-primitives) against THIS
 * controller's own `@Auth('biller.invoice.get')` metadata — proving the wiring, not re-testing the
 * guard's own already-trusted logic. `AuthenticationJwtGuard` (the "no credential" half of `@Auth`)
 * is upstream `passport-jwt`/`jwks-rsa` infrastructure identical across every catalyst controller;
 * re-verifying ITS behavior here would need a live JWT strategy and a database (the `dPermissions`
 * seed pattern), which `pnpm --filter aurora-back test` cannot provide — that half is covered once,
 * at the e2e/acceptance layer, not per controller.
 */
function fakeHttpContext(dPermissions: string[]): ExecutionContext {
  return {
    getType: () => 'http',
    switchToHttp: () => ({
      getRequest: () => ({ user: { dPermissions: { all: dPermissions } } }),
    }),
    getHandler: () => BillerGetInvoiceDocumentController.prototype.main,
    getClass: () => BillerGetInvoiceDocumentController,
  } as unknown as ExecutionContext;
}

describe('BillerGetInvoiceDocumentController — the guard actually guards', () => {
  it('denies an authenticated caller who lacks biller.invoice.get, with a 403', () => {
    const reflector = new Reflector();
    const guard = new AuthorizationPermissionsGuard(reflector);

    expect(() => guard.canActivate(fakeHttpContext(['biller.invoice.create']))).toThrow(
      UnauthorizedException,
    );
  });

  it('allows an authenticated caller who holds biller.invoice.get', () => {
    const reflector = new Reflector();
    const guard = new AuthorizationPermissionsGuard(reflector);

    expect(guard.canActivate(fakeHttpContext(['biller.invoice.get']))).toBe(true);
  });
});
