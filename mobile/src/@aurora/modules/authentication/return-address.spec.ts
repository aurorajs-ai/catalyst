import { defineEnvironment } from 'environments/environment.type';

const base = {
  api: { graphql: 'https://api.example.test/graphql', rest: 'https://api.example.test/api' },
  lang: { fallback: 'es', langs: ['es'] },
  appearance: { palette: 'neutral', style: 'soft' } as const,
};

describe('the return address of a deployed build', () => {
  it('accepts an https address on the domain of the environment', () => {
    expect(
      defineEnvironment({
        ...base,
        production: true,
        oAuth: {
          applicationCode: 'aurora-mobile',
          returnAddress: 'https://app.example.test/mobile/auth/callback',
        },
      }).oAuth.returnAddress,
    ).toContain('https://app.example.test');
  });

  it('fails the build when a production configuration names a loopback address in oAuth.returnAddress', () => {
    defineEnvironment({
      ...base,
      production: true,
      oAuth: {
        applicationCode: 'aurora-mobile',
        // @ts-expect-error a production build must not use a loopback return address
        returnAddress: 'http://localhost:8299/auth/callback',
      },
    });
  });

  it('fails the build for the other loopback spellings too', () => {
    for (const address of [
      'http://127.0.0.1:8299/auth/callback',
      'http://[::1]:8299/auth/callback',
    ] as const) {
      defineEnvironment({
        ...base,
        production: true,
        // @ts-expect-error a production build must not use a loopback return address
        oAuth: { applicationCode: 'aurora-mobile', returnAddress: address },
      });
    }
  });

  it('allows a loopback address in development', () => {
    expect(
      defineEnvironment({
        ...base,
        production: false,
        oAuth: {
          applicationCode: 'aurora-mobile',
          returnAddress: 'http://localhost:8299/auth/callback',
        },
      }).production,
    ).toBe(false);
  });
});
