import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports/index.js';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/ports/index.js';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import {
  ImpersonationChainError,
  ImpersonationPermissionRefreshFailedError,
  ImpersonationSelfError,
  ImpersonationTargetNoClientError,
  ImpersonationTargetNotFoundError,
  ImpersonationTargetPrivilegedError,
} from '../../domain/errors/index.js';
import { OAuthCreateImpersonateTokenHandler } from './o-auth-create-impersonate-token.handler.js';
import { OAuthCreateImpersonateTokenService } from './services/o-auth-create-impersonate-token.service.js';

const TARGET_ID = 'target-0000-0000-0000-000000000001';
const REQUESTER_ID = 'requester-000-0000-0000-00000000002';

const buildInput = (overrides: Record<string, unknown> = {}) => ({
  targetAccountId: TARGET_ID,
  requesterAccountId: REQUESTER_ID,
  requesterImpersonatedBy: null as string | null,
  requesterAudience: 'HUB' as string | null,
  ipAddress: '127.0.0.1' as string | null,
  userAgent: 'jest/test' as string | null,
  ...overrides,
});

const buildTargetAccount = (overrides: Record<string, unknown> = {}) => ({
  id: TARGET_ID,
  clientId: 'client-1',
  email: 'target@example.com',
  username: 'target',
  isActive: true,
  scopes: [],
  dApplicationCodes: [],
  dPermissions: { all: [] as string[] },
  dTenants: [],
  meta: null,
  roles: [],
  tenants: [],
  user: null,
  createdAt: null,
  updatedAt: null,
  deletedAt: null,
  impersonatedBy: null,
  ...overrides,
});

const buildResponse = () => ({
  accessToken: 'header.payload.signature',
  tokenType: 'Bearer' as const,
  expiresIn: 900,
});

