import type { IToolsKeyValueConfig } from '@bridges/tools/key-value/ports';
import { Logger } from '@nestjs/common';
import {
  DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST,
  IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR,
  IMPERSONATION_PRIVILEGE_DENYLIST_KEY,
  permissionGrantsPrivilege,
  resolveImpersonationPrivilegeDenylist,
} from './impersonation-privilege-denylist';

// NEW-1 / RESIDUAL-2 (security review, post-F2) — sentinel asserting the floor export exists and
// is non-empty, so a future refactor that deletes or empties it fails loudly here first.
describe('IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR', () => {
  it('is exported and non-empty', () => {
    expect(IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR.length).toBeGreaterThan(0);
  });
});

describe('permissionGrantsPrivilege', () => {
  it('matches the founding exact literal — oAuth.credential.impersonalize', () => {
    expect(
      permissionGrantsPrivilege(
        'oAuth.credential.impersonalize',
        DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST,
      ),
    ).toBe(true);
  });

  it.each([
    'iam.role.create',
    'iam.role.update',
    'iam.role.upsert',
    'iam.role.delete',
    'iam.account.create',
    'iam.account.update',
    'iam.account.upsert',
    'iam.account.delete',
    'iam.permission.create',
    'iam.permission.update',
    'iam.permission.upsert',
    'iam.permission.delete',
    'oAuth.client.create',
    'oAuth.client.update',
    'oAuth.client.upsert',
    'oAuth.client.delete',
    'oAuth.application.create',
    'oAuth.application.update',
    'oAuth.application.upsert',
    'oAuth.application.delete',
    'oAuth.credential.create',
    'oAuth.credential.update',
    'oAuth.credential.upsert',
    'oAuth.credential.delete',
    // NEW-1 fix — tools.keyValue.* write surface. Without this entry, a target holding
    // tools.keyValue.update could mutate the deny-list's own key-value key from inside the
    // impersonated session (see the module doc comment for the full exploit chain).
    'tools.keyValue.create',
    'tools.keyValue.update',
    'tools.keyValue.upsert',
    'tools.keyValue.delete',
    // RESIDUAL-2 fix — oAuth.authorizationCode.* write surface. Without this entry, a target
    // holding oAuth.authorizationCode.create could mint a code bound to an arbitrary admin
    // account and exchange it for a full, non-impersonation token pair with no `act` claim.
    'oAuth.authorizationCode.create',
    'oAuth.authorizationCode.update',
    'oAuth.authorizationCode.upsert',
    'oAuth.authorizationCode.delete',
    // RESIDUAL-3 fix (retraction) — oAuth.accessToken.* / oAuth.refreshToken.* write surface. The
    // refresh grant (o-auth-create-token-refresh.service.ts) reads the refresh row back BY ITS
    // ATTACKER-CHOSEN token value, so a target able to insert one of these rows can mint a full
    // 1-hour access token plus a fresh refresh token, with no `act` claim.
    'oAuth.accessToken.create',
    'oAuth.accessToken.update',
    'oAuth.accessToken.upsert',
    'oAuth.accessToken.delete',
    'oAuth.refreshToken.create',
    'oAuth.refreshToken.update',
    'oAuth.refreshToken.upsert',
    'oAuth.refreshToken.delete',
  ])('flags the write permission %s as privilege-granting', (permission) => {
    expect(permissionGrantsPrivilege(permission, DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST)).toBe(
      true,
    );
  });

  // RESIDUAL-3 fix (retraction) — the read carve-out (READ_ONLY_SUFFIXES) must NOT apply to
  // oAuth.accessToken. / oAuth.refreshToken. / oAuth.authorizationCode.: their `token`/`code`
  // column is `type: 'text'` (unmasked), so the READ verb itself hands back a usable credential.
  // A target holding only `oAuth.accessToken.get` can read a raw JWT through the ordinary query
  // surface and use it directly as Bearer — the sharpest chain in the finding, needing no write
  // permission at all.
  it.each([
    'oAuth.accessToken.get',
    'oAuth.accessToken.access',
    'oAuth.refreshToken.get',
    'oAuth.refreshToken.access',
    'oAuth.authorizationCode.get',
    'oAuth.authorizationCode.access',
  ])(
    'flags the credential-bearing read permission %s as privilege-granting (read carve-out does not apply)',
    (permission) => {
      expect(permissionGrantsPrivilege(permission, DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST)).toBe(
        true,
      );
    },
  );

  it.each([
    'iam.role.access',
    'iam.role.get',
    'iam.account.access',
    'iam.account.get',
    'iam.permission.access',
    'iam.permission.get',
    'oAuth.client.access',
    'oAuth.client.get',
    'oAuth.application.access',
    'oAuth.application.get',
    'oAuth.credential.access',
    'oAuth.credential.get',
    // NEW-1 — read-only permissions of tools.keyValue must NOT trigger the veto either, same
    // convention as every other module above. NOTE: oAuth.authorizationCode.access/.get are
    // deliberately ABSENT from this list — RESIDUAL-3 covers them (see the dedicated it.each
    // above), because a code row is a credential artifact whose `code` column is unmasked, unlike
    // every other denylisted module where the read verb exposes only metadata.
    'tools.keyValue.access',
    'tools.keyValue.get',
  ])(
    'does NOT flag the read-only permission %s — read-only permissions must never trigger the veto',
    (permission) => {
      expect(permissionGrantsPrivilege(permission, DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST)).toBe(
        false,
      );
    },
  );

  it.each(['iam.user.update', 'iam.user.upsert'])(
    'flags the password-reset-capable iam.user permission %s (narrower than the full module prefix)',
    (permission) => {
      expect(permissionGrantsPrivilege(permission, DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST)).toBe(
        true,
      );
    },
  );

  it.each(['create', 'delete', 'get', 'access'])(
    'does NOT flag iam.user.%s — the iam.user entry is deliberately narrow (only update/upsert)',
    (verb) => {
      expect(
        permissionGrantsPrivilege(`iam.user.${verb}`, DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST),
      ).toBe(false);
    },
  );

  it.each(['iam.tag.get', 'iam.tag.create', 'iam.tenant.update', 'oAuth.scope.create'])(
    'does NOT flag %s — outside the denylisted modules entirely',
    (permission) => {
      expect(permissionGrantsPrivilege(permission, DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST)).toBe(
        false,
      );
    },
  );

  it('respects a custom (non-default) denylist passed in — the config override case', () => {
    const customDenylist = ['iam.tag.create'];
    expect(permissionGrantsPrivilege('iam.tag.create', customDenylist)).toBe(true);
    // The default-denylisted permission is NOT in this custom list — must not match.
    expect(permissionGrantsPrivilege('iam.role.create', customDenylist)).toBe(false);
  });
});

