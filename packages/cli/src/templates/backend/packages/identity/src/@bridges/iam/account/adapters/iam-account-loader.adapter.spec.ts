import { IamAccountTypeEnum } from '@api/graphql.js';
import {
  IamFindAccountService,
  IamGetAccountsService,
  IamUpdateAccountByIdService,
} from '@app/iam/account/index.js';
import { IamGetRolesService } from '@app/iam/role/index.js';
import { IamGetTenantsService } from '@app/iam/tenant/index.js';
import type { Mock } from 'vitest';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import { ACCOUNT_CACHE_INVALIDATOR } from '@aurora/modules/authentication/domain/ports/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import { IamAccountLoaderAdapter } from './iam-account-loader.adapter.js';

// ─── Fixtures ────────────────────────────────────────────────────────────────

const ACCOUNT_ID = 'acc-0000-0000-0000-000000000001';

const ROLE_ID_A = 'role-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const ROLE_ID_B = 'role-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

const TENANT_ROOT_ID = 'tenant-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
const TENANT_CHILD_ID = 'tenant-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
const TENANT_NEW_PARENT_ID = 'tenant-cccc-cccc-cccc-cccccccccccc';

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
  dAncestorTenants: [],
  hasAddChildTenants: false,
  meta: null,
  // Shallow roles (no permissions) — as the main query now returns them.
  roles: [
    {
      id: ROLE_ID_A,
      name: 'viewer',
      defaultRedirection: null,
      hasHiddenVerticalNavigation: false,
      isMaster: false,
    },
  ],
  tenants: [],
  user: null,
  createdAt: null,
  updatedAt: null,
  deletedAt: null,
  ...overrides,
});

