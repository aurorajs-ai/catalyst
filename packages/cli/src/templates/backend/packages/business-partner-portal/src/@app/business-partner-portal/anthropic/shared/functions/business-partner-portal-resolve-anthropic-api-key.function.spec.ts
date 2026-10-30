import { businessPartnerPortalResolveAnthropicApiKey } from './business-partner-portal-resolve-anthropic-api-key.function.js';

const API_KEY_ENV_KEY = 'ANTHROPIC_API_KEY';
const FICTITIOUS_API_KEY = 'sk-ant-fictitious-0000';

describe('businessPartnerPortalResolveAnthropicApiKey', () => {
  const snapshot = process.env[API_KEY_ENV_KEY];

  afterEach(() => {
    if (snapshot === undefined) {
      delete process.env[API_KEY_ENV_KEY];
    } else {
      process.env[API_KEY_ENV_KEY] = snapshot;
    }
  });

  const messageOf = (call: () => unknown): string => {
    try {
      call();
    } catch (error) {
      return (error as Error).message;
    }
    throw new Error('Expected the call to throw');
  };

  it('returns the key when it is set', () => {
    process.env[API_KEY_ENV_KEY] = FICTITIOUS_API_KEY;

    expect(businessPartnerPortalResolveAnthropicApiKey()).toBe(FICTITIOUS_API_KEY);
  });

  it.each([
    ['missing', undefined],
    ['empty', ''],
    ['blank', '   '],
  ])('throws naming the variable when it is %s', (_label, value) => {
    if (value === undefined) {
      delete process.env[API_KEY_ENV_KEY];
    } else {
      process.env[API_KEY_ENV_KEY] = value;
    }

    expect(messageOf(() => businessPartnerPortalResolveAnthropicApiKey())).toContain(
      API_KEY_ENV_KEY,
    );
  });

  it('never puts a credential value in the message', () => {
    process.env[API_KEY_ENV_KEY] = '   ';

    expect(messageOf(() => businessPartnerPortalResolveAnthropicApiKey())).not.toMatch(/sk-ant/);
  });
});