describe('OAuthCreateImpersonateTokenHandler (composite)', () => {
  let handler: OAuthCreateImpersonateTokenHandler;
  let accountLoader: { loadById: Mock };
  let service: { main: Mock };
  let toolsConfig: { getKeyValue: Mock; setKeyValue: Mock };

  beforeEach(async () => {
    accountLoader = { loadById: vi.fn() };
    service = { main: vi.fn().mockResolvedValue(buildResponse()) };
    // Default: key absent → resolveImpersonationPrivilegeDenylist falls back to the hard-coded
    // default deny-list (verified by its own dedicated spec). Individual tests below override
    // this to prove the config-override and malformed-fallback behaviors at the handler level.
    toolsConfig = { getKeyValue: vi.fn().mockResolvedValue(null), setKeyValue: vi.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OAuthCreateImpersonateTokenHandler,
        { provide: ACCOUNT_LOADER, useValue: accountLoader },
        { provide: OAuthCreateImpersonateTokenService, useValue: service },
        { provide: TOOLS_KEY_VALUE_CONFIG, useValue: toolsConfig },
      ],
    }).compile();

    handler = module.get(OAuthCreateImpersonateTokenHandler);
  });

  // ─── V2 — impersonation chain ─────────────────────────────────────────────

  describe('V2 — requester is already impersonated', () => {
    it('throws ImpersonationChainError regardless of the target, without loading any account', async () => {
      await expect(
        handler.main(buildInput({ requesterImpersonatedBy: 'some-actor-id' })),
      ).rejects.toBeInstanceOf(ImpersonationChainError);

      expect(accountLoader.loadById).not.toHaveBeenCalled();
      expect(service.main).not.toHaveBeenCalled();
    });

    it('would NOT throw if V2 were deleted (non-tautology sentinel)', async () => {
      // Sanity: with requesterImpersonatedBy null, the SAME input shape does not hit V2.
      accountLoader.loadById.mockResolvedValue(buildTargetAccount());
      await expect(
        handler.main(buildInput({ requesterImpersonatedBy: null })),
      ).resolves.toBeDefined();
    });

    it('F4 — does NOT throw when requesterImpersonatedBy is undefined (defensive truthiness check, not strict !== null)', async () => {
      // A strategy adapter that forgets to normalize impersonatedBy (the exact bug found in
      // AuroraHubConsumerAdapter, F4) would surface `undefined` here. A strict `!== null` check
      // treats `undefined !== null` as true and refuses every request; the truthiness check
      // treats undefined the same as null — "no actor" — which is the correct semantics.
      accountLoader.loadById.mockResolvedValue(buildTargetAccount());
      await expect(
        handler.main(
          buildInput({ requesterImpersonatedBy: undefined as unknown as string | null }),
        ),
      ).resolves.toBeDefined();
    });
  });

  // ─── V3 — self-impersonation ──────────────────────────────────────────────

  describe('V3 — target is the requester', () => {
    it('throws ImpersonationSelfError without loading any account', async () => {
      await expect(
        handler.main(buildInput({ targetAccountId: REQUESTER_ID })),
      ).rejects.toBeInstanceOf(ImpersonationSelfError);

      expect(accountLoader.loadById).not.toHaveBeenCalled();
      expect(service.main).not.toHaveBeenCalled();
    });
  });

  // ─── Target existence / active / clientId ─────────────────────────────────

  describe('target missing, inactive, or with a null clientId', () => {
    it('throws ImpersonationTargetNotFoundError when the target does not exist', async () => {
      accountLoader.loadById.mockResolvedValue(null);

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationTargetNotFoundError,
      );
      expect(service.main).not.toHaveBeenCalled();
    });

    it('throws ImpersonationTargetNotFoundError when the target is inactive', async () => {
      accountLoader.loadById.mockResolvedValue(buildTargetAccount({ isActive: false }));

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationTargetNotFoundError,
      );
      expect(service.main).not.toHaveBeenCalled();
    });

    it('throws ImpersonationTargetNoClientError when the target has no clientId', async () => {
      accountLoader.loadById.mockResolvedValue(buildTargetAccount({ clientId: null }));

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationTargetNoClientError,
      );
      expect(service.main).not.toHaveBeenCalled();
    });
  });

  // ─── V1 — target holds a privilege-granting permission (F2: broadened to a deny-list) ─────

  describe('V1 — target holds oAuth.credential.impersonalize (the founding case)', () => {
    it('throws ImpersonationTargetPrivilegedError and never calls the service', async () => {
      accountLoader.loadById.mockResolvedValue(
        buildTargetAccount({ dPermissions: { all: ['oAuth.credential.impersonalize'] } }),
      );

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationTargetPrivilegedError,
      );
      expect(service.main).not.toHaveBeenCalled();
    });

    it("loads the target WITH refreshPermissions: 'strict' — V1 reads the FRESH snapshot and the refresh is not allowed to fail silently", async () => {
      accountLoader.loadById.mockResolvedValue(buildTargetAccount());

      await handler.main(buildInput());

      expect(accountLoader.loadById).toHaveBeenCalledWith(
        TARGET_ID,
        expect.objectContaining({ refreshPermissions: 'strict' }),
      );
    });

    it('would NOT throw if V1 were deleted (non-tautology sentinel: a non-privileged target succeeds)', async () => {
      accountLoader.loadById.mockResolvedValue(
        buildTargetAccount({ dPermissions: { all: ['some.other.permission'] } }),
      );

      await expect(handler.main(buildInput())).resolves.toBeDefined();
      expect(service.main).toHaveBeenCalledTimes(1);
    });
  });

  describe('V1 — deny-list, general case (F2 security review fix)', () => {
    it('refuses a target holding a deny-listed WRITE permission (iam.role.create), not just the founding literal', async () => {
      accountLoader.loadById.mockResolvedValue(
        buildTargetAccount({ dPermissions: { all: ['iam.role.create'] } }),
      );

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationTargetPrivilegedError,
      );
      expect(service.main).not.toHaveBeenCalled();
    });

    it('allows a target holding ONLY read-only permissions (.access/.get)', async () => {
      accountLoader.loadById.mockResolvedValue(
        buildTargetAccount({
          dPermissions: {
            all: ['iam.role.get', 'iam.role.access', 'iam.account.get', 'oAuth.client.access'],
          },
        }),
      );

      await expect(handler.main(buildInput())).resolves.toBeDefined();
      expect(service.main).toHaveBeenCalledTimes(1);
    });

    it('the configured key-value override ADDS to the floor deny-list — it can widen coverage but never narrow it (NEW-1 fix)', async () => {
      // Operator has configured a short list that does NOT re-list iam.role.*. Under the OLD
      // (replacement) semantics this would have allowed iam.role.create through — that was
      // exactly NEW-1's permanent-kill-switch hole. Under the fixed UNION semantics, the floor
      // (which includes iam.role.) still refuses it; the configured entry only ADDS coverage.
      toolsConfig.getKeyValue.mockResolvedValue(['iam.tag.create']);
      accountLoader.loadById.mockResolvedValue(
        buildTargetAccount({ dPermissions: { all: ['iam.role.create'] } }),
      );

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationTargetPrivilegedError,
      );
      expect(service.main).not.toHaveBeenCalled();
      expect(toolsConfig.getKeyValue).toHaveBeenCalledWith('oAuth.impersonation.privilegeDenylist');
    });

    it('the configured key-value override widens coverage to a permission OUTSIDE the floor', async () => {
      // 'iam.tag.create' is not in the floor by itself — this proves the configured entry is
      // actually consumed (ADDED), not silently discarded.
      toolsConfig.getKeyValue.mockResolvedValue(['iam.tag.create']);
      accountLoader.loadById.mockResolvedValue(
        buildTargetAccount({ dPermissions: { all: ['iam.tag.create'] } }),
      );

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationTargetPrivilegedError,
      );
      expect(service.main).not.toHaveBeenCalled();
    });

    it('an explicit empty-array override still refuses a floor permission — the floor cannot be zeroed out from inside an impersonated session (NEW-1)', async () => {
      toolsConfig.getKeyValue.mockResolvedValue([]);
      accountLoader.loadById.mockResolvedValue(
        buildTargetAccount({ dPermissions: { all: ['tools.keyValue.update'] } }),
      );

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationTargetPrivilegedError,
      );
      expect(service.main).not.toHaveBeenCalled();
    });

    it('refuses a target holding tools.keyValue.update (NEW-1: closes the deny-list self-mutation path)', async () => {
      accountLoader.loadById.mockResolvedValue(
        buildTargetAccount({ dPermissions: { all: ['tools.keyValue.update'] } }),
      );

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationTargetPrivilegedError,
      );
      expect(service.main).not.toHaveBeenCalled();
    });

    it('refuses a target holding oAuth.authorizationCode.create (RESIDUAL-2: closes the TTL/audit-trail escape)', async () => {
      accountLoader.loadById.mockResolvedValue(
        buildTargetAccount({ dPermissions: { all: ['oAuth.authorizationCode.create'] } }),
      );

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationTargetPrivilegedError,
      );
      expect(service.main).not.toHaveBeenCalled();
    });

    it('allows a target holding only genuinely read-only permissions (tools.keyValue.access, iam.role.get)', async () => {
      accountLoader.loadById.mockResolvedValue(
        buildTargetAccount({
          dPermissions: { all: ['tools.keyValue.access', 'iam.role.get'] },
        }),
      );

      await expect(handler.main(buildInput())).resolves.toBeDefined();
      expect(service.main).toHaveBeenCalledTimes(1);
    });

    // RESIDUAL-3 (security review, retraction) — oAuth.accessToken.get / oAuth.refreshToken.get /
    // oAuth.authorizationCode.get are the sharpest chain in the finding: no write permission is
    // needed at all, because the `token`/`code` column is an unmasked credential, not metadata.
    it.each([
      ['oAuth.accessToken.get', 'reads a raw JWT back through the ordinary query surface'],
      ['oAuth.refreshToken.get', 'reads a raw refresh token, replayable at /token'],
      ['oAuth.authorizationCode.get', 'reads a raw authorization code, exchangeable at /token'],
    ])('refuses a target holding only the read-only %s (RESIDUAL-3: %s)', async (permission) => {
      accountLoader.loadById.mockResolvedValue(
        buildTargetAccount({ dPermissions: { all: [permission] } }),
      );

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationTargetPrivilegedError,
      );
      expect(service.main).not.toHaveBeenCalled();
    });

    it('an absent/malformed key-value falls back to the DEFAULT deny-list — still refuses a default-denylisted permission', async () => {
      toolsConfig.getKeyValue.mockResolvedValue('not-an-array — malformed');
      accountLoader.loadById.mockResolvedValue(
        buildTargetAccount({ dPermissions: { all: ['iam.role.create'] } }),
      );

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationTargetPrivilegedError,
      );
      expect(service.main).not.toHaveBeenCalled();
    });
  });

  // ─── F3 — the permission refresh itself failed: fail CLOSED, never open ───

  describe('the permission refresh fails (strict mode rejects)', () => {
    it('throws ImpersonationPermissionRefreshFailedError and never calls the service — V1 must not evaluate a possibly-stale snapshot', async () => {
      accountLoader.loadById.mockRejectedValue(new Error('Roles DB error — simulated failure'));

      await expect(handler.main(buildInput())).rejects.toBeInstanceOf(
        ImpersonationPermissionRefreshFailedError,
      );
      expect(service.main).not.toHaveBeenCalled();
    });
  });

  // ─── Happy path ────────────────────────────────────────────────────────────

  describe('happy path', () => {
    it('delegates to the service exactly once and returns its response', async () => {
      accountLoader.loadById.mockResolvedValue(buildTargetAccount());

      const result = await handler.main(buildInput());

      expect(service.main).toHaveBeenCalledTimes(1);
      expect(result).toEqual(buildResponse());
    });
  });
});
