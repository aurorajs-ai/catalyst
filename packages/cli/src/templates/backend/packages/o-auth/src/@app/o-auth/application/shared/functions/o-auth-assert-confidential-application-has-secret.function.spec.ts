import { OAuthApplicationTokenEndpointAuthMethodEnum } from '@api/graphql.js';
import { BadRequestException } from '@nestjs/common';

import { assertConfidentialApplicationHasSecret } from './o-auth-assert-confidential-application-has-secret.function.js';

const { NONE, CLIENT_SECRET_BASIC } = OAuthApplicationTokenEndpointAuthMethodEnum;

describe('assertConfidentialApplicationHasSecret', () => {
  it('accepts a public (NONE) application with no secret', () => {
    expect(() =>
      assertConfidentialApplicationHasSecret({ tokenEndpointAuthMethod: NONE, secret: null }),
    ).not.toThrow();
  });

  it('accepts a confidential application that carries a secret', () => {
    expect(() =>
      assertConfidentialApplicationHasSecret({
        tokenEndpointAuthMethod: CLIENT_SECRET_BASIC,
        secret: '$2b$10$hash',
      }),
    ).not.toThrow();
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['empty string', ''],
  ])('rejects a confidential application whose secret is %s', (_label, secret) => {
    expect(() =>
      assertConfidentialApplicationHasSecret({
        tokenEndpointAuthMethod: CLIENT_SECRET_BASIC,
        secret,
      }),
    ).toThrow(BadRequestException);
  });

  it('treats an omitted method as CLIENT_SECRET_BASIC (the column default)', () => {
    expect(() =>
      assertConfidentialApplicationHasSecret({ tokenEndpointAuthMethod: undefined, secret: null }),
    ).toThrow(BadRequestException);
  });

  it('rejects with a translated 400 body', () => {
    let thrown: unknown;
    try {
      assertConfidentialApplicationHasSecret({
        tokenEndpointAuthMethod: CLIENT_SECRET_BASIC,
        secret: null,
      });
    } catch (err) {
      thrown = err;
    }

    expect((thrown as BadRequestException).getResponse()).toMatchObject({
      statusCode: 400,
      translation: 'o-auth.application.Errors.SecretRequired',
    });
  });
});
