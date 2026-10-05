import {
  iamBase32Decode,
  iamBase32Encode,
  iamBuildOtpauthUri,
  iamGenerateTotpSecret,
  iamHotp,
  iamTotpMatchStep,
} from './iam-totp.function.js';

// RFC 6238 Appendix B / RFC 4226 Appendix D share this ASCII secret.
const RFC_SECRET_BYTES = Buffer.from('12345678901234567890', 'ascii');
const RFC_SECRET_BASE32 = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ';

describe('base32 (RFC 4648, no padding)', () => {
  it.each([
    ['', ''],
    ['f', 'MY'],
    ['fo', 'MZXQ'],
    ['foo', 'MZXW6'],
    ['foob', 'MZXW6YQ'],
    ['fooba', 'MZXW6YTB'],
    ['foobar', 'MZXW6YTBOI'],
  ])('encodes the RFC vector %j as %s', (plain, encoded) => {
    expect(iamBase32Encode(Buffer.from(plain, 'ascii'))).toBe(encoded);
  });

  it('decodes what it encodes, for every length of a random buffer', () => {
    for (let length = 0; length <= 40; length++) {
      const bytes = Buffer.from(Array.from({ length }, (_, i) => (i * 37 + length) % 256));
      expect(iamBase32Decode(iamBase32Encode(bytes)).equals(bytes)).toBe(true);
    }
  });

  it('decodes the RFC test secret', () => {
    expect(iamBase32Decode(RFC_SECRET_BASE32).equals(RFC_SECRET_BYTES)).toBe(true);
  });

  it('accepts lowercase and ignores spaces, as authenticator apps display them', () => {
    expect(
      iamBase32Decode('gezd gnbv gy3t qojq gezd gnbv gy3t qojq').equals(RFC_SECRET_BYTES),
    ).toBe(true);
  });

  it('rejects a character outside the alphabet instead of decoding garbage', () => {
    expect(() => iamBase32Decode('MZXW6!')).toThrow();
    expect(() => iamBase32Decode('MZXW1')).toThrow();
  });
});

describe('iamGenerateTotpSecret', () => {
  it('is 32 base32 characters carrying 20 bytes (160 bits)', () => {
    const secret = iamGenerateTotpSecret();

    expect(secret).toMatch(/^[A-Z2-7]{32}$/);
    expect(iamBase32Decode(secret)).toHaveLength(20);
  });

  it('is different on every call', () => {
    expect(iamGenerateTotpSecret()).not.toBe(iamGenerateTotpSecret());
  });
});

describe('iamHotp (RFC 4226 Appendix D)', () => {
  it.each([
    [0, '755224'],
    [1, '287082'],
    [2, '359152'],
    [3, '969429'],
    [4, '338314'],
    [5, '254676'],
    [6, '287922'],
    [7, '162583'],
    [8, '399871'],
    [9, '520489'],
  ])('counter %i gives %s', (counter, code) => {
    expect(iamHotp(RFC_SECRET_BYTES, counter)).toBe(code);
  });

  it('keeps leading zeros (6 characters always)', () => {
    // RFC 6238 vector at T=1111111111 truncates to 050471.
    expect(iamHotp(RFC_SECRET_BYTES, Math.floor(1111111111 / 30))).toBe('050471');
  });
});

describe('iamTotpMatchStep (RFC 6238 SHA-1, 6 digits, 30 s)', () => {
  it.each([
    [59, '287082'],
    [1111111109, '081804'],
    [1111111111, '050471'],
    [1234567890, '005924'],
    [2000000000, '279037'],
    [20000000000, '353130'],
  ])('at T=%i the code %s matches its own step', (seconds, code) => {
    expect(iamTotpMatchStep(RFC_SECRET_BASE32, code, seconds)).toBe(Math.floor(seconds / 30));
  });

  it('accepts the code of the previous step and reports THAT step', () => {
    const now = 1111111109; // step 37037036
    const previous = iamHotp(RFC_SECRET_BYTES, Math.floor(now / 30) - 1);

    expect(iamTotpMatchStep(RFC_SECRET_BASE32, previous, now)).toBe(Math.floor(now / 30) - 1);
  });

  it('accepts the code of the next step (clock skew the other way)', () => {
    const now = 1111111109;
    const next = iamHotp(RFC_SECRET_BYTES, Math.floor(now / 30) + 1);

    expect(iamTotpMatchStep(RFC_SECRET_BASE32, next, now)).toBe(Math.floor(now / 30) + 1);
  });

  it('rejects the codes two steps away on both sides', () => {
    const now = 1111111109;
    const step = Math.floor(now / 30);

    expect(
      iamTotpMatchStep(RFC_SECRET_BASE32, iamHotp(RFC_SECRET_BYTES, step - 2), now),
    ).toBeNull();
    expect(
      iamTotpMatchStep(RFC_SECRET_BASE32, iamHotp(RFC_SECRET_BYTES, step + 2), now),
    ).toBeNull();
  });

  it('rejects a wrong code', () => {
    expect(iamTotpMatchStep(RFC_SECRET_BASE32, '000000', 59)).toBeNull();
  });

  it.each(['', '28708', '2870822', '28708a', ' 287082', '287 082'])(
    'rejects the malformed code %j without computing anything',
    (code) => {
      expect(iamTotpMatchStep(RFC_SECRET_BASE32, code, 59)).toBeNull();
    },
  );
});

describe('iamBuildOtpauthUri', () => {
  it('carries the secret, issuer, label and the fixed algorithm parameters', () => {
    const uri = iamBuildOtpauthUri({
      secret: RFC_SECRET_BASE32,
      issuer: 'Aurora',
      accountName: 'carlos',
    });

    expect(uri).toBe(
      `otpauth://totp/Aurora:carlos?secret=${RFC_SECRET_BASE32}&issuer=Aurora&algorithm=SHA1&digits=6&period=30`,
    );
  });

  it('percent-encodes the issuer and the account name in the label and the query', () => {
    const uri = iamBuildOtpauthUri({
      secret: RFC_SECRET_BASE32,
      issuer: 'Aurora & Co',
      accountName: 'a@b.c',
    });

    expect(uri).toContain('otpauth://totp/Aurora%20%26%20Co:a%40b.c?');
    expect(uri).toContain('issuer=Aurora%20%26%20Co&');
  });
});
