import { HttpException } from '@nestjs/common';
import { MaskedPropertyQueryError } from './masked-property-query.error.js';

describe('MaskedPropertyQueryError', () => {
  it('is an HttpException with status 403', () => {
    const error = new MaskedPropertyQueryError({
      property: 'token',
      aggregate: 'OAuthAccessToken',
    });

    expect(error).toBeInstanceOf(HttpException);
    expect(error.getStatus()).toBe(403);
  });

  it('the body matches the design D6 shape exactly', () => {
    const error = new MaskedPropertyQueryError({
      property: 'token',
      aggregate: 'OAuthAccessToken',
    });

    expect(error.getResponse()).toEqual({
      statusCode: 403,
      error: 'Forbidden',
      message: 'Query on masked property "token" of OAuthAccessToken is not allowed.',
      translation: 'Errors.MaskedPropertyNotQueryable',
      params: { property: 'token', aggregate: 'OAuthAccessToken' },
    });
  });

  it('getStatus() equals body.statusCode', () => {
    const error = new MaskedPropertyQueryError({ property: 'password', aggregate: 'IamUser' });
    const body = error.getResponse() as { statusCode: number };

    expect(error.getStatus()).toBe(body.statusCode);
  });

  // A "carries no SQL / no bound parameters" assertion was deliberately NOT added here (SPEC
  // CONFORMITY gate finding, guard-masked-properties-in-query-dsl). The constructor's only
  // inputs are `property` and `aggregate` — two strings this test itself supplies — so no SQL
  // fragment or driver-bound parameter could ever reach the body; asserting their absence would
  // test this fixture's own literals, not the class. The exact-shape assertion above
  // (`toEqual` against the full D6 body) already pins every field the response can carry, so a
  // future change that somehow introduced a stray field would fail THAT test. The equivalent,
  // MEANINGFUL assertion — that a real 403 response body never contains the raw secret value —
  // lives in the e2e suite (`masked-property-query-guard.e2e-spec.ts`, "discloses nothing"),
  // where the value flows through a real repository call and a real HTTP response.
});
