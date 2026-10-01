// TDD — RED phase for BusinessPartnerPortalIamProvisioningService (tasks 2.1/2.3,
// plus the security-gate follow-up: F1 accountId ownership, F2 tenantId trust,
// F3 password stripping).
//
// Mocks ALL ports (IIamTenantWriter, IIamAccountProvisioner, IToolsKeyValueConfig,
// IAccountLoader) plus the intra-BC BusinessPartnerPortalGetPartnerContactsService
// and BusinessPartnerPortalDrizzleBusinessPartnerRepository.
// NO database — every assertion is against a mocked call.
//
// Covers design D4 (tenant branch: create/update/delete of business-partner) and
// D5/D6/D7 (contact branch: account lifecycle by isUser diff + isPrincipal
// uniqueness). See openspec/changes/add-bpp-iam-provisioning/design.md.
//
// Security-gate findings (fresh-context review) closed here:
//   F1 (HIGH) — accountId is a client-settable persisted column; the service must
//     own it (never trust the payload) and must verify an account's `clientId`
//     before ever deprovisioning it (refuse a foreign account).
//   F2 (MEDIUM) — tenantId must be forced from the parent business partner (never
//     trusted from the payload) for account provisioning, and a tenant must be
//     verified as a real BPP child (parentId match) before it is ever deleted.
//   F3 (LOW) — the transient `password` field must never reach a persisted payload.

vi.mock('@api/graphql.js', () => ({
  IamAccountTypeEnum: { USER: 'USER', SERVICE: 'SERVICE' },
  // The rest are transitively imported (used only as TYPES) by every handler/service/
  // repository under the partner-contact barrel this spec imports. esbuild's single-file
  // transform cannot tell type-only usage from value usage on a plain specifier, so it
  // keeps each import as a real binding that must resolve at runtime.
  BusinessPartnerPortalCreatePartnerContactInput: class BusinessPartnerPortalCreatePartnerContactInput {},
  BusinessPartnerPortalPartnerContact: class BusinessPartnerPortalPartnerContact {},
  BusinessPartnerPortalUpdatePartnerContactByIdInput: class BusinessPartnerPortalUpdatePartnerContactByIdInput {},
  BusinessPartnerPortalUpdatePartnerContactsInput: class BusinessPartnerPortalUpdatePartnerContactsInput {},
  // T-131 (business-partner<->legal-entity m2m pivot): the business-partner repository
  // now imports the pivot module's barrel, which pulls in its handlers and these types.
  BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput: class BusinessPartnerPortalCreateBusinessPartnerLegalEntityInput {},
  BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput: class BusinessPartnerPortalUpdateBusinessPartnerLegalEntityByIdInput {},
  BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput: class BusinessPartnerPortalUpdateBusinessPartnersLegalEntitiesInput {},
  BusinessPartnerPortalBusinessPartnerLegalEntity: class BusinessPartnerPortalBusinessPartnerLegalEntity {},
  IamAccount: class IamAccount {},
  Pagination: class Pagination {},
}));

import { IamAccountTypeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalDrizzleBusinessPartnerRepository } from '@app/business-partner-portal/business-partner/infrastructure/drizzle/business-partner-portal-drizzle-business-partner.repository.js';
import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact/index.js';
import { TenantScopeViolationError } from '@aurorajs.dev/core-back';
import { IAM_ACCOUNT_PROVISIONER } from '@bridges/iam/account/index.js';
import { IAM_TENANT_WRITER } from '@bridges/iam/tenant/index.js';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value/index.js';
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { BusinessPartnerPortalIamProvisioningService } from './business-partner-portal-iam-provisioning.service.js';
// Sub-barrel import, not the '@aurora/modules' root barrel: the root barrel evaluates
// AuthenticationModule, which HR-MODGRAPH-001 requires stay a leaf. `domain/ports` is
// contracts-only (interfaces + Symbol tokens, zero side-effects).
import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports/index.js';

// ─── Test data ───────────────────────────────────────────────────────────────

const PARTNER_ID = 'partner-uuid-1111';
const TENANT_ID = 'tenant-uuid-2222';
const PARENT_TENANT_ID = 'tenant-uuid-parent';
const CONTACT_ROLE_ID = 'role-uuid-contact';
const OAUTH_CLIENT_ID = 'client-uuid-bpp';
const CONTACT_ID = 'contact-uuid-3333';
const ACCOUNT_ID = 'account-uuid-4444';
const USER_ID = 'user-uuid-5555';
const ATTACKER_TENANT_ID = 'tenant-uuid-attacker';
const ATTACKER_ACCOUNT_ID = 'account-uuid-attacker-super-admin';
const FOREIGN_CLIENT_ID = 'client-uuid-some-other-bc';
// (security) tenant-scope guard fixtures — a SECOND business partner, parented under a tenant
// the caller does not hold in dTenants.
const FOREIGN_PARTNER_ID = 'partner-uuid-foreign-9999';
const FOREIGN_PARTNER_TENANT_ID = 'tenant-uuid-foreign-8888';
// A reparent target the caller DOES hold — distinct from TENANT_ID, so a test asserting
// "the NEW tenant, not the old one" fails if the fix silently keeps forcing the old value.
const TARGET_PARTNER_ID = 'partner-uuid-target-7777';
const TARGET_PARTNER_TENANT_ID = 'tenant-uuid-target-6666';

const FAKE_TX = Symbol('tx') as any;
const txOptions = { transaction: FAKE_TX, auditing: null };
// T-201 design D6 — the literal the service is expected to declare on every port call.
const BPP_MANAGED_BY = 'business-partner-portal';

// dTenants includes TENANT_ID — the caller is in scope for PARTNER_ID by default. Every
// out-of-scope case below targets FOREIGN_PARTNER_ID (tenant FOREIGN_PARTNER_TENANT_ID)
// instead of swapping this fixture, so the "in scope" default never silently drifts.
const currentAccount = {
  id: 'caller-uuid',
  dPermissions: { all: ['sudo'] },
  dTenants: [TENANT_ID],
} as any;

const buildContact = (overrides: Record<string, unknown> = {}) => ({
  id: CONTACT_ID,
  businessPartnerId: PARTNER_ID,
  // Matches PARTNER_ID's actual tenant (the default businessPartnerRepository.findById mock
  // below) — the value a correctly-provisioned contact already carries. Tests exercising a
  // MOVE across partners override it to the STALE (previous) tenant explicitly.
  tenantId: TENANT_ID,
  firstName: 'Ada',
  lastName: 'Lovelace',
  email: 'ada@example.com',
  isPrincipal: false,
  isActive: true,
  isUser: false,
  accountId: null,
  ...overrides,
});