/** Roles WITH permissions — returned by the separate IamGetRolesService query. */
const buildRolesWithPermissions = (roleIds: string[] = [ROLE_ID_A]) =>
  roleIds.map((roleId) => ({
    id: roleId,
    name: 'viewer',
    defaultRedirection: null,
    hasHiddenVerticalNavigation: false,
    isMaster: false,
    permissions: [
      { id: 'perm-1111', name: 'iam.account.get' },
      { id: 'perm-2222', name: 'iam.role.get' },
    ],
  }));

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
  let findAccount: { main: Mock };
  let getAccounts: { main: Mock };
  let updateAccountById: { main: Mock };
  let getRoles: { main: Mock };
  let getTenants: { main: Mock };
  let accountCacheInvalidator: { invalidate: Mock };

  beforeEach(async () => {
    findAccount = { main: vi.fn() };
    getAccounts = { main: vi.fn().mockResolvedValue([]) };
    updateAccountById = { main: vi.fn().mockResolvedValue(undefined) };
    getRoles = { main: vi.fn().mockResolvedValue([]) };
    getTenants = { main: vi.fn().mockResolvedValue([]) };
    accountCacheInvalidator = { invalidate: vi.fn().mockResolvedValue(undefined) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        IamAccountLoaderAdapter,
        { provide: IamFindAccountService, useValue: findAccount },
        { provide: IamGetAccountsService, useValue: getAccounts },
        { provide: IamUpdateAccountByIdService, useValue: updateAccountById },
        { provide: IamGetRolesService, useValue: getRoles },
        { provide: IamGetTenantsService, useValue: getTenants },
        { provide: ACCOUNT_CACHE_INVALIDATOR, useValue: accountCacheInvalidator },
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

  // ─── (d) No refresh flag — shallow include, IamGetRolesService NOT called ─

  describe("refreshPermissions absent / false (today's baseline behavior)", () => {
    it('calls findAccount.main via the Aurora Query DSL — relations block, no nested permissions relation', async () => {
      findAccount.main.mockResolvedValue(buildFakeAccount());

      await adapter.loadById(ACCOUNT_ID);

      const callArg = findAccount.main.mock.calls[0][0];
      // DSL shape: no Sequelize `include` key at all.
      expect(callArg).not.toHaveProperty('include');
      expect(callArg.relations).toEqual({ user: true, roles: true, tenants: true });
      expect(getRoles.main).not.toHaveBeenCalled();
      expect(updateAccountById.main).not.toHaveBeenCalled();
    });

    it('does not call IamGetRolesService or updateAccountById when refreshPermissions is false', async () => {
      findAccount.main.mockResolvedValue(buildFakeAccount());

      await adapter.loadById(ACCOUNT_ID, { refreshPermissions: false });

      expect(getRoles.main).not.toHaveBeenCalled();
      expect(updateAccountById.main).not.toHaveBeenCalled();
    });
  });

  // ─── (a) refreshPermissions: true — main query is SHALLOW, IamGetRolesService called ───

  describe('refreshPermissions: true — main query shape (decoupled query)', () => {
    it('calls findAccount via the DSL (shallow relations) and IamGetRolesService via where.id.in + relations.permissions', async () => {
      const account = buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_STALE });
      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockResolvedValue(buildRolesWithPermissions());

      await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      // Main query: DSL shape, no nested permissions relation on roles.
      const findCallArg = findAccount.main.mock.calls[0][0];
      expect(findCallArg).not.toHaveProperty('include');
      expect(findCallArg.relations).toEqual({ user: true, roles: true, tenants: true });

      // Decoupled query: IamGetRolesService called with the shallow role ids + permissions relation.
      const [rolesQueryStatement] = getRoles.main.mock.calls[0];
      expect(rolesQueryStatement).not.toHaveProperty('include');
      expect(rolesQueryStatement).toEqual({
        where: { id: { in: [ROLE_ID_A] } },
        relations: { permissions: true },
      });
    });
  });

  // ─── (b) refreshPermissions: true + roles CHANGED → persists once ─────────

  describe('refreshPermissions: true — roles changed (stale snapshot)', () => {
    it('recomputes via iamCreatePermissionsFromRoles and persists the new snapshot exactly once', async () => {
      const account = buildFakeAccount({
        // stored dPermissions is STALE — iam.role.get is missing
        dPermissions: STORED_D_PERMISSIONS_STALE,
      });
      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockResolvedValue(buildRolesWithPermissions());

      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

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

      // This write bypasses IamUpdateAccountByIdHandler (no @EmitEvent fires), so the
      // authentication cache must be evicted directly here — otherwise an already-cached
      // session for this account would keep serving the stale permissions for up to the TTL.
      expect(accountCacheInvalidator.invalidate).toHaveBeenCalledTimes(1);
      expect(accountCacheInvalidator.invalidate).toHaveBeenCalledWith(ACCOUNT_ID);
    });
  });

  // ─── (b2) refreshPermissions: true + persisted write + cache invalidation fails (fail-soft) ──

  describe('refreshPermissions: true — cache invalidation fails after a persisted write', () => {
    it('returns the freshened account without rethrowing when accountCacheInvalidator.invalidate rejects', async () => {
      const account = buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_STALE });
      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockResolvedValue(buildRolesWithPermissions());
      accountCacheInvalidator.invalidate.mockRejectedValue(new Error('cache down'));

      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      // The eviction was attempted (and failed) — pins that this test actually exercises the
      // invalidation call, not just the pre-existing fail-soft return around the persist itself.
      expect(accountCacheInvalidator.invalidate).toHaveBeenCalledWith(ACCOUNT_ID);

      // Token issuance must not fail because the (best-effort) cache eviction failed.
      expect(result).not.toBeNull();
      expect(result!.dPermissions.all).toEqual(
        expect.arrayContaining(['iam.account.get', 'iam.role.get']),
      );
    });
  });

  // ─── (c) refreshPermissions: true + snapshot UP-TO-DATE → NO write ────────

  describe('refreshPermissions: true — snapshot already up-to-date (write-only-if-changed, D2)', () => {
    it('does NOT call updateAccountById when the recomputed snapshot matches the stored one', async () => {
      const account = buildFakeAccount({
        // stored dPermissions already matches what iamCreatePermissionsFromRoles would produce
        dPermissions: STORED_D_PERMISSIONS_MATCH,
      });
      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockResolvedValue(buildRolesWithPermissions());

      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      // No write — snapshot is already correct
      expect(updateAccountById.main).not.toHaveBeenCalled();
      expect(result).not.toBeNull();
      // No persistence write means no drift was corrected — nothing to invalidate.
      expect(accountCacheInvalidator.invalidate).not.toHaveBeenCalled();
    });
  });

  describe('refreshPermissions: true — the snapshot is deterministic (same set, any order)', () => {
    const reversedRoles = () => [
      {
        ...buildRolesWithPermissions()[0],
        permissions: [
          { id: 'perm-2222', name: 'iam.role.get' },
          { id: 'perm-1111', name: 'iam.account.get' },
        ],
      },
    ];

    it('does NOT write when the roles return the same permissions in another order', async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_MATCH }),
      );
      getRoles.main.mockResolvedValue(reversedRoles());

      await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      expect(updateAccountById.main).not.toHaveBeenCalled();
      expect(accountCacheInvalidator.invalidate).not.toHaveBeenCalled();
    });

    it('persists a sorted snapshot when one permission is added', async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_MATCH }),
      );
      getRoles.main.mockResolvedValue([
        {
          ...buildRolesWithPermissions()[0],
          permissions: [
            { id: 'perm-3333', name: 'iam.tag.get' },
            { id: 'perm-2222', name: 'iam.role.get' },
            { id: 'perm-1111', name: 'iam.account.get' },
          ],
        },
      ]);

      await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      const sorted = ['iam.account.get', 'iam.role.get', 'iam.tag.get'];
      expect(updateAccountById.main).toHaveBeenCalledTimes(1);
      expect(updateAccountById.main).toHaveBeenCalledWith(
        { id: ACCOUNT_ID, dPermissions: { all: sorted, [ROLE_ID_A]: sorted } },
        undefined,
        undefined,
      );
    });

    it('persists a sorted snapshot when one permission is removed', async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_MATCH }),
      );
      getRoles.main.mockResolvedValue([
        {
          ...buildRolesWithPermissions()[0],
          permissions: [{ id: 'perm-2222', name: 'iam.role.get' }],
        },
      ]);

      await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      expect(updateAccountById.main).toHaveBeenCalledWith(
        { id: ACCOUNT_ID, dPermissions: { all: ['iam.role.get'], [ROLE_ID_A]: ['iam.role.get'] } },
        undefined,
        undefined,
      );
    });
  });

  // ─── (d2) refreshPermissions: true + 0 roles → IamGetRolesService NOT called

  describe('refreshPermissions: true — account with 0 roles', () => {
    it('does NOT call IamGetRolesService when account has no roles (avoids WHERE id IN ())', async () => {
      const account = buildFakeAccount({
        roles: [],
        dPermissions: { all: ['orphan.perm'], [ROLE_ID_A]: ['orphan.perm'] } as Record<
          string,
          string[]
        >,
      });
      findAccount.main.mockResolvedValue(account);

      await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      // Must NOT call getRoles with an empty IN clause
      expect(getRoles.main).not.toHaveBeenCalled();

      // Recompute from [] → empty dPermissions → must write (orphan.perm was removed)
      expect(updateAccountById.main).toHaveBeenCalledTimes(1);
    });
  });

  // ─── (e2) refreshPermissions: true — getRoles throws → fail-soft (D3) ─────

  describe('refreshPermissions: true — fail-soft on roles query error (D3)', () => {
    it('returns the account with the STORED snapshot when IamGetRolesService throws, without rethrowing', async () => {
      const account = buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_STALE });
      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockRejectedValue(new Error('Roles DB error — simulated failure'));

      // Must NOT throw
      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      // Returns the account (not null, not an error)
      expect(result).not.toBeNull();
      // Carries the STORED (stale) snapshot because the roles query failed
      expect(result!.dPermissions.all).toEqual(STORED_D_PERMISSIONS_STALE.all);
      // iam.role.get is absent (stale value)
      expect(result!.dPermissions.all).not.toContain('iam.role.get');
    });
  });

  // ─── (f) refreshPermissions: 'strict' — fail CLOSED (F3 fix) ──────────────
  //
  // The default `refreshPermissions: true` stays fail-soft (D3, unchanged — the token-issuance
  // grants' documented rationale). `'strict'` is a NEW opt-in value for callers whose caller-side
  // logic (e.g. the impersonation V1 veto) depends on the refresh having actually happened: it
  // must NOT silently serve a stale snapshot on failure, so the adapter rethrows instead of
  // falling through.

  describe("refreshPermissions: 'strict' — rethrows on getRoles failure instead of falling back", () => {
    it('rejects with the original error and does NOT return the stale snapshot', async () => {
      const account = buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_STALE });
      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockRejectedValue(new Error('Roles DB error — simulated failure'));

      await expect(adapter.loadById(ACCOUNT_ID, { refreshPermissions: 'strict' })).rejects.toThrow(
        'Roles DB error — simulated failure',
      );

      // Never persisted anything either — the failure happened before any write decision.
      expect(updateAccountById.main).not.toHaveBeenCalled();
    });
  });

  describe("refreshPermissions: 'strict' — rethrows on updateAccountById failure instead of falling back", () => {
    it('rejects with the original error even though a write was attempted', async () => {
      const account = buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_STALE });
      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockResolvedValue(buildRolesWithPermissions());
      updateAccountById.main.mockRejectedValue(new Error('DB write error — simulated failure'));

      await expect(adapter.loadById(ACCOUNT_ID, { refreshPermissions: 'strict' })).rejects.toThrow(
        'DB write error — simulated failure',
      );
    });
  });

  describe("refreshPermissions: 'strict' — happy path is unaffected", () => {
    it('returns the freshened snapshot exactly like refreshPermissions: true when nothing fails', async () => {
      const account = buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_STALE });
      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockResolvedValue(buildRolesWithPermissions());

      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: 'strict' });

      expect(updateAccountById.main).toHaveBeenCalledTimes(1);
      expect(result).not.toBeNull();
      expect(result!.dPermissions.all).toEqual(
        expect.arrayContaining(['iam.account.get', 'iam.role.get']),
      );
    });
  });

  describe("refreshPermissions: true (boolean) stays fail-soft even after adding 'strict' (regression guard)", () => {
    it('does NOT reject when getRoles throws and refreshPermissions is the boolean true, not the string strict', async () => {
      const account = buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_STALE });
      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockRejectedValue(new Error('Roles DB error — simulated failure'));

      await expect(
        adapter.loadById(ACCOUNT_ID, { refreshPermissions: true }),
      ).resolves.not.toBeNull();
    });
  });

  // ─── (e3) refreshPermissions: true — updateAccountById throws → fail-soft ──

  describe('refreshPermissions: true — fail-soft on updateAccountById error (D3)', () => {
    it('returns the STORED snapshot without rethrowing when updateAccountById throws after a diff is detected', async () => {
      // Stored snapshot is STALE so a diff fires and updateAccountById is called.
      const account = buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_STALE });
      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockResolvedValue(buildRolesWithPermissions());
      updateAccountById.main.mockRejectedValue(new Error('DB write error — simulated failure'));

      // Must NOT throw
      const result = await adapter.loadById(ACCOUNT_ID, { refreshPermissions: true });

      // updateAccountById was called (diff was detected)
      expect(updateAccountById.main).toHaveBeenCalledTimes(1);

      // Returns the account (not null, not an error)
      expect(result).not.toBeNull();
      // Carries the STORED (stale) snapshot because the write failed
      expect(result!.dPermissions.all).toEqual(STORED_D_PERMISSIONS_STALE.all);
      expect(result!.dPermissions.all).not.toContain('iam.role.get');
    });
  });

  // ─── Mapping sanity ───────────────────────────────────────────────────────

  describe('return value mapping', () => {
    it('maps IamAccount fields to AuthenticatedAccount shape correctly', async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({ dPermissions: STORED_D_PERMISSIONS_MATCH }),
      );

      const result = await adapter.loadById(ACCOUNT_ID);

      expect(result).toMatchObject({
        id: ACCOUNT_ID,
        username: 'testuser',
        isActive: true,
        dPermissions: { all: expect.any(Array) },
      });
    });

    // The create/update account handlers gate widening `hasAddChildTenants` on ANOTHER account
    // by reading it off the caller's principal — if this mapping is dropped, every non-SUDO
    // caller silently fails that guard because the field is always undefined.
    it('carries hasAddChildTenants onto the mapped principal', async () => {
      findAccount.main.mockResolvedValue(buildFakeAccount({ hasAddChildTenants: true }));

      const result = await adapter.loadById(ACCOUNT_ID);

      expect(result!.hasAddChildTenants).toBe(true);
    });

    // The profile dialog is filled from `iamMeAccount`, which serves this principal: `mobile`
    // must travel with it. The photo must NOT (it would sit in the per-account cache).
    it('carries user.mobile onto the mapped principal and never the avatar', async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({
          user: {
            id: 'user-1',
            name: 'Ada',
            surname: 'Lovelace',
            langId: 'lang-1',
            mobile: '+34600111222',
            avatar: 'data:image/png;base64,AAAA',
            meta: null,
          },
        }),
      );

      const result = await adapter.loadById(ACCOUNT_ID);

      expect(result!.user).toMatchObject({ id: 'user-1', mobile: '+34600111222' });
      expect(result!.user).not.toHaveProperty('avatar');
    });

    it('maps user.mobile to null when the user has none', async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({
          user: { id: 'user-1', name: 'Ada', surname: null, langId: null, meta: null },
        }),
      );

      const result = await adapter.loadById(ACCOUNT_ID);

      expect(result!.user!.mobile).toBeNull();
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
        // Shallow roles: only id/name, no permissions (main query)
        roles: [
          {
            id: ROLE_ID_A,
            name: 'viewer',
            defaultRedirection: null,
            hasHiddenVerticalNavigation: false,
            isMaster: false,
          },
        ],
      });
      findAccount.main.mockResolvedValue(account);
      // Decoupled query returns role with only p1
      getRoles.main.mockResolvedValue([
        {
          id: ROLE_ID_A,
          name: 'viewer',
          defaultRedirection: null,
          hasHiddenVerticalNavigation: false,
          isMaster: false,
          permissions: [{ id: 'perm-1111', name: 'p1' }],
        },
      ]);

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
      const storedWithOrphanRole: Record<string, string[]> = {
        all: ['iam.account.get', 'iam.role.get'],
        [ROLE_ID_A]: ['iam.account.get', 'iam.role.get'],
        [ROLE_ID_B]: ['iam.account.get'], // orphan — ROLE_ID_B was detached
      };
      const account = buildFakeAccount({
        dPermissions: storedWithOrphanRole,
        // Live shallow roles: only ROLE_ID_A — ROLE_ID_B has been removed
        roles: [
          {
            id: ROLE_ID_A,
            name: 'viewer',
            defaultRedirection: null,
            hasHiddenVerticalNavigation: false,
            isMaster: false,
          },
        ],
      });
      findAccount.main.mockResolvedValue(account);
      // Decoupled query returns only ROLE_ID_A with permissions
      getRoles.main.mockResolvedValue(buildRolesWithPermissions([ROLE_ID_A]));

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
      // loses the getter-backed id.
      expect(({ ...account } as Record<string, unknown>).id).toBeUndefined();

      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockResolvedValue(buildRolesWithPermissions());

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

  // ─── refreshTenants (a) — option absent: no tenant query, stored snapshot returned ──

  describe('refreshTenants absent — no extra query, stored dTenants snapshot returned', () => {
    it('does not call IamGetTenantsService and returns the stored snapshot', async () => {
      const account = buildFakeAccount({ dTenants: [TENANT_ROOT_ID] });
      findAccount.main.mockResolvedValue(account);

      const result = await adapter.loadById(ACCOUNT_ID);

      expect(getTenants.main).not.toHaveBeenCalled();
      expect(updateAccountById.main).not.toHaveBeenCalled();
      expect(result!.dTenants).toEqual([TENANT_ROOT_ID]);
    });
  });

  // ─── refreshTenants (b) — a child created after the last save is discovered ─────────

  describe('refreshTenants: true — hasAddChildTenants account, a child tenant was created since', () => {
    it('returns dTenants containing the newly discovered descendant', async () => {
      const account = buildFakeAccount({
        hasAddChildTenants: true,
        tenants: [{ id: TENANT_ROOT_ID, name: 'Root' }],
        dTenants: [TENANT_ROOT_ID],
      });
      findAccount.main.mockResolvedValue(account);
      getTenants.main.mockResolvedValue([
        { id: TENANT_ROOT_ID, parentId: null },
        { id: TENANT_CHILD_ID, parentId: TENANT_ROOT_ID },
      ]);

      const result = await adapter.loadById(ACCOUNT_ID, { refreshTenants: true });

      expect(result).not.toBeNull();
      expect(result!.dTenants).toEqual(expect.arrayContaining([TENANT_ROOT_ID, TENANT_CHILD_ID]));
    });
  });

  // ─── refreshTenants (c) — same fixture, WITHOUT the flag: child absent ──────────────

  describe('refreshTenants: true — same fixture but the account cannot widen its scope', () => {
    it('does not include the descendant when hasAddChildTenants is false', async () => {
      const account = buildFakeAccount({
        hasAddChildTenants: false,
        tenants: [{ id: TENANT_ROOT_ID, name: 'Root' }],
        dTenants: [TENANT_ROOT_ID],
      });
      findAccount.main.mockResolvedValue(account);
      getTenants.main.mockResolvedValue([
        { id: TENANT_ROOT_ID, parentId: null },
        { id: TENANT_CHILD_ID, parentId: TENANT_ROOT_ID },
      ]);

      const result = await adapter.loadById(ACCOUNT_ID, { refreshTenants: true });

      expect(result).not.toBeNull();
      expect(result!.dTenants).toEqual([TENANT_ROOT_ID]);
      expect(result!.dTenants).not.toContain(TENANT_CHILD_ID);
    });
  });

  // ─── refreshTenants (d) — recompute equal to stored: NO write ───────────────────────

  describe('refreshTenants: true — recompute matches the stored snapshot (write-only-if-changed)', () => {
    it('does not call updateAccountById when nothing changed', async () => {
      const account = buildFakeAccount({
        hasAddChildTenants: false,
        tenants: [{ id: TENANT_ROOT_ID, name: 'Root' }],
        dTenants: [TENANT_ROOT_ID],
      });
      findAccount.main.mockResolvedValue(account);

      await adapter.loadById(ACCOUNT_ID, { refreshTenants: true });

      expect(updateAccountById.main).not.toHaveBeenCalled();
      expect(accountCacheInvalidator.invalidate).not.toHaveBeenCalled();
    });

    it('does not call updateAccountById when the SAME set comes back in a DIFFERENT order — neither side has a stable order', async () => {
      // The pivot read (`account.tenants`) and the stored `dTenants` snapshot are each produced
      // by an independent, unordered path (a relation load vs. whatever order a previous save
      // persisted) — an index-by-index array comparison would see this as a change and write on
      // every token issuance even though the SET is identical.
      const account = buildFakeAccount({
        hasAddChildTenants: false,
        tenants: [
          { id: TENANT_CHILD_ID, name: 'Child' },
          { id: TENANT_ROOT_ID, name: 'Root' },
        ],
        dTenants: [TENANT_ROOT_ID, TENANT_CHILD_ID],
      });
      findAccount.main.mockResolvedValue(account);

      await adapter.loadById(ACCOUNT_ID, { refreshTenants: true });

      expect(updateAccountById.main).not.toHaveBeenCalled();
    });
  });

  // ─── refreshTenants (e) — recompute differs: updated exactly once ───────────────────

  describe('refreshTenants: true — recompute differs from the stored snapshot', () => {
    it('updates the account row exactly once and the returned account carries the new value', async () => {
      const account = buildFakeAccount({
        hasAddChildTenants: true,
        tenants: [{ id: TENANT_ROOT_ID, name: 'Root' }],
        dTenants: [TENANT_ROOT_ID],
      });
      findAccount.main.mockResolvedValue(account);
      getTenants.main.mockResolvedValue([
        { id: TENANT_ROOT_ID, parentId: null },
        { id: TENANT_CHILD_ID, parentId: TENANT_ROOT_ID },
      ]);

      const result = await adapter.loadById(ACCOUNT_ID, { refreshTenants: true });

      expect(updateAccountById.main).toHaveBeenCalledTimes(1);
      expect(updateAccountById.main).toHaveBeenCalledWith(
        expect.objectContaining({
          id: ACCOUNT_ID,
          dTenants: expect.arrayContaining([TENANT_ROOT_ID, TENANT_CHILD_ID]),
        }),
        undefined,
        undefined,
      );
      expect(result).not.toBeNull();
      expect(result!.dTenants).toEqual(expect.arrayContaining([TENANT_ROOT_ID, TENANT_CHILD_ID]));

      // Same reasoning as the dPermissions branch: this write never emits
      // `iam.account.updated`, so the authentication cache must be evicted here directly.
      expect(accountCacheInvalidator.invalidate).toHaveBeenCalledTimes(1);
      expect(accountCacheInvalidator.invalidate).toHaveBeenCalledWith(ACCOUNT_ID);
    });
  });

  // ─── refreshTenants (e2) — same-size membership swap: length alone cannot detect this ──

  describe('refreshTenants: true — recomputed set has the SAME length as stored but DIFFERENT content', () => {
    it('updates the account row and the returned account carries the new membership, not the stale one', async () => {
      // Direct membership moved from TENANT_ROOT_ID to TENANT_CHILD_ID (revoked one, granted the
      // other) — the stored snapshot still says TENANT_ROOT_ID. Both sets have length 1, so a
      // length-only comparison would see "no change" and keep serving the revoked tenant.
      const account = buildFakeAccount({
        hasAddChildTenants: false,
        tenants: [{ id: TENANT_CHILD_ID, name: 'Child' }],
        dTenants: [TENANT_ROOT_ID],
      });
      findAccount.main.mockResolvedValue(account);

      const result = await adapter.loadById(ACCOUNT_ID, { refreshTenants: true });

      expect(updateAccountById.main).toHaveBeenCalledTimes(1);
      expect(updateAccountById.main).toHaveBeenCalledWith(
        { id: ACCOUNT_ID, dTenants: [TENANT_CHILD_ID] },
        undefined,
        undefined,
      );
      expect(result).not.toBeNull();
      expect(result!.dTenants).toEqual([TENANT_CHILD_ID]);
      expect(result!.dTenants).not.toContain(TENANT_ROOT_ID);
    });
  });

  // ─── refreshTenants (f) — throws with `true`: fail-soft ─────────────────────────────

  describe('refreshTenants: true — fail-soft on tenant query error', () => {
    it('returns the stored snapshot without rethrowing when IamGetTenantsService throws', async () => {
      const account = buildFakeAccount({
        hasAddChildTenants: true,
        tenants: [{ id: TENANT_ROOT_ID, name: 'Root' }],
        dTenants: [TENANT_ROOT_ID],
      });
      findAccount.main.mockResolvedValue(account);
      getTenants.main.mockRejectedValue(new Error('Tenants DB error — simulated failure'));

      const result = await adapter.loadById(ACCOUNT_ID, { refreshTenants: true });

      expect(result).not.toBeNull();
      expect(result!.dTenants).toEqual([TENANT_ROOT_ID]);
      expect(updateAccountById.main).not.toHaveBeenCalled();
    });
  });

  // ─── refreshTenants (g) — throws with 'strict': rethrown ────────────────────────────

  describe("refreshTenants: 'strict' — rethrows on tenant query error instead of falling back", () => {
    it('rejects with the original error', async () => {
      const account = buildFakeAccount({
        hasAddChildTenants: true,
        tenants: [{ id: TENANT_ROOT_ID, name: 'Root' }],
        dTenants: [TENANT_ROOT_ID],
      });
      findAccount.main.mockResolvedValue(account);
      getTenants.main.mockRejectedValue(new Error('Tenants DB error — simulated failure'));

      await expect(adapter.loadById(ACCOUNT_ID, { refreshTenants: 'strict' })).rejects.toThrow(
        'Tenants DB error — simulated failure',
      );
      expect(updateAccountById.main).not.toHaveBeenCalled();
    });
  });

  // ─── dAncestorTenants — refreshed with dTenants through the same door ───────────────

  describe('refreshTenants: true — dAncestorTenants', () => {
    const rowsWithNewParent = [
      { id: TENANT_NEW_PARENT_ID, parentId: null },
      { id: TENANT_ROOT_ID, parentId: TENANT_NEW_PARENT_ID },
      { id: TENANT_CHILD_ID, parentId: TENANT_ROOT_ID },
    ];

    it('returns the current ancestors even when hasAddChildTenants is false', async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({
          hasAddChildTenants: false,
          tenants: [{ id: TENANT_CHILD_ID, name: 'Child' }],
          dTenants: [TENANT_CHILD_ID],
          dAncestorTenants: [TENANT_ROOT_ID],
        }),
      );
      getTenants.main.mockResolvedValue(rowsWithNewParent);

      const result = await adapter.loadById(ACCOUNT_ID, { refreshTenants: true });

      expect(getTenants.main).toHaveBeenCalledTimes(1);
      expect(new Set(result!.dAncestorTenants)).toEqual(
        new Set([TENANT_ROOT_ID, TENANT_NEW_PARENT_ID]),
      );
    });

    it('does not write when the same ancestors come back in a different order', async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({
          tenants: [{ id: TENANT_CHILD_ID, name: 'Child' }],
          dTenants: [TENANT_CHILD_ID],
          dAncestorTenants: [TENANT_ROOT_ID, TENANT_NEW_PARENT_ID],
        }),
      );
      getTenants.main.mockResolvedValue(rowsWithNewParent);

      await adapter.loadById(ACCOUNT_ID, { refreshTenants: true });

      expect(updateAccountById.main).not.toHaveBeenCalled();
      expect(accountCacheInvalidator.invalidate).not.toHaveBeenCalled();
    });

    it('writes once, with only the ancestors, when only they changed', async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({
          tenants: [{ id: TENANT_CHILD_ID, name: 'Child' }],
          dTenants: [TENANT_CHILD_ID],
          dAncestorTenants: [TENANT_ROOT_ID],
        }),
      );
      getTenants.main.mockResolvedValue(rowsWithNewParent);

      const result = await adapter.loadById(ACCOUNT_ID, { refreshTenants: true });

      expect(updateAccountById.main).toHaveBeenCalledTimes(1);
      const written = updateAccountById.main.mock.calls[0][0];
      expect(Object.keys(written).sort()).toEqual(['dAncestorTenants', 'id']);
      expect(new Set(written.dAncestorTenants)).toEqual(
        new Set([TENANT_ROOT_ID, TENANT_NEW_PARENT_ID]),
      );
      expect(accountCacheInvalidator.invalidate).toHaveBeenCalledTimes(1);
      expect(new Set(result!.dAncestorTenants)).toEqual(
        new Set([TENANT_ROOT_ID, TENANT_NEW_PARENT_ID]),
      );
    });

    it('writes dTenants and dAncestorTenants in ONE update when both changed', async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({
          hasAddChildTenants: false,
          tenants: [{ id: TENANT_CHILD_ID, name: 'Child' }],
          dTenants: [TENANT_ROOT_ID],
          dAncestorTenants: [],
        }),
      );
      getTenants.main.mockResolvedValue(rowsWithNewParent);

      await adapter.loadById(ACCOUNT_ID, { refreshTenants: true });

      expect(updateAccountById.main).toHaveBeenCalledTimes(1);
      const written = updateAccountById.main.mock.calls[0][0];
      expect(Object.keys(written).sort()).toEqual(['dAncestorTenants', 'dTenants', 'id']);
      expect(written.dTenants).toEqual([TENANT_CHILD_ID]);
      expect(accountCacheInvalidator.invalidate).toHaveBeenCalledTimes(1);
    });

    it('falls back to BOTH stored values when the tenant read throws (fail-soft)', async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({
          tenants: [{ id: TENANT_CHILD_ID, name: 'Child' }],
          dTenants: [TENANT_CHILD_ID],
          dAncestorTenants: [TENANT_ROOT_ID],
        }),
      );
      getTenants.main.mockRejectedValue(new Error('Tenants DB error — simulated failure'));

      const result = await adapter.loadById(ACCOUNT_ID, { refreshTenants: true });

      expect(result!.dTenants).toEqual([TENANT_CHILD_ID]);
      expect(result!.dAncestorTenants).toEqual([TENANT_ROOT_ID]);
      expect(updateAccountById.main).not.toHaveBeenCalled();
    });

    it("rethrows the tenant read failure under 'strict'", async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({ tenants: [{ id: TENANT_CHILD_ID, name: 'Child' }] }),
      );
      getTenants.main.mockRejectedValue(new Error('Tenants DB error — simulated failure'));

      await expect(adapter.loadById(ACCOUNT_ID, { refreshTenants: 'strict' })).rejects.toThrow(
        'Tenants DB error — simulated failure',
      );
    });

    it('returns the stored ancestors and issues no tenant query without refreshTenants', async () => {
      findAccount.main.mockResolvedValue(
        buildFakeAccount({
          tenants: [{ id: TENANT_CHILD_ID, name: 'Child' }],
          dAncestorTenants: [TENANT_ROOT_ID],
        }),
      );

      const result = await adapter.loadById(ACCOUNT_ID);

      expect(getTenants.main).not.toHaveBeenCalled();
      expect(updateAccountById.main).not.toHaveBeenCalled();
      expect(result!.dAncestorTenants).toEqual([TENANT_ROOT_ID]);
    });
  });

  // ─── refreshTenants (h) — the two refreshes are independent in failure ──────────────

  describe('refreshPermissions and refreshTenants are independent on failure', () => {
    it('a failing tenant refresh does not suppress a successful permission refresh', async () => {
      const account = buildFakeAccount({
        dPermissions: STORED_D_PERMISSIONS_STALE,
        hasAddChildTenants: true,
        tenants: [{ id: TENANT_ROOT_ID, name: 'Root' }],
        dTenants: [TENANT_ROOT_ID],
      });
      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockResolvedValue(buildRolesWithPermissions());
      getTenants.main.mockRejectedValue(new Error('Tenants DB error — simulated failure'));

      const result = await adapter.loadById(ACCOUNT_ID, {
        refreshPermissions: true,
        refreshTenants: true,
      });

      expect(result).not.toBeNull();
      // Permission refresh succeeded despite the tenant refresh failing.
      expect(result!.dPermissions.all).toEqual(
        expect.arrayContaining(['iam.account.get', 'iam.role.get']),
      );
      // Tenant refresh fell back to the stored snapshot.
      expect(result!.dTenants).toEqual([TENANT_ROOT_ID]);
    });

    it('a failing permission refresh does not suppress a successful tenant refresh', async () => {
      const account = buildFakeAccount({
        dPermissions: STORED_D_PERMISSIONS_STALE,
        hasAddChildTenants: true,
        tenants: [{ id: TENANT_ROOT_ID, name: 'Root' }],
        dTenants: [TENANT_ROOT_ID],
      });
      findAccount.main.mockResolvedValue(account);
      getRoles.main.mockRejectedValue(new Error('Roles DB error — simulated failure'));
      getTenants.main.mockResolvedValue([
        { id: TENANT_ROOT_ID, parentId: null },
        { id: TENANT_CHILD_ID, parentId: TENANT_ROOT_ID },
      ]);

      const result = await adapter.loadById(ACCOUNT_ID, {
        refreshPermissions: true,
        refreshTenants: true,
      });

      expect(result).not.toBeNull();
      // Permission refresh fell back to the stored (stale) snapshot.
      expect(result!.dPermissions.all).toEqual(STORED_D_PERMISSIONS_STALE.all);
      // Tenant refresh succeeded despite the permission refresh failing.
      expect(result!.dTenants).toEqual(expect.arrayContaining([TENANT_ROOT_ID, TENANT_CHILD_ID]));
    });
  });

  // ─── loadServiceAccountByClientId — SERVICE account of an OAuth client ─────────────────

  describe('loadServiceAccountByClientId', () => {
    const CLIENT_ID = 'client-0000-0000-0000-00000000cccc';
    const loadOptions = { refreshPermissions: true, refreshTenants: true } as const;

    it('queries active SERVICE accounts of the client with limit 2', async () => {
      await adapter.loadServiceAccountByClientId(CLIENT_ID, loadOptions);

      expect(getAccounts.main).toHaveBeenCalledWith({
        where: {
          type: { eq: IamAccountTypeEnum.SERVICE },
          clientId: { eq: CLIENT_ID },
          isActive: { eq: true },
        },
        limit: 2,
      });
    });

    it('answers none and runs no roles, tenants or account load when nothing matches', async () => {
      getAccounts.main.mockResolvedValue([]);

      const result = await adapter.loadServiceAccountByClientId(CLIENT_ID, loadOptions);

      expect(result).toEqual({ kind: 'none' });
      expect(findAccount.main).not.toHaveBeenCalled();
      expect(getRoles.main).not.toHaveBeenCalled();
      expect(getTenants.main).not.toHaveBeenCalled();
      expect(updateAccountById.main).not.toHaveBeenCalled();
    });

    it('answers ambiguous with the count and loads neither account when two match', async () => {
      getAccounts.main.mockResolvedValue([
        buildFakeAccount({ id: 'svc-1' }),
        buildFakeAccount({ id: 'svc-2' }),
      ]);
      const loadByIdSpy = vi.spyOn(adapter, 'loadById');

      const result = await adapter.loadServiceAccountByClientId(CLIENT_ID, loadOptions);

      expect(result).toEqual({ kind: 'ambiguous', count: 2 });
      expect(loadByIdSpy).not.toHaveBeenCalled();
      expect(findAccount.main).not.toHaveBeenCalled();
      expect(updateAccountById.main).not.toHaveBeenCalled();
    });

    it('delegates the single match to loadById with the same options', async () => {
      getAccounts.main.mockResolvedValue([buildFakeAccount({ id: 'svc-1' })]);
      const refreshed = { id: 'svc-1', username: 'refreshed' } as never;
      const loadByIdSpy = vi.spyOn(adapter, 'loadById').mockResolvedValue(refreshed);

      const result = await adapter.loadServiceAccountByClientId(CLIENT_ID, loadOptions);

      expect(loadByIdSpy).toHaveBeenCalledWith('svc-1', loadOptions);
      expect(result).toEqual({ kind: 'found', account: refreshed });
    });

    it('returns the account refreshed from its roles through the real loadById path', async () => {
      const stale = buildFakeAccount({
        id: 'svc-1',
        type: 'SERVICE',
        dPermissions: STORED_D_PERMISSIONS_STALE,
      });
      getAccounts.main.mockResolvedValue([stale]);
      findAccount.main.mockResolvedValue(stale);
      getRoles.main.mockResolvedValue(buildRolesWithPermissions());

      const result = await adapter.loadServiceAccountByClientId(CLIENT_ID, loadOptions);

      expect(result.kind).toBe('found');
      if (result.kind === 'found') {
        expect(result.account.dPermissions.all).toEqual(
          expect.arrayContaining(['iam.account.get', 'iam.role.get']),
        );
      }
    });

    it('answers none when the account vanishes between the lookup and the load', async () => {
      getAccounts.main.mockResolvedValue([buildFakeAccount({ id: 'svc-1' })]);
      vi.spyOn(adapter, 'loadById').mockResolvedValue(null);

      const result = await adapter.loadServiceAccountByClientId(CLIENT_ID, loadOptions);

      expect(result).toEqual({ kind: 'none' });
    });
  });
});
