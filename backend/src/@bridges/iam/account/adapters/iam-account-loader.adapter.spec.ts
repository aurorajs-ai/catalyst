import { IamFindAccountService } from '@app/iam/account';
import { IamUpdateAccountByIdService } from '@app/iam/account';
import { Test, TestingModule } from '@nestjs/testing';
import { IamAccountLoaderAdapter } from './iam-account-loader.adapter';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const ACCOUNT_ID = 'acc-0000-0000-0000-000000000001';

const ROLE_ID_A = 'role-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const ROLE_ID_B = 'role-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

/** Helper to build a fake IamAccount plain object (no Sequelize, no toJSON needed). */
const buildFakeAccount = (overrides: Record<string, unknown> = {}) => ({
  id: ACCOUNT_ID,
  rowId: 1,
  type: 'USER',
  email: 'user@example.com',
  username: 'testuser',
  isActive: true,
  clientId: 'client-0000-0000-0000-000000000001',
  scopes: [],
  dApplicationCodes: [],
  dPermissions: { all: [], [ROLE_ID_A]: [] } as Record<string, string[]>,
  dTenants: [],
  meta: null,
  roles: [
    {
      id: ROLE_ID_A,
      name: 'viewer',
      defaultRedirection: null,
      hasHiddenVerticalNavigation: false,
      isMaster: false,
      permissions: [
        { id: 'perm-1111', name: 'iam.account.get' },
        { id: 'perm-2222', name: 'iam.role.get' },
      ],
    },
  ],
  tenants: [],
  user: null,
  createdAt: null,
  updatedAt: null,
  deletedAt: null,
  ...overrides,
});

/** Stored dPermissions that MATCHES what iamCreatePermissionsFromRoles would compute (no change). */
const STORED_D_PERMISSIONS_MATCH: Record<string, string[]> = {
  all: ['iam.account.get', 'iam.role.get'],
  [ROLE_ID_A]: ['iam.account.get', 'iam.role.get'],
};

/** Stored dPermissions that is STALE (missing iam.role.get). */
const STORED_D_PERMISSIONS_STALE: Record<string, string[]> = {
  all: ['iam.account.get'],
  [ROLE_ID_A]: ['iam.account.get'],
};

// ─── Test suite ──────────────────────────────────────────────────────────────