describe('BusinessPartnerPortalIamProvisioningService', () => {
  let service: BusinessPartnerPortalIamProvisioningService;

  const tenantWriter = { create: vi.fn(), update: vi.fn(), deleteById: vi.fn() };
  const accountProvisioner = {
    provision: vi.fn(),
    syncAccount: vi.fn(),
    deprovision: vi.fn(),
  };
  const keyValueConfig = { getKeyValue: vi.fn(), setKeyValue: vi.fn() };
  const accountLoader = { loadById: vi.fn() };
  const getPartnerContactsService = { main: vi.fn() };
  const businessPartnerRepository = { findById: vi.fn() };

  beforeEach(async () => {
    vi.clearAllMocks();

    keyValueConfig.getKeyValue.mockImplementation((key: string) => {
      const values: Record<string, string> = {
        'businessPartnerPortal.iamProvisioning.parentTenantId': PARENT_TENANT_ID,
        'businessPartnerPortal.iamProvisioning.contactRoleId': CONTACT_ROLE_ID,
        'businessPartnerPortal.iamProvisioning.oAuthClientId': OAUTH_CLIENT_ID,
      };
      return Promise.resolve(values[key] ?? null);
    });

    // Default: the parent business partner exists and belongs to TENANT_ID —
    // the AUTHORITATIVE source of truth for a contact's tenant (F2).
    businessPartnerRepository.findById.mockResolvedValue({
      id: PARTNER_ID,
      tenantId: TENANT_ID,
    });

    // Default: a loaded account is BPP-provisioned (clientId matches), belongs to the contact's
    // own tenant, and has an associated user — the SAFE default for tests unrelated to a
    // provenance guard. Tests targeting provenance explicitly override this.
    // `tenants` is the account's DIRECT tenant membership as `IAccountLoader` returns it (the m2m
    // pivot), which is what `provisionContactAccount` writes via `tenantIds: [partnerTenantId]` —
    // NOT the denormalized `dTenants` snapshot, which expands to descendants.
    accountLoader.loadById.mockResolvedValue({
      id: ACCOUNT_ID,
      clientId: OAUTH_CLIENT_ID,
      tenants: [{ id: TENANT_ID }],
      user: { id: USER_ID },
    });

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalIamProvisioningService,
        { provide: IAM_TENANT_WRITER, useValue: tenantWriter },
        { provide: IAM_ACCOUNT_PROVISIONER, useValue: accountProvisioner },
        { provide: TOOLS_KEY_VALUE_CONFIG, useValue: keyValueConfig },
        { provide: ACCOUNT_LOADER, useValue: accountLoader },
        {
          provide: BusinessPartnerPortalGetPartnerContactsService,
          useValue: getPartnerContactsService,
        },
        {
          provide: BusinessPartnerPortalDrizzleBusinessPartnerRepository,
          useValue: businessPartnerRepository,
        },
      ],
    }).compile();

    service = module.get(BusinessPartnerPortalIamProvisioningService);
  });

  // ── business-partner: tenant branch (D4) ──────────────────────────────────

  describe('provisionTenantForBusinessPartnerCreate', () => {
    it('creates the child IamTenant with the CLIENT-supplied id (group 3, D4) + resolved parent + tenant group fields, and sets payload.tenantId', async () => {
      tenantWriter.create.mockResolvedValue(undefined);
      const payload: any = { id: PARTNER_ID };
      const tenant = { id: TENANT_ID, name: 'Acme Corp', code: 'ACME', isActive: true };

      await service.provisionTenantForBusinessPartnerCreate(payload, tenant, txOptions);

      expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(
        'businessPartnerPortal.iamProvisioning.parentTenantId',
      );
      expect(tenantWriter.create).toHaveBeenCalledWith(
        {
          id: TENANT_ID,
          parentId: PARENT_TENANT_ID,
          name: 'Acme Corp',
          code: 'ACME',
          isActive: true,
        },
        txOptions,
        BPP_MANAGED_BY,
      );

      // payload.tenantId MUST be set to the CLIENT-supplied tenant.id — would
      // fail if the service still generated its own random id (pre-group-3
      // behavior) instead of using the caller's id.
      expect(payload.tenantId).toBe(TENANT_ID);
    });

    it('defaults isActive to true and omits code when the tenant group does not supply them', async () => {
      tenantWriter.create.mockResolvedValue(undefined);
      const payload: any = { id: PARTNER_ID };
      const tenant = { id: TENANT_ID, name: 'Acme Corp' };

      await service.provisionTenantForBusinessPartnerCreate(payload, tenant, txOptions);

      const [createInput] = tenantWriter.create.mock.calls[0];
      expect(createInput).toMatchObject({ id: TENANT_ID, name: 'Acme Corp', isActive: true });
      expect(createInput.code).toBeUndefined();
    });

    // Regression: `code: tenant.code ?? undefined` only normalized null/undefined,
    // NOT the empty string the form sends for a blank code. `''` reached the
    // unique `code_key` index, so the SECOND partner created without a code hit a
    // 409 Unique constraint violation. A blank code MUST become undefined → NULL
    // (multiple NULLs never collide in Postgres).
    it('normalizes an EMPTY-STRING code to undefined so a blank code never collides on the unique code index', async () => {
      tenantWriter.create.mockResolvedValue(undefined);
      const payload: any = { id: PARTNER_ID };
      const tenant = { id: TENANT_ID, name: 'Acme Corp', code: '', isActive: true };

      await service.provisionTenantForBusinessPartnerCreate(payload, tenant, txOptions);

      const [createInput] = tenantWriter.create.mock.calls[0];
      expect(createInput.code).toBeUndefined();
    });

    it('throws (fail-fast) when the PARENT_TENANT_ID key-value is null/missing', async () => {
      keyValueConfig.getKeyValue.mockResolvedValue(null);
      const payload: any = { id: PARTNER_ID };
      const tenant = { id: TENANT_ID, name: 'Acme Corp' };

      await expect(
        service.provisionTenantForBusinessPartnerCreate(payload, tenant, txOptions),
      ).rejects.toThrow(InternalServerErrorException);

      expect(tenantWriter.create).not.toHaveBeenCalled();
      expect(payload.tenantId).toBeUndefined();
    });
  });

  describe('syncTenantForBusinessPartnerUpdate', () => {
    it('syncs name+code+isActive when the new tenant group differs from the previous one', async () => {
      const previousTenant = { name: 'Old Name', code: 'OLD', isActive: true };
      const newTenant = { id: TENANT_ID, name: 'New Name', code: 'NEW', isActive: false };

      await service.syncTenantForBusinessPartnerUpdate(
        TENANT_ID,
        previousTenant,
        newTenant,
        txOptions,
      );

      expect(tenantWriter.update).toHaveBeenCalledWith(
        TENANT_ID,
        { name: 'New Name', code: 'NEW', isActive: false },
        txOptions,
        BPP_MANAGED_BY,
      );
    });

    it('syncs code alone when ONLY code differs (name/isActive unchanged) — would fail if the service only ever synced name', async () => {
      const previousTenant = { name: 'Same Name', code: 'OLD', isActive: true };
      const newTenant = { id: TENANT_ID, name: 'Same Name', code: 'NEW', isActive: true };

      await service.syncTenantForBusinessPartnerUpdate(
        TENANT_ID,
        previousTenant,
        newTenant,
        txOptions,
      );

      expect(tenantWriter.update).toHaveBeenCalledWith(
        TENANT_ID,
        { name: 'Same Name', code: 'NEW', isActive: true },
        txOptions,
        BPP_MANAGED_BY,
      );
    });

    it('syncs isActive alone when ONLY isActive differs (name/code unchanged) — would fail if the service only ever synced name', async () => {
      const previousTenant = { name: 'Same Name', code: 'SAME', isActive: true };
      const newTenant = { id: TENANT_ID, name: 'Same Name', code: 'SAME', isActive: false };

      await service.syncTenantForBusinessPartnerUpdate(
        TENANT_ID,
        previousTenant,
        newTenant,
        txOptions,
      );

      expect(tenantWriter.update).toHaveBeenCalledWith(
        TENANT_ID,
        { name: 'Same Name', code: 'SAME', isActive: false },
        txOptions,
        BPP_MANAGED_BY,
      );
    });

    it('does NOT sync when newTenant is undefined (tenant group not part of the update payload)', async () => {
      const previousTenant = { name: 'Old Name', code: 'OLD', isActive: true };

      await service.syncTenantForBusinessPartnerUpdate(
        TENANT_ID,
        previousTenant,
        undefined,
        txOptions,
      );

      expect(tenantWriter.update).not.toHaveBeenCalled();
    });

    it('does NOT sync when name/code/isActive all equal the previous values (no-op, would fail if a redundant write fired)', async () => {
      const previousTenant = { name: 'Same Name', code: 'SAME', isActive: true };
      const newTenant = { id: TENANT_ID, name: 'Same Name', code: 'SAME', isActive: true };

      await service.syncTenantForBusinessPartnerUpdate(
        TENANT_ID,
        previousTenant,
        newTenant,
        txOptions,
      );

      expect(tenantWriter.update).not.toHaveBeenCalled();
    });

    // Twin of the create-path fix: clearing a code on edit must write NULL, not
    // '' — otherwise a second cleared code collides on the UNIQUE code_key index
    // (same 409 the create fix targeted). On UPDATE, undefined means "no change"
    // (Obj.diff), so the blank MUST become null (a definite value) to clear.
    it('normalizes a blank new code to null so clearing a code writes NULL, never an empty string (twin of create fix)', async () => {
      const previousTenant = { name: 'Same Name', code: 'OLD', isActive: true };
      const newTenant = { id: TENANT_ID, name: 'Same Name', code: '', isActive: true };

      await service.syncTenantForBusinessPartnerUpdate(
        TENANT_ID,
        previousTenant,
        newTenant,
        txOptions,
      );

      expect(tenantWriter.update).toHaveBeenCalledWith(
        TENANT_ID,
        { name: 'Same Name', code: null, isActive: true },
        txOptions,
        BPP_MANAGED_BY,
      );
    });

    it('does NOT sync when the code only goes from null to blank and nothing else changed (both normalize to null)', async () => {
      const previousTenant = { name: 'Same Name', code: null, isActive: true };
      const newTenant = { id: TENANT_ID, name: 'Same Name', code: '', isActive: true };

      await service.syncTenantForBusinessPartnerUpdate(
        TENANT_ID,
        previousTenant,
        newTenant,
        txOptions,
      );

      expect(tenantWriter.update).not.toHaveBeenCalled();
    });
  });

  // ── security: F2 — business-partner update payload immutability ──────────

  describe('splitBusinessPartnerUpdatePayload (F2)', () => {
    it('strips BOTH tenant and tenantId from corePayload, returning tenant separately — would fail if tenantId leaked into corePayload allowing a cross-tenant reassignment', () => {
      const payload: any = {
        id: PARTNER_ID,
        tenantId: ATTACKER_TENANT_ID,
        tenant: { id: TENANT_ID, name: 'Acme Corp' },
        externalId: 'CUST-001',
      };

      const { tenant, corePayload } = service.splitBusinessPartnerUpdatePayload(payload);

      expect(tenant).toEqual({ id: TENANT_ID, name: 'Acme Corp' });
      expect(corePayload).not.toHaveProperty('tenantId');
      expect(corePayload).not.toHaveProperty('tenant');
    });

    it('retains all other fields unchanged in corePayload', () => {
      const payload: any = {
        id: PARTNER_ID,
        tenantId: TENANT_ID,
        tenant: undefined,
        externalId: 'CUST-001',
        email: 'partner@example.com',
      };

      const { corePayload } = service.splitBusinessPartnerUpdatePayload(payload);

      expect(corePayload).toEqual({
        id: PARTNER_ID,
        externalId: 'CUST-001',
        email: 'partner@example.com',
      });
    });
  });

  describe('deprovisionForBusinessPartnerDelete', () => {
    it('deprovisions every contact account BEFORE deleting the tenant (leaf-first)', async () => {
      const callOrder: string[] = [];
      getPartnerContactsService.main.mockResolvedValue([
        buildContact({ id: 'contact-a', accountId: ACCOUNT_ID }),
        buildContact({ id: 'contact-b', accountId: null }), // no account — must be skipped
      ]);
      accountLoader.loadById.mockImplementation(async () => {
        callOrder.push('loadUser');
        return { id: ACCOUNT_ID, clientId: OAUTH_CLIENT_ID, user: { id: USER_ID } };
      });
      accountProvisioner.deprovision.mockImplementation(async () => {
        callOrder.push('deprovisionAccount');
      });
      tenantWriter.deleteById.mockImplementation(async () => {
        callOrder.push('deleteTenant');
      });

      await service.deprovisionForBusinessPartnerDelete(
        PARTNER_ID,
        TENANT_ID,
        PARENT_TENANT_ID,
        txOptions,
      );

      // Scoped query — only this partner's contacts.
      const [queryStatement, , handlerMeta] = getPartnerContactsService.main.mock.calls[0];
      expect(queryStatement).toEqual({ where: { businessPartnerId: { eq: PARTNER_ID } } });
      expect(handlerMeta).toEqual({ repositoryOptions: txOptions });

      // Only the contact WITH an account is deprovisioned.
      expect(accountProvisioner.deprovision).toHaveBeenCalledTimes(1);
      expect(accountProvisioner.deprovision).toHaveBeenCalledWith(
        ACCOUNT_ID,
        USER_ID,
        txOptions,
        BPP_MANAGED_BY,
      );

      // Tenant delete happens AFTER account deprovision — would fail if reordered.
      expect(callOrder).toEqual(['loadUser', 'deprovisionAccount', 'deleteTenant']);
      expect(tenantWriter.deleteById).toHaveBeenCalledWith(TENANT_ID, txOptions, BPP_MANAGED_BY);
    });

    it('deletes the tenant even when no contact has an account (no deprovision calls)', async () => {
      getPartnerContactsService.main.mockResolvedValue([buildContact({ accountId: null })]);
      tenantWriter.deleteById.mockResolvedValue(undefined);

      await service.deprovisionForBusinessPartnerDelete(
        PARTNER_ID,
        TENANT_ID,
        PARENT_TENANT_ID,
        txOptions,
      );

      expect(accountProvisioner.deprovision).not.toHaveBeenCalled();
      expect(tenantWriter.deleteById).toHaveBeenCalledWith(TENANT_ID, txOptions, BPP_MANAGED_BY);
    });

    // ── security: F2 — refuse to delete a non-BPP-child tenant ─────────────

    it('(F2) refuses to delete the tenant when tenantParentId does NOT match the resolved BPP parent tenant id — would delete an unrelated/shared tenant otherwise', async () => {
      getPartnerContactsService.main.mockResolvedValue([]);

      await service.deprovisionForBusinessPartnerDelete(
        PARTNER_ID,
        TENANT_ID,
        ATTACKER_TENANT_ID, // mismatched parentId — NOT the real BPP parent
        txOptions,
      );

      expect(tenantWriter.deleteById).not.toHaveBeenCalled();
    });

    it('(F2) refuses to delete the tenant when tenantParentId is null/undefined (never a BPP child)', async () => {
      getPartnerContactsService.main.mockResolvedValue([]);

      await service.deprovisionForBusinessPartnerDelete(
        PARTNER_ID,
        TENANT_ID,
        undefined,
        txOptions,
      );

      expect(tenantWriter.deleteById).not.toHaveBeenCalled();
    });
  });

  // ── partner-contact: account lifecycle (D5/D6) ────────────────────────────

  describe('provisionAccountForPartnerContactCreate', () => {
    it('(F2) forces payload.tenantId from the parent business partner, ignoring/overriding a client-supplied value — even when isUser=false', async () => {
      const payload: any = buildContact({ isUser: false, tenantId: ATTACKER_TENANT_ID });

      await service.provisionAccountForPartnerContactCreate(
        payload,
        'hunter2',
        currentAccount,
        txOptions,
      );

      expect(businessPartnerRepository.findById).toHaveBeenCalledWith(
        PARTNER_ID,
        expect.objectContaining({ handlerMeta: { repositoryOptions: txOptions } }),
      );
      expect(payload.tenantId).toBe(TENANT_ID);
    });

    it('(F1) sets payload.accountId to null when isUser is false — would allow arbitrary account linkage if a client-supplied accountId were kept', async () => {
      const payload: any = buildContact({ isUser: false, accountId: ATTACKER_ACCOUNT_ID });

      await service.provisionAccountForPartnerContactCreate(
        payload,
        'hunter2',
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.provision).not.toHaveBeenCalled();
      expect(payload.accountId).toBeNull();
    });

    it('throws BadRequestException when isUser is true but no password was supplied', async () => {
      const payload: any = buildContact({ isUser: true });

      await expect(
        service.provisionAccountForPartnerContactCreate(
          payload,
          undefined,
          currentAccount,
          txOptions,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(accountProvisioner.provision).not.toHaveBeenCalled();
    });

    it('provisions IamAccount+IamUser with roleIds/clientId/tenantIds resolved from the VERIFIED parent tenant (NOT a client-supplied value), and sets payload.accountId + payload.tenantId', async () => {
      accountProvisioner.provision.mockResolvedValue({ id: ACCOUNT_ID });
      // Client tampers with BOTH accountId and tenantId — both must be overridden.
      const payload: any = buildContact({
        isUser: true,
        tenantId: ATTACKER_TENANT_ID,
        accountId: ATTACKER_ACCOUNT_ID,
      });

      await service.provisionAccountForPartnerContactCreate(
        payload,
        'hunter2',
        currentAccount,
        txOptions,
      );

      expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(
        'businessPartnerPortal.iamProvisioning.contactRoleId',
      );
      expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(
        'businessPartnerPortal.iamProvisioning.oAuthClientId',
      );

      expect(accountProvisioner.provision).toHaveBeenCalledTimes(1);
      const [input, calledCurrentAccount, calledOptions, calledManagedBy] =
        accountProvisioner.provision.mock.calls[0];
      expect(input).toMatchObject({
        type: IamAccountTypeEnum.USER,
        isActive: true,
        clientId: OAUTH_CLIENT_ID,
        roleIds: [CONTACT_ROLE_ID],
        tenantIds: [TENANT_ID], // the VERIFIED tenant, not ATTACKER_TENANT_ID
        user: expect.objectContaining({ password: 'hunter2', name: 'Ada', surname: 'Lovelace' }),
      });
      // Pin: re-adding these derived-column placeholders must fail this unit test.
      expect(input).not.toHaveProperty('dApplicationCodes');
      expect(input).not.toHaveProperty('dPermissions');
      expect(input).not.toHaveProperty('dTenants');
      expect(calledCurrentAccount).toBe(currentAccount);
      expect(calledOptions).toBe(txOptions);
      // T-201 design D6 — the portal declares its own managing identity.
      expect(calledManagedBy).toBe(BPP_MANAGED_BY);

      expect(payload.tenantId).toBe(TENANT_ID);
      expect(payload.accountId).toBe(ACCOUNT_ID);
    });

    it('throws NotFoundException when the parent business partner does not exist', async () => {
      businessPartnerRepository.findById.mockResolvedValue(null);
      const payload: any = buildContact({ isUser: false });

      await expect(
        service.provisionAccountForPartnerContactCreate(
          payload,
          'hunter2',
          currentAccount,
          txOptions,
        ),
      ).rejects.toThrow(NotFoundException);
    });

    // ── security: tenant-scope guard on businessPartnerId ───────────────────

    it('(a) rejects a create naming a businessPartnerId whose partner belongs to a tenant OUTSIDE the caller scope, and provisions NEITHER IamAccount NOR IamUser', async () => {
      businessPartnerRepository.findById.mockResolvedValue({
        id: FOREIGN_PARTNER_ID,
        tenantId: FOREIGN_PARTNER_TENANT_ID,
      });
      const payload: any = buildContact({ businessPartnerId: FOREIGN_PARTNER_ID, isUser: true });

      await expect(
        service.provisionAccountForPartnerContactCreate(
          payload,
          'hunter2',
          currentAccount,
          txOptions,
        ),
      ).rejects.toThrow(TenantScopeViolationError);

      // Absence, not just the throw — no account/user provisioning was ever attempted.
      expect(accountProvisioner.provision).not.toHaveBeenCalled();
    });

    it('(b) proceeds exactly as today when businessPartnerId names a partner INSIDE the caller scope', async () => {
      accountProvisioner.provision.mockResolvedValue({ id: ACCOUNT_ID });
      const payload: any = buildContact({ isUser: true });

      await service.provisionAccountForPartnerContactCreate(
        payload,
        'hunter2',
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.provision).toHaveBeenCalledTimes(1);
      expect(payload.tenantId).toBe(TENANT_ID);
      expect(payload.accountId).toBe(ACCOUNT_ID);
    });

    it('(f) rejects with TenantScopeViolationError (never a bare TypeError) when currentAccount is undefined — a caller the transports never actually produce, but the guard must still fail closed', async () => {
      // isUser: true (with a password) so the guard is the ONLY thing standing between this call
      // and provisioning — with isUser: false, `provisionAccountForPartnerContactCreate` never
      // reaches `accountProvisioner.provision` regardless of the guard, making that assertion
      // pass even with the guard deleted.
      // `buildContact` defaults `tenantId` to match its `previousContact` usage elsewhere in this
      // file — irrelevant here (`provisionAccountForPartnerContactCreate` only ever WRITES
      // `payload.tenantId`), so it is explicitly cleared to keep asserting "the guard runs before
      // either assignment", not "the fixture happened to pre-fill the field".
      const payload: any = buildContact({ isUser: true, tenantId: undefined });

      await expect(
        service.provisionAccountForPartnerContactCreate(payload, 'hunter2', undefined, txOptions),
      ).rejects.toThrow(TenantScopeViolationError);

      expect(accountProvisioner.provision).not.toHaveBeenCalled();
      // The throw happens BEFORE either assignment — proves the guard runs first, not just that
      // provisioning was skipped.
      expect(payload.tenantId).toBeUndefined();
      expect(payload.accountId).toBeNull();
    });

    it('(e) an administrator whose dTenants were refreshed AFTER the partner was created CAN create a contact under it', async () => {
      // The guard has no notion of "how recently" a tenant was granted — it only ever asks
      // whether dTenants includes the target tenant NOW, so a caller whose token was refreshed
      // after the partner's tenant was created is in scope like any other.
      accountProvisioner.provision.mockResolvedValue({ id: ACCOUNT_ID });
      const recentlyRefreshedAccount = {
        id: 'admin-uuid',
        dPermissions: { all: ['sudo'] },
        dTenants: [TENANT_ID],
      } as any;
      const payload: any = buildContact({ isUser: true });

      await service.provisionAccountForPartnerContactCreate(
        payload,
        'hunter2',
        recentlyRefreshedAccount,
        txOptions,
      );

      expect(accountProvisioner.provision).toHaveBeenCalledTimes(1);
    });
  });

  describe('syncAccountForPartnerContactUpdate', () => {
    it('(F2) forces payload.tenantId from the parent business partner, ignoring a client-supplied value — regardless of isUser transition', async () => {
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: true, tenantId: ATTACKER_TENANT_ID };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        undefined,
        currentAccount,
        txOptions,
      );

      expect(businessPartnerRepository.findById).toHaveBeenCalledWith(
        PARTNER_ID,
        expect.objectContaining({ handlerMeta: { repositoryOptions: txOptions } }),
      );
      expect(payload.tenantId).toBe(TENANT_ID);
    });

    it('false→true: provisions a new account when isUser turns on and requires a password', async () => {
      accountProvisioner.provision.mockResolvedValue({ id: ACCOUNT_ID });
      const previous = buildContact({ isUser: false, accountId: null });
      const payload: any = { id: CONTACT_ID, isUser: true };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        'newpass',
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.provision).toHaveBeenCalledTimes(1);
      const [input] = accountProvisioner.provision.mock.calls[0];
      expect(input.tenantIds).toEqual([TENANT_ID]);
      expect(payload.accountId).toBe(ACCOUNT_ID);
    });

    it('true→false: deprovisions the existing account (user before account) and clears payload.accountId', async () => {
      const callOrder: string[] = [];
      accountLoader.loadById.mockImplementation(async () => {
        callOrder.push('loadUser');
        return { id: ACCOUNT_ID, clientId: OAUTH_CLIENT_ID, user: { id: USER_ID } };
      });
      accountProvisioner.deprovision.mockImplementation(async () => {
        callOrder.push('deprovisionAccount');
      });
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: false };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        undefined,
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.provision).not.toHaveBeenCalled();
      expect(accountProvisioner.deprovision).toHaveBeenCalledWith(
        ACCOUNT_ID,
        USER_ID,
        txOptions,
        BPP_MANAGED_BY,
      );
      expect(callOrder).toEqual(['loadUser', 'deprovisionAccount']);
      expect(payload.accountId).toBeNull();
    });

    it('true→true: does NOT provision nor deprovision, but (F1) overwrites a client-tampered accountId back to the previous value', async () => {
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: true, accountId: ATTACKER_ACCOUNT_ID };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        undefined,
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.provision).not.toHaveBeenCalled();
      expect(accountProvisioner.deprovision).not.toHaveBeenCalled();
      // Would fail if the client-tampered accountId survived instead of being
      // reverted to the persisted one (F1).
      expect(payload.accountId).toBe(ACCOUNT_ID);
    });

    // ── judgment-day follow-up: true→true SHALL sync (was a no-op) ─────────

    it('true→true: syncs name/surname/email to the linked IamAccount+IamUser — would fail if the branch reverted to a no-op', async () => {
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      const payload: any = {
        id: CONTACT_ID,
        isUser: true,
        firstName: 'Grace',
        lastName: 'Hopper',
        email: 'grace@example.com',
      };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        undefined,
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.syncAccount).toHaveBeenCalledWith(
        ACCOUNT_ID,
        { name: 'Grace', surname: 'Hopper', email: 'grace@example.com', password: undefined },
        currentAccount,
        txOptions,
        BPP_MANAGED_BY,
      );
    });

    it('true→true: resets the password when a NON-EMPTY password is supplied', async () => {
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: true, firstName: 'Grace' };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        'newpass123',
        currentAccount,
        txOptions,
      );

      const [, attrs] = accountProvisioner.syncAccount.mock.calls[0];
      expect(attrs.password).toBe('newpass123');
    });

    it('true→true: does NOT touch the password when it is empty/absent — would fail if an empty string reset the password', async () => {
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: true, firstName: 'Grace' };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        '', // empty password — must NOT reset
        currentAccount,
        txOptions,
      );

      const [, attrs] = accountProvisioner.syncAccount.mock.calls[0];
      expect(attrs.password).toBeUndefined();
    });

    // ── judgment-day round 2 polish: gate syncAccount on identity-field presence ──

    it('true→true: does NOT call syncAccount when no identity field (firstName/lastName/email/password) is present — would fire a spurious iam.account.updated otherwise', async () => {
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      // Only non-identity fields change (isActive/isPrincipal/notes-style update).
      const payload: any = { id: CONTACT_ID, isUser: true, isActive: false, isPrincipal: true };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        undefined,
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.syncAccount).not.toHaveBeenCalled();
      // F1 still owns accountId regardless of the guard.
      expect(payload.accountId).toBe(ACCOUNT_ID);
    });

    it('true→true: DOES call syncAccount when at least one identity field is present', async () => {
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: true, email: 'grace@example.com' };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        undefined,
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.syncAccount).toHaveBeenCalledTimes(1);
    });

    it('true→true: DOES call syncAccount when ONLY a non-empty password is present (no other identity field)', async () => {
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: true };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        'newpass123',
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.syncAccount).toHaveBeenCalledTimes(1);
    });

    it('true→true: does NOT call syncAccount when password is empty and no other identity field is present', async () => {
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: true };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        '',
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.syncAccount).not.toHaveBeenCalled();
    });

    it('false→false: does nothing, but (F1) forces payload.accountId to null even if the client sent a different value', async () => {
      const previous = buildContact({ isUser: false, accountId: null });
      const payload: any = { id: CONTACT_ID, isUser: false, accountId: ATTACKER_ACCOUNT_ID };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        undefined,
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.provision).not.toHaveBeenCalled();
      expect(accountProvisioner.deprovision).not.toHaveBeenCalled();
      expect(payload.accountId).toBeNull();
    });

    // ── security: tenant-scope guard on businessPartnerId ───────────────────

    it('(f) rejects with TenantScopeViolationError (never a bare TypeError) when currentAccount is undefined', async () => {
      const previous = buildContact({ isUser: false, businessPartnerId: PARTNER_ID });
      const payload: any = { id: CONTACT_ID, lastName: 'Updated' };

      await expect(
        service.syncAccountForPartnerContactUpdate(
          payload,
          previous as any,
          undefined,
          undefined,
          txOptions,
        ),
      ).rejects.toThrow(TenantScopeViolationError);
    });

    it('(f2) true→true with a FOREIGN-tenant previous partner: the guard is the ONLY thing preventing the password-reset account sync', async () => {
      // isUser stays true→true AND a non-empty password is supplied, so — absent the guard —
      // this would reach `accountProvisioner.syncAccount` (the identity-field-gated sync path).
      // A false→false payload would never reach it regardless of the guard, making the assertion
      // below tautological; this fixture forces the guard to be load-bearing.
      businessPartnerRepository.findById.mockResolvedValue({
        id: FOREIGN_PARTNER_ID,
        tenantId: FOREIGN_PARTNER_TENANT_ID,
      });
      const previous = buildContact({
        isUser: true,
        accountId: ACCOUNT_ID,
        businessPartnerId: FOREIGN_PARTNER_ID,
      });
      const payload: any = { id: CONTACT_ID, isUser: true };

      await expect(
        service.syncAccountForPartnerContactUpdate(
          payload,
          previous as any,
          'newpass123',
          currentAccount,
          txOptions,
        ),
      ).rejects.toThrow(TenantScopeViolationError);

      expect(accountProvisioner.syncAccount).not.toHaveBeenCalled();
    });

    it('(f3) true→false with a FOREIGN-tenant previous partner: the guard is the ONLY thing preventing deprovisioning', async () => {
      // true→false — absent the guard, this would reach `accountProvisioner.deprovision`.
      businessPartnerRepository.findById.mockResolvedValue({
        id: FOREIGN_PARTNER_ID,
        tenantId: FOREIGN_PARTNER_TENANT_ID,
      });
      const previous = buildContact({
        isUser: true,
        accountId: ACCOUNT_ID,
        businessPartnerId: FOREIGN_PARTNER_ID,
      });
      const payload: any = { id: CONTACT_ID, isUser: false };

      await expect(
        service.syncAccountForPartnerContactUpdate(
          payload,
          previous as any,
          undefined,
          currentAccount,
          txOptions,
        ),
      ).rejects.toThrow(TenantScopeViolationError);

      expect(accountProvisioner.deprovision).not.toHaveBeenCalled();
    });

    it('(c) rejects an update that CHANGES businessPartnerId to a partner OUTSIDE the caller scope, before anything is mutated toward persistence', async () => {
      businessPartnerRepository.findById.mockImplementation((id: string) =>
        Promise.resolve(
          id === FOREIGN_PARTNER_ID
            ? { id: FOREIGN_PARTNER_ID, tenantId: FOREIGN_PARTNER_TENANT_ID }
            : { id: PARTNER_ID, tenantId: TENANT_ID },
        ),
      );
      const previous = buildContact({ isUser: false, businessPartnerId: PARTNER_ID });
      const payload: any = {
        id: CONTACT_ID,
        businessPartnerId: FOREIGN_PARTNER_ID,
        lastName: 'Hijacked',
      };

      await expect(
        service.syncAccountForPartnerContactUpdate(
          payload,
          previous as any,
          undefined,
          currentAccount,
          txOptions,
        ),
      ).rejects.toThrow(TenantScopeViolationError);

      // The handler persists via Obj.diffAtomic AFTER this call returns — proving this throw
      // happens BEFORE payload.tenantId is ever forced is proof the row that reaches that diff
      // (and therefore the database) is never touched by this method.
      expect(payload.tenantId).toBeUndefined();
      expect(accountProvisioner.provision).not.toHaveBeenCalled();
      expect(accountProvisioner.syncAccount).not.toHaveBeenCalled();
    });

    it('(d) an update that does NOT change businessPartnerId is unaffected by the re-parenting check', async () => {
      const previous = buildContact({ isUser: false, businessPartnerId: PARTNER_ID });
      const payload: any = { id: CONTACT_ID, lastName: 'Updated' };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        undefined,
        currentAccount,
        txOptions,
      );

      // Only ONE resolution, against the unchanged parent — the re-parenting branch never fires.
      expect(businessPartnerRepository.findById).toHaveBeenCalledTimes(1);
      expect(businessPartnerRepository.findById).toHaveBeenCalledWith(
        PARTNER_ID,
        expect.objectContaining({ handlerMeta: { repositoryOptions: txOptions } }),
      );
      expect(payload.tenantId).toBe(TENANT_ID);
    });

    it('an in-scope reparent persists the NEW partner tenant on the contact, not the previous one', async () => {
      const targetPartnerTenantCaller = {
        ...currentAccount,
        dTenants: [TENANT_ID, TARGET_PARTNER_TENANT_ID],
      };
      businessPartnerRepository.findById.mockImplementation((id: string) =>
        Promise.resolve(
          id === TARGET_PARTNER_ID
            ? { id: TARGET_PARTNER_ID, tenantId: TARGET_PARTNER_TENANT_ID }
            : { id: PARTNER_ID, tenantId: TENANT_ID },
        ),
      );
      const previous = buildContact({ isUser: false, businessPartnerId: PARTNER_ID });
      const payload: any = { id: CONTACT_ID, businessPartnerId: TARGET_PARTNER_ID };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        undefined,
        targetPartnerTenantCaller,
        txOptions,
      );

      expect(payload.tenantId).toBe(TARGET_PARTNER_TENANT_ID);
    });

    it('an in-scope reparent that also flips isUser to true provisions the account under the NEW tenant', async () => {
      accountProvisioner.provision.mockResolvedValue({ id: ACCOUNT_ID });
      const targetPartnerTenantCaller = {
        ...currentAccount,
        dTenants: [TENANT_ID, TARGET_PARTNER_TENANT_ID],
      };
      businessPartnerRepository.findById.mockImplementation((id: string) =>
        Promise.resolve(
          id === TARGET_PARTNER_ID
            ? { id: TARGET_PARTNER_ID, tenantId: TARGET_PARTNER_TENANT_ID }
            : { id: PARTNER_ID, tenantId: TENANT_ID },
        ),
      );
      const previous = buildContact({ isUser: false, businessPartnerId: PARTNER_ID });
      const payload: any = {
        id: CONTACT_ID,
        businessPartnerId: TARGET_PARTNER_ID,
        isUser: true,
      };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        'newpass',
        targetPartnerTenantCaller,
        txOptions,
      );

      expect(accountProvisioner.provision).toHaveBeenCalledTimes(1);
      const [input] = accountProvisioner.provision.mock.calls[0];
      expect(input.tenantIds).toEqual([TARGET_PARTNER_TENANT_ID]);
      expect(payload.tenantId).toBe(TARGET_PARTNER_TENANT_ID);
    });

    it('true→true: an in-scope reparent re-tenants the ALREADY-provisioned account under the NEW tenant, even with no identity field in the payload', async () => {
      const targetPartnerTenantCaller = {
        ...currentAccount,
        dTenants: [TENANT_ID, TARGET_PARTNER_TENANT_ID],
      };
      businessPartnerRepository.findById.mockImplementation((id: string) =>
        Promise.resolve(
          id === TARGET_PARTNER_ID
            ? { id: TARGET_PARTNER_ID, tenantId: TARGET_PARTNER_TENANT_ID }
            : { id: PARTNER_ID, tenantId: TENANT_ID },
        ),
      );
      // The contact already has portal access — this IS the branch a real move hits.
      const previous = buildContact({
        isUser: true,
        accountId: ACCOUNT_ID,
        businessPartnerId: PARTNER_ID,
        tenantId: TENANT_ID,
      });
      // No firstName/lastName/email/password — a pure move must still reach the account.
      const payload: any = { id: CONTACT_ID, businessPartnerId: TARGET_PARTNER_ID };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        undefined,
        targetPartnerTenantCaller,
        txOptions,
      );

      expect(accountProvisioner.syncAccount).toHaveBeenCalledWith(
        ACCOUNT_ID,
        expect.objectContaining({ tenantId: TARGET_PARTNER_TENANT_ID }),
        targetPartnerTenantCaller,
        txOptions,
        BPP_MANAGED_BY,
      );
      expect(payload.tenantId).toBe(TARGET_PARTNER_TENANT_ID);
    });

    // ── provenance of the target account ───────────────────────────────────
    //
    // The true→true branch reaches syncAccount with an accountId read from the STORED contact, so
    // a row whose accountId was poisoned by any earlier write points this service at an account
    // the portal never provisioned — and the sync would write a caller-chosen password into it.
    // Unlike the deprovision path, which SKIPS a foreign account (nothing of the portal's to
    // remove), this path REJECTS: a foreign account here means the stored value is not
    // trustworthy, and a silent skip would return a success indistinguishable from a real
    // synchronisation.

    it('rejects a target account provisioned by a DIFFERENT OAuth client, and writes nothing to it', async () => {
      accountLoader.loadById.mockResolvedValue({
        id: ATTACKER_ACCOUNT_ID,
        clientId: FOREIGN_CLIENT_ID,
        tenants: [{ id: TENANT_ID }],
        user: { id: USER_ID },
      });
      const previous = buildContact({ isUser: true, accountId: ATTACKER_ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: true };

      await expect(
        service.syncAccountForPartnerContactUpdate(
          payload,
          previous as any,
          'attacker-chosen-password',
          currentAccount,
          txOptions,
        ),
      ).rejects.toThrow(ConflictException);

      expect(accountProvisioner.syncAccount).not.toHaveBeenCalled();
    });

    it('rejects a target account belonging to ANOTHER tenant, even when this portal provisioned it', async () => {
      accountLoader.loadById.mockResolvedValue({
        id: ATTACKER_ACCOUNT_ID,
        clientId: OAUTH_CLIENT_ID,
        tenants: [{ id: ATTACKER_TENANT_ID }],
        user: { id: USER_ID },
      });
      const previous = buildContact({ isUser: true, accountId: ATTACKER_ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: true };

      await expect(
        service.syncAccountForPartnerContactUpdate(
          payload,
          previous as any,
          'attacker-chosen-password',
          currentAccount,
          txOptions,
        ),
      ).rejects.toThrow(ConflictException);

      expect(accountProvisioner.syncAccount).not.toHaveBeenCalled();
    });

    it('rejects when the target account no longer exists — a dangling accountId cannot be proven to belong to this portal', async () => {
      accountLoader.loadById.mockResolvedValue(null);
      const previous = buildContact({ isUser: true, accountId: ATTACKER_ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: true };

      await expect(
        service.syncAccountForPartnerContactUpdate(
          payload,
          previous as any,
          'attacker-chosen-password',
          currentAccount,
          txOptions,
        ),
      ).rejects.toThrow(ConflictException);

      expect(accountProvisioner.syncAccount).not.toHaveBeenCalled();
    });

    it('synchronises an account this portal provisioned under the contact tenant, reading the provenance from the STORED account', async () => {
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: true, email: 'grace@example.com' };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        'newpass123',
        currentAccount,
        txOptions,
      );

      expect(accountLoader.loadById).toHaveBeenCalledWith(ACCOUNT_ID);
      expect(accountProvisioner.syncAccount).toHaveBeenCalledTimes(1);
    });

    it('false→true: provisions a brand-new account with no provenance rejection — there is no pre-existing account to write to', async () => {
      accountProvisioner.provision.mockResolvedValue({ id: ACCOUNT_ID });
      // A foreign account is what the loader WOULD return; the new-account branch must never ask.
      accountLoader.loadById.mockResolvedValue({
        id: ATTACKER_ACCOUNT_ID,
        clientId: FOREIGN_CLIENT_ID,
        tenants: [{ id: ATTACKER_TENANT_ID }],
        user: { id: USER_ID },
      });
      const previous = buildContact({ isUser: false, accountId: null });
      const payload: any = { id: CONTACT_ID, isUser: true };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        'newpass',
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.provision).toHaveBeenCalledTimes(1);
      expect(payload.accountId).toBe(ACCOUNT_ID);
    });

    it('true→true: does NOT pass tenantId to syncAccount when the partner did not change', async () => {
      const previous = buildContact({
        isUser: true,
        accountId: ACCOUNT_ID,
        email: 'old@example.com',
      });
      const payload: any = { id: CONTACT_ID, isUser: true, email: 'new@example.com' };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        undefined,
        currentAccount,
        txOptions,
      );

      const [, attrs] = accountProvisioner.syncAccount.mock.calls[0];
      expect(attrs.tenantId).toBeUndefined();
    });
  });

  describe('deprovisionAccountForPartnerContactDelete', () => {
    it('deprovisions (user before account) when the contact has a BPP-provisioned account', async () => {
      const callOrder: string[] = [];
      accountLoader.loadById.mockImplementation(async () => {
        callOrder.push('loadUser');
        return { id: ACCOUNT_ID, clientId: OAUTH_CLIENT_ID, user: { id: USER_ID } };
      });
      accountProvisioner.deprovision.mockImplementation(async () => {
        callOrder.push('deprovisionAccount');
      });
      const contact = buildContact({ accountId: ACCOUNT_ID });

      await service.deprovisionAccountForPartnerContactDelete(contact as any, txOptions);

      expect(callOrder).toEqual(['loadUser', 'deprovisionAccount']);
      expect(accountProvisioner.deprovision).toHaveBeenCalledWith(
        ACCOUNT_ID,
        USER_ID,
        txOptions,
        BPP_MANAGED_BY,
      );
    });

    it('does nothing when the contact has no account', async () => {
      const contact = buildContact({ accountId: null });

      await service.deprovisionAccountForPartnerContactDelete(contact as any, txOptions);

      expect(accountProvisioner.deprovision).not.toHaveBeenCalled();
      expect(accountLoader.loadById).not.toHaveBeenCalled();
    });

    // ── security: F1 — account provenance ("ownership") check ──────────────

    it('(F1) refuses to deprovision when the loaded account clientId does NOT match businessPartnerPortal.iamProvisioning.oAuthClientId — would delete a foreign account otherwise', async () => {
      accountLoader.loadById.mockResolvedValue({
        id: ATTACKER_ACCOUNT_ID,
        clientId: FOREIGN_CLIENT_ID,
        user: { id: 'foreign-user-id' },
      });
      const contact = buildContact({ accountId: ATTACKER_ACCOUNT_ID });

      await service.deprovisionAccountForPartnerContactDelete(contact as any, txOptions);

      expect(accountProvisioner.deprovision).not.toHaveBeenCalled();
    });

    it('(F1) skips quietly when the account no longer exists (loadById returns null) — no throw, no deprovision', async () => {
      accountLoader.loadById.mockResolvedValue(null);
      const contact = buildContact({ accountId: ACCOUNT_ID });

      await expect(
        service.deprovisionAccountForPartnerContactDelete(contact as any, txOptions),
      ).resolves.toBeUndefined();

      expect(accountProvisioner.deprovision).not.toHaveBeenCalled();
    });
  });

  // ── partner-contact: isPrincipal uniqueness (D7) ──────────────────────────

  describe('assertPrincipalUniqueness', () => {
    it('does nothing when isPrincipal is falsy (no query at all)', async () => {
      await service.assertPrincipalUniqueness(PARTNER_ID, false, CONTACT_ID, txOptions);

      expect(getPartnerContactsService.main).not.toHaveBeenCalled();
    });

    it('throws ConflictException when another contact of the same partner is already principal', async () => {
      getPartnerContactsService.main.mockResolvedValue([buildContact({ id: 'other-contact' })]);

      await expect(
        service.assertPrincipalUniqueness(PARTNER_ID, true, CONTACT_ID, txOptions),
      ).rejects.toThrow(ConflictException);
    });

    it('excludes the current contact id from the conflict check (editing an existing principal is not a conflict with itself)', async () => {
      getPartnerContactsService.main.mockResolvedValue([]);

      await service.assertPrincipalUniqueness(PARTNER_ID, true, CONTACT_ID, txOptions);

      const [queryStatement] = getPartnerContactsService.main.mock.calls[0];
      expect(queryStatement).toEqual({
        where: {
          and: [
            { businessPartnerId: { eq: PARTNER_ID } },
            { isPrincipal: { eq: true } },
            { id: { ne: CONTACT_ID } },
          ],
        },
      });
    });

    it('does not throw when no conflicting principal exists', async () => {
      getPartnerContactsService.main.mockResolvedValue([]);

      await expect(
        service.assertPrincipalUniqueness(PARTNER_ID, true, undefined, txOptions),
      ).resolves.toBeUndefined();
    });
  });

  // ── security: F3 — transient password never reaches a persisted payload ──

  describe('stripPasswordFromPartnerContactPayload (F3)', () => {
    it('strips password from the returned payload — would fail if password reached the persisted payload', () => {
      const payload: any = {
        id: CONTACT_ID,
        password: 'hunter2',
        firstName: 'Ada',
      };

      const result = service.stripPasswordFromPartnerContactPayload(payload);

      expect(result).not.toHaveProperty('password');
    });

    it('retains all other fields unchanged, including accountId/tenantId already forced by the caller', () => {
      const payload: any = {
        id: CONTACT_ID,
        password: 'hunter2',
        tenantId: TENANT_ID,
        accountId: ACCOUNT_ID,
        firstName: 'Ada',
      };

      const result = service.stripPasswordFromPartnerContactPayload(payload);

      expect(result).toEqual({
        id: CONTACT_ID,
        tenantId: TENANT_ID,
        accountId: ACCOUNT_ID,
        firstName: 'Ada',
      });
    });
  });
});
