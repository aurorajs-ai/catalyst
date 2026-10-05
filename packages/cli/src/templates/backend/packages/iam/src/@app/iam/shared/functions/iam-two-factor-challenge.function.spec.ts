import { createHash } from 'node:crypto';
import {
  iamCreateTwoFactorChallenge,
  iamHashTwoFactorChallengeVerifier,
  iamParseTwoFactorChallenge,
  iamTwoFactorChallengeMatches,
} from './iam-two-factor-challenge.function.js';

const USER_ID = '3f2b8c1e-5d4a-4f6b-9a7c-1e2d3c4b5a69';

describe('iamCreateTwoFactorChallenge', () => {
  it('builds <userId>.<verifier> and returns the digest of the verifier only', () => {
    const { challenge, digest } = iamCreateTwoFactorChallenge(USER_ID);

    const [userId, verifier] = challenge.split('.');
    expect(userId).toBe(USER_ID);
    expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(digest).toBe(createHash('sha256').update(verifier).digest('hex'));
    expect(challenge).not.toContain(digest);
  });

  it('is different on every call', () => {
    expect(iamCreateTwoFactorChallenge(USER_ID).challenge).not.toBe(
      iamCreateTwoFactorChallenge(USER_ID).challenge,
    );
  });
});

describe('iamParseTwoFactorChallenge', () => {
  it('round-trips what it creates', () => {
    const { challenge } = iamCreateTwoFactorChallenge(USER_ID);

    const parsed = iamParseTwoFactorChallenge(challenge);

    expect(parsed?.userId).toBe(USER_ID);
    expect(challenge).toBe(`${USER_ID}.${parsed?.verifier}`);
  });

  it.each([
    ['empty', ''],
    ['no separator', USER_ID],
    ['empty verifier', `${USER_ID}.`],
    [
      'id that is not a uuid (it would reach the database as a cast error)',
      'abc.verifierverifierverifierverifierverifier1',
    ],
    ['two separators', `${USER_ID}.a.b`],
    ['verifier outside base64url', `${USER_ID}.${'a'.repeat(42)}!`],
  ])('returns null for %s', (_label, value) => {
    expect(iamParseTwoFactorChallenge(value)).toBeNull();
  });
});

describe('iamTwoFactorChallengeMatches', () => {
  it('accepts the verifier whose digest is stored', () => {
    const { challenge, digest } = iamCreateTwoFactorChallenge(USER_ID);
    const parsed = iamParseTwoFactorChallenge(challenge)!;

    expect(iamTwoFactorChallengeMatches(parsed.verifier, digest)).toBe(true);
  });

  it('rejects another verifier, a missing digest and a malformed digest', () => {
    const { digest } = iamCreateTwoFactorChallenge(USER_ID);

    expect(iamTwoFactorChallengeMatches('another-verifier', digest)).toBe(false);
    expect(iamTwoFactorChallengeMatches('anything', null)).toBe(false);
    expect(iamTwoFactorChallengeMatches('anything', 'short')).toBe(false);
  });

  it('hashes with the same function that stores the digest', () => {
    expect(iamHashTwoFactorChallengeVerifier('v')).toBe(
      createHash('sha256').update('v').digest('hex'),
    );
  });
});
