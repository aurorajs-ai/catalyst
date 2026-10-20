import { iag7ResolveBtpConfig } from './iag7-resolve-btp-config.function.js';

describe('iag7ResolveBtpConfig', () => {
  const complete = {
    IAG7_BTP_INVOICE_URL: 'https://btp.example.invalid/travel/invoice',
    IAG7_BTP_TOKEN_URL: 'https://auth.example.invalid/oauth/token',
    IAG7_BTP_CLIENT_ID: 'sb-client-id-0000',
    IAG7_BTP_CLIENT_SECRET: 'fictitious-secret-0000',
  };

  it('returns the four settings when all are present', () => {
    expect(iag7ResolveBtpConfig(complete)).toStrictEqual({
      invoiceUrl: complete.IAG7_BTP_INVOICE_URL,
      tokenUrl: complete.IAG7_BTP_TOKEN_URL,
      clientId: complete.IAG7_BTP_CLIENT_ID,
      clientSecret: complete.IAG7_BTP_CLIENT_SECRET,
    });
  });

  it.each(Object.keys(complete))('fails naming %s when it is missing', (name) => {
    const { [name]: _removed, ...env } = complete as Record<string, string>;

    expect(() => iag7ResolveBtpConfig(env)).toThrow(name);
  });

  it.each(['', '   '])('treats a blank value (%j) as missing', (blank) => {
    expect(() => iag7ResolveBtpConfig({ ...complete, IAG7_BTP_CLIENT_ID: blank })).toThrow(
      'IAG7_BTP_CLIENT_ID',
    );
  });

  it('names every missing variable in one error, and only the missing ones', () => {
    const env = { IAG7_BTP_CLIENT_ID: complete.IAG7_BTP_CLIENT_ID };

    const message = (() => {
      try {
        iag7ResolveBtpConfig(env);
      } catch (error) {
        return (error as Error).message;
      }
      return '';
    })();

    expect(message).toContain('IAG7_BTP_INVOICE_URL');
    expect(message).toContain('IAG7_BTP_TOKEN_URL');
    expect(message).toContain('IAG7_BTP_CLIENT_SECRET');
    expect(message).not.toContain('IAG7_BTP_CLIENT_ID');
  });

  it('puts no configured value in the message, even when other variables are present', () => {
    const env = {
      IAG7_BTP_INVOICE_URL: complete.IAG7_BTP_INVOICE_URL,
      IAG7_BTP_CLIENT_ID: complete.IAG7_BTP_CLIENT_ID,
    };

    const message = (() => {
      try {
        iag7ResolveBtpConfig(env);
      } catch (error) {
        return (error as Error).message;
      }
      return '';
    })();

    expect(message).not.toBe('');
    expect(message).not.toContain(complete.IAG7_BTP_INVOICE_URL);
    expect(message).not.toContain(complete.IAG7_BTP_CLIENT_ID);
  });

  it('reads process.env by default', () => {
    const snapshot = { ...process.env };
    Object.assign(process.env, complete);
    try {
      expect(iag7ResolveBtpConfig().clientId).toBe(complete.IAG7_BTP_CLIENT_ID);
    } finally {
      for (const name of Object.keys(complete)) {
        if (snapshot[name] === undefined) delete process.env[name];
        else process.env[name] = snapshot[name];
      }
    }
  });
});