describe('resolveImpersonationPrivilegeDenylist', () => {
  const logger = new Logger('test');

  // NEW-1 fix — the configured value is UNIONED with the floor, never used as a replacement.
  // These two tests replace the pre-fix "REPLACES the default" assertions: a configured list ADDS
  // 'iam.tag.create' on top of the floor, it does not narrow the floor away.
  it('unions the configured array with the floor — it can ADD entries, never replace them', async () => {
    const toolsConfig: IToolsKeyValueConfig = {
      getKeyValue: jest.fn().mockResolvedValue(['iam.tag.create']),
      setKeyValue: jest.fn(),
    };

    const result = await resolveImpersonationPrivilegeDenylist(toolsConfig, logger);

    expect(result).toEqual(
      expect.arrayContaining([...IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR, 'iam.tag.create']),
    );
    expect(result.length).toBe(IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR.length + 1);
    expect(toolsConfig.getKeyValue).toHaveBeenCalledWith(IMPERSONATION_PRIVILEGE_DENYLIST_KEY);
  });

  it('an explicit empty array adds nothing — the result is exactly the floor, not an empty veto', async () => {
    const toolsConfig: IToolsKeyValueConfig = {
      getKeyValue: jest.fn().mockResolvedValue([]),
      setKeyValue: jest.fn(),
    };

    const result = await resolveImpersonationPrivilegeDenylist(toolsConfig, logger);

    expect(result).toEqual(IMPERSONATION_PRIVILEGE_DENYLIST_FLOOR);
    expect(result.length).toBeGreaterThan(0);
  });

  // NEW-1 / RESIDUAL-3 fix — the floor survives a hostile override: neither an explicit [] nor a
  // configured list that OMITS floor entries can weaken it. A target holding a floor-listed
  // permission (tools.keyValue.update, oAuth.authorizationCode.create, or — the sharpest chain —
  // a bare READ permission on the two credential-bearing token modules) is refused in both cases.
  it.each([
    { label: 'empty array []', configured: [] as string[] },
    { label: 'a short list omitting floor entries', configured: ['iam.tag.create'] },
  ])(
    'floor survives a hostile override ($label) — write AND credential-read permissions still trigger the veto',
    async ({ configured }) => {
      const toolsConfig: IToolsKeyValueConfig = {
        getKeyValue: jest.fn().mockResolvedValue(configured),
        setKeyValue: jest.fn(),
      };

      const result = await resolveImpersonationPrivilegeDenylist(toolsConfig, logger);

      expect(permissionGrantsPrivilege('tools.keyValue.update', result)).toBe(true);
      expect(permissionGrantsPrivilege('oAuth.authorizationCode.create', result)).toBe(true);
      // RESIDUAL-3 — the credential-bearing READ verbs must survive the hostile override too:
      // this is the sharpest chain in the finding, needing no write permission at all.
      expect(permissionGrantsPrivilege('oAuth.accessToken.get', result)).toBe(true);
      expect(permissionGrantsPrivilege('oAuth.refreshToken.get', result)).toBe(true);
      expect(permissionGrantsPrivilege('oAuth.authorizationCode.get', result)).toBe(true);
      // And the read-only siblings of NON-credential-bearing modules must still NOT trigger the
      // veto — the floor does not turn into an over-broad module ban; the carve-out survives
      // where it is sound.
      expect(permissionGrantsPrivilege('tools.keyValue.access', result)).toBe(false);
      expect(permissionGrantsPrivilege('iam.role.get', result)).toBe(false);
    },
  );

  it('falls back to the DEFAULT deny-list — never an empty list — when the key is absent (null)', async () => {
    const toolsConfig: IToolsKeyValueConfig = {
      getKeyValue: jest.fn().mockResolvedValue(null),
      setKeyValue: jest.fn(),
    };

    const result = await resolveImpersonationPrivilegeDenylist(toolsConfig, logger);

    expect(result).toBe(DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST);
    expect(result.length).toBeGreaterThan(0);
  });

  it('falls back to the DEFAULT deny-list when the configured value is malformed (not an array of strings)', async () => {
    const toolsConfig: IToolsKeyValueConfig = {
      getKeyValue: jest.fn().mockResolvedValue('not-an-array'),
      setKeyValue: jest.fn(),
    };

    const result = await resolveImpersonationPrivilegeDenylist(toolsConfig, logger);

    expect(result).toBe(DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST);
  });

  it('falls back to the DEFAULT deny-list when the configured array contains a non-string entry', async () => {
    const toolsConfig: IToolsKeyValueConfig = {
      getKeyValue: jest.fn().mockResolvedValue(['iam.role.create', 42]),
      setKeyValue: jest.fn(),
    };

    const result = await resolveImpersonationPrivilegeDenylist(toolsConfig, logger);

    expect(result).toBe(DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST);
  });

  it('falls back to the DEFAULT deny-list when getKeyValue itself throws (unreadable)', async () => {
    const toolsConfig: IToolsKeyValueConfig = {
      getKeyValue: jest.fn().mockRejectedValue(new Error('DB unreachable — simulated failure')),
      setKeyValue: jest.fn(),
    };

    const result = await resolveImpersonationPrivilegeDenylist(toolsConfig, logger);

    expect(result).toBe(DEFAULT_IMPERSONATION_PRIVILEGE_DENYLIST);
  });
});