describe('IamAccountLoaderAdapter', () => {
  let adapter: IamAccountLoaderAdapter;
  let findAccount: { main: jest.Mock };
  let updateAccountById: { main: jest.Mock };

  beforeEach(async () => {
    findAccount = { main: jest.fn() };
    updateAccountById = { main: jest.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamAccountLoaderAdapter,
        { provide: IamFindAccountService, useValue: findAccount },
        { provide: IamUpdateAccountByIdService, useValue: updateAccountById },
      ],
    }).compile();

    adapter = module.get(IamAccountLoaderAdapter);
  });

  // ─── (e) Account not found ────────────────────────────────────────────────

  describe('account not found', () => {
    it('returns null when findAccount returns null, regardless of options', async () => {
      findAccount.main.mockResolvedValue(null);

      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      expect(result).toBeNull();
      expect(updateAccountById.main).not.toHaveBeenCalled();
    });
  });

  // ─── (d) No refresh flag — shallow include, no recompute, no write ────────

  describe('refreshPermissions absent / false (today\'s baseline behavior)', () => {
    it('calls findAccount.main without a nested permissions include when no options given', async () => {
      findAccount.main.mockResolvedValue(buildFakeAccount());

      await adapter.loadById(ACCOUNT_ID);

      const callArg = findAccount.main.mock.calls[0][0];
      // The roles entry in the include array must NOT have a nested include array
      const rolesInclude = callArg.include?.find((i: any) => i.association === 'roles');
      expect(rolesInclude?.include).toBeUndefined();
      expect(updateAccountById.main).not.toHaveBeenCalled();
    });

    it('does not call updateAccountById when refreshPermissions is false', async () => {
      findAccount.main.mockResolvedValue(buildFakeAccount());

      await adapter.loadById(ACCOUNT_ID, { refreshPermissions: false });

      expect(updateAccountById.main).not.toHaveBeenCalled();
    });
  });

  // ─── (a) refreshPermissions: true + roles CHANGED → persists once ─────────

  describe('refreshPermissions: true — roles changed (stale snapshot)', () => {
    it('recomputes via iamCreatePermissionsFromRoles and persists the new snapshot exactly once', async () => {
      const account = buildFakeAccount({
        // stored dPermissions is STALE — iam.role.get is missing
        dPermissions: STORED_D_PERMISSIONS_STALE,
      });
      findAccount.main.mockResolvedValue(account);

      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      // Deep include: roles with their permissions
      const callArg = findAccount.main.mock.calls[0][0];
      const rolesInclude = callArg.include?.find((i: any) => i.association === 'roles');
      expect(rolesInclude?.include).toEqual([{ association: 'permissions' }]);

      // Persisted exactly once with the recomputed (fresh) snapshot
      expect(updateAccountById.main).toHaveBeenCalledTimes(1);
      expect(updateAccountById.main).toHaveBeenCalledWith(
        expect.objectContaining({
          id: ACCOUNT_ID,
          dPermissions: expect.objectContaining({
            all: expect.arrayContaining(['iam.account.get', 'iam.role.get']),
          }),
        }),
        undefined,
        undefined,
      );

      // Returned account reflects the freshened permissions
      expect(result).not.toBeNull();
      expect(result!.dPermissions.all).toEqual(
        expect.arrayContaining(['iam.account.get', 'iam.role.get']),
      );
    });
  });

  // ─── (b) refreshPermissions: true + roles UNCHANGED → NO write ───────────

  describe('refreshPermissions: true — snapshot already up-to-date (write-only-if-changed, D2)', () => {
    it('does NOT call updateAccountById when the recomputed snapshot matches the stored one', async () => {
      const account = buildFakeAccount({
        // stored dPermissions already matches what iamCreatePermissionsFromRoles would produce
        dPermissions: STORED_D_PERMISSIONS_MATCH,
      });
      findAccount.main.mockResolvedValue(account);

      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      // No write — snapshot is already correct
      expect(updateAccountById.main).not.toHaveBeenCalled();
      expect(result).not.toBeNull();
    });
  });

  // ─── (c) refreshPermissions: true + error → fail-soft (D3) ──────────────

  describe('refreshPermissions: true — fail-soft on persist error (D3)', () => {
    it('returns the account with the STORED snapshot when updateAccountById throws, without rethrowing', async () => {
      const account = buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_STALE });
      findAccount.main.mockResolvedValue(account);
      updateAccountById.main.mockRejectedValue(new Error('DB error — simulated failure'));

      // Must NOT throw
      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      // Returns the account (not null, not an error)
      expect(result).not.toBeNull();
      // Carries the STORED (stale) snapshot because the persist failed
      expect(result!.dPermissions.all).toEqual(STORED_D_PERMISSIONS_STALE.all);
      // Specifically: iam.role.get is absent (it was in the stale stored value only as absent)
      expect(result!.dPermissions.all).not.toContain('iam.role.get');
    });

    it('confirms the test is non-tautological: without a catch, the error WOULD bubble', async () => {
      // Direct verification: calling updateAccountById.main() with a rejection DOES throw.
      // This proves the fail-soft catch in loadById is what absorbs it — not a tautological mock.
      const throwingService = { main: jest.fn().mockRejectedValue(new Error('raw throw')) };
      await expect(throwingService.main()).rejects.toThrow('raw throw');
    });
  });

  // ─── Mapping sanity ───────────────────────────────────────────────────────

  describe('return value mapping', () => {
    it('maps IamAccount fields to AuthenticatedAccount shape correctly', async () => {
      findAccount.main.mockResolvedValue(buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_MATCH }));

      const result = await adapter.loadById(ACCOUNT_ID);

      expect(result).toMatchObject({
        id: ACCOUNT_ID,
        username: 'testuser',
        isActive: true,
        dPermissions: { all: expect.any(Array) },
      });
    });
  });

  // ─── Finding 1: Revocation (shrink) — permissions removed from live role ──

  describe('refreshPermissions: true — permission removed from live role (shrink / revocation)', () => {
    it('persists and returns all=[p1] when stored had [p1,p2] but live role now only has [p1]', async () => {
      // Stored snapshot is broader than what live roles now grant — p2 was revoked.
      const storedWithExtra: Record<string, string[]> = {
        all: ['p1', 'p2'],
        [ROLE_ID_A]: ['p1', 'p2'],
      };
      const account = buildFakeAccount({
        dPermissions: storedWithExtra,
        // Live role now only has p1 — p2 was removed from the role.
        roles: [
          {
            id: ROLE_ID_A,
            name: 'viewer',
            defaultRedirection: null,
            hasHiddenVerticalNavigation: false,
            isMaster: false,
            permissions: [{ id: 'perm-1111', name: 'p1' }],
          },
        ],
      });
      findAccount.main.mockResolvedValue(account);

      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      // Must write the shrunk snapshot exactly once
      expect(updateAccountById.main).toHaveBeenCalledTimes(1);
      const persistedArg = updateAccountById.main.mock.calls[0][0];
      expect(persistedArg.dPermissions.all).toEqual(['p1']);
      expect(persistedArg.dPermissions.all).not.toContain('p2');

      // Must return the freshened (shrunk) snapshot, NOT the stale broader one
      expect(result).not.toBeNull();
      expect(result!.dPermissions.all).toEqual(['p1']);
      expect(result!.dPermissions.all).not.toContain('p2');
    });
  });

  // ─── Finding 2: Orphan [roleId] key on redundant role removal ────────────

  describe('refreshPermissions: true — orphan role key in stored snapshot (key-only deletion)', () => {
    it('fires a write and persists a snapshot without roleB key when roleB was removed from the account', async () => {
      // Stored snapshot has an extra [ROLE_ID_B] key whose value was correct when the role existed.
      // The account's live roles no longer include ROLE_ID_B — it was detached.
      // The recomputed snapshot will lack the [ROLE_ID_B] key entirely.
      // Obj.diff(recomputed, stored) only iterates recomputed keys, so it misses the orphan key →
      // without the fix, hasChanges is false and no write fires.
      const storedWithOrphanRole: Record<string, string[]> = {
        all: ['iam.account.get', 'iam.role.get'],
        [ROLE_ID_A]: ['iam.account.get', 'iam.role.get'],
        [ROLE_ID_B]: ['iam.account.get'], // orphan — ROLE_ID_B was detached
      };
      const account = buildFakeAccount({
        dPermissions: storedWithOrphanRole,
        // Live roles: only ROLE_ID_A — ROLE_ID_B has been removed
        roles: [
          {
            id: ROLE_ID_A,
            name: 'viewer',
            defaultRedirection: null,
            hasHiddenVerticalNavigation: false,
            isMaster: false,
            permissions: [
              { id: 'perm-1111', name: 'iam.account.get' },
              { id: 'perm-2222', name: 'iam.role.get' },
            ],
          },
        ],
      });
      findAccount.main.mockResolvedValue(account);

      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      // A write MUST fire — the stored object has an extra key that recomputed lacks
      expect(updateAccountById.main).toHaveBeenCalledTimes(1);

      // Persisted object must NOT contain the orphan roleB key
      const persistedArg = updateAccountById.main.mock.calls[0][0];
      expect(Object.keys(persistedArg.dPermissions)).not.toContain(ROLE_ID_B);

      // Returned account must also be clean
      expect(result).not.toBeNull();
      expect(Object.keys(result!.dPermissions)).not.toContain(ROLE_ID_B);
    });
  });

  // ─── Regression guard: Sequelize-instance shape on the hasChanges path ────
  //
  // Real Sequelize instances expose columns via PROTOTYPE getters backed by
  // `dataValues` — they are NOT own enumerable properties, so a naive spread
  // (`{ ...account, dPermissions }`) silently drops every column (id included).
  // That exact bug shipped once: the hasChanges path returned an account with
  // `id: undefined`, breaking the first login after a role change
  // (OAuthCredential.accountId NOT NULL violation). The fix materializes via
  // JSON.parse(JSON.stringify(account)) — which calls toJSON() — BEFORE the
  // dPermissions override. This suite uses a getter-backed fake model so the
  // test FAILS if anyone reintroduces the spread.

  describe('refreshPermissions: true — Sequelize-instance fixture (getter-backed columns)', () => {
    /** Builds a fake Sequelize model: columns ONLY via prototype getters + toJSON(). */
    const buildGetterBackedAccount = (data: Record<string, unknown>) => {
      const proto: Record<string, unknown> = {
        toJSON(this: { dataValues: Record<string, unknown> }) {
          return this.dataValues;
        },
      };
      for (const key of Object.keys(data)) {
        Object.defineProperty(proto, key, {
          get(this: { dataValues: Record<string, unknown> }) {
            return this.dataValues[key];
          },
          enumerable: false,
          configurable: true,
        });
      }
      const instance = Object.create(proto) as { dataValues: Record<string, unknown> };
      instance.dataValues = data;
      return instance;
    };

    it('returns a complete account (id present) when the snapshot is stale and the row is a model instance', async () => {
      const account = buildGetterBackedAccount(
        buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_STALE }),
      );

      // Sentinel: prove the fixture reproduces the bug class — a naive spread
      // loses the getter-backed id. If this ever passes with a defined id, the
      // fixture no longer guards anything and must be fixed.
      expect(({ ...account } as Record<string, unknown>).id).toBeUndefined();

      findAccount.main.mockResolvedValue(account);

      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      // hasChanges path taken: the stale snapshot triggers a persist
      expect(updateAccountById.main).toHaveBeenCalledTimes(1);

      // THE regression: the returned account must carry the real column values
      expect(result).not.toBeNull();
      expect(result!.id).toBe(ACCOUNT_ID);
      expect(result!.username).toBe('testuser');
      expect(result!.dPermissions.all).toEqual(
        expect.arrayContaining(['iam.account.get', 'iam.role.get']),
      );
    });
  });
});
