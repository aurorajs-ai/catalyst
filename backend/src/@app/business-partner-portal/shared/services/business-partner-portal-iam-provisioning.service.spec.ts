// TDD — RED phase for BusinessPartnerPortalIamProvisioningService (tasks 2.1/2.3)
//
// Mocks ALL ports (IIamTenantWriter, IIamAccountProvisioner, IToolsKeyValueConfig,
// IAccountLoader) plus the intra-BC BusinessPartnerPortalGetPartnerContactsService.
// NO database — every assertion is against a mocked call.
//
// Covers design D4 (tenant branch: create/update/delete of business-partner) and
// D5/D6/D7 (contact branch: account lifecycle by isUser diff + isPrincipal
// uniqueness). See openspec/changes/add-bpp-iam-provisioning/design.md.

jest.mock('@api/graphql', () => ({
  IamAccountTypeEnum: { USER: 'USER', SERVICE: 'SERVICE' },
}));

import { IamAccountTypeEnum } from '@api/graphql';
import { IAM_ACCOUNT_PROVISIONER } from '@bridges/iam/account';
import { IAM_TENANT_WRITER } from '@bridges/iam/tenant';
import { TOOLS_KEY_VALUE_CONFIG } from '@bridges/tools/key-value';
import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { BusinessPartnerPortalIamProvisioningService } from './business-partner-portal-iam-provisioning.service';
// Deep import (NOT the '@aurora/modules' barrel): the barrel transitively loads the
// authentication module's jwks-rsa/jose ESM chain, which ts-jest cannot parse.
import { BusinessPartnerPortalGetPartnerContactsService } from '@app/business-partner-portal/partner-contact';
import { ACCOUNT_LOADER } from '@aurora/modules/authentication/domain/ports';

// ─── Test data ───────────────────────────────────────────────────────────────

const PARTNER_ID = 'partner-uuid-1111';
const TENANT_ID = 'tenant-uuid-2222';
const PARENT_TENANT_ID = 'tenant-uuid-parent';
const CONTACT_ROLE_ID = 'role-uuid-contact';
const OAUTH_CLIENT_ID = 'client-uuid-bpp';
const CONTACT_ID = 'contact-uuid-3333';
const ACCOUNT_ID = 'account-uuid-4444';
const USER_ID = 'user-uuid-5555';

const FAKE_TX = Symbol('tx') as any;
const txOptions = { transaction: FAKE_TX, auditing: null };

const currentAccount = { id: 'caller-uuid', dPermissions: { all: ['sudo'] } } as any;

const buildContact = (overrides: Record<string, unknown> = {}) => ({
  id: CONTACT_ID,
  businessPartnerId: PARTNER_ID,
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

  const tenantWriter = { create: jest.fn(), update: jest.fn(), deleteById: jest.fn() };
  const accountProvisioner = { provision: jest.fn(), deprovision: jest.fn() };
  const keyValueConfig = { getKeyValue: jest.fn(), setKeyValue: jest.fn() };
  const accountLoader = { loadById: jest.fn() };
  const getPartnerContactsService = { main: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();

    keyValueConfig.getKeyValue.mockImplementation((key: string) => {
      const values: Record<string, string> = {
        BUSINESS_PARTNER_PORTAL_PARENT_TENANT_ID: PARENT_TENANT_ID,
        BUSINESS_PARTNER_PORTAL_CONTACT_ROLE_ID: CONTACT_ROLE_ID,
        BUSINESS_PARTNER_PORTAL_OAUTH_CLIENT_ID: OAUTH_CLIENT_ID,
      };
      return Promise.resolve(values[key] ?? null);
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
        'BUSINESS_PARTNER_PORTAL_PARENT_TENANT_ID',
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
        return { id: ACCOUNT_ID, user: { id: USER_ID } };
      });
      accountProvisioner.deprovision.mockImplementation(async () => {
        callOrder.push('deprovisionAccount');
      });
      tenantWriter.deleteById.mockImplementation(async () => {
        callOrder.push('deleteTenant');
      });

      await service.deprovisionForBusinessPartnerDelete(PARTNER_ID, TENANT_ID, txOptions);

      // Scoped query — only this partner's contacts.
      const [queryStatement, , handlerMeta] = getPartnerContactsService.main.mock.calls[0];
      expect(queryStatement).toEqual({ where: { businessPartnerId: { eq: PARTNER_ID } } });
      expect(handlerMeta).toEqual({ repositoryOptions: txOptions });

      // Only the contact WITH an account is deprovisioned.
      expect(accountProvisioner.deprovision).toHaveBeenCalledTimes(1);
      expect(accountProvisioner.deprovision).toHaveBeenCalledWith(ACCOUNT_ID, USER_ID, txOptions);

      // Tenant delete happens AFTER account deprovision — would fail if reordered.
      expect(callOrder).toEqual(['loadUser', 'deprovisionAccount', 'deleteTenant']);
      expect(tenantWriter.deleteById).toHaveBeenCalledWith(TENANT_ID, txOptions);
    });

    it('deletes the tenant even when no contact has an account (no deprovision calls)', async () => {
      getPartnerContactsService.main.mockResolvedValue([buildContact({ accountId: null })]);
      tenantWriter.deleteById.mockResolvedValue(undefined);

      await service.deprovisionForBusinessPartnerDelete(PARTNER_ID, TENANT_ID, txOptions);

      expect(accountProvisioner.deprovision).not.toHaveBeenCalled();
      expect(tenantWriter.deleteById).toHaveBeenCalledWith(TENANT_ID, txOptions);
    });
  });

  // ── partner-contact: account lifecycle (D5/D6) ────────────────────────────

  describe('provisionAccountForPartnerContactCreate', () => {
    it('does NOT provision when isUser is false (no port calls at all)', async () => {
      const payload: any = buildContact({ isUser: false });

      await service.provisionAccountForPartnerContactCreate(
        payload,
        TENANT_ID,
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
          TENANT_ID,
          undefined,
          currentAccount,
          txOptions,
        ),
      ).rejects.toThrow(BadRequestException);

      expect(accountProvisioner.provision).not.toHaveBeenCalled();
    });

    it('provisions IamAccount+IamUser with roleIds/clientId/tenantIds resolved from key-values, and sets payload.accountId', async () => {
      accountProvisioner.provision.mockResolvedValue({ id: ACCOUNT_ID });
      const payload: any = buildContact({ isUser: true });

      await service.provisionAccountForPartnerContactCreate(
        payload,
        TENANT_ID,
        'hunter2',
        currentAccount,
        txOptions,
      );

      expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(
        'BUSINESS_PARTNER_PORTAL_CONTACT_ROLE_ID',
      );
      expect(keyValueConfig.getKeyValue).toHaveBeenCalledWith(
        'BUSINESS_PARTNER_PORTAL_OAUTH_CLIENT_ID',
      );

      expect(accountProvisioner.provision).toHaveBeenCalledTimes(1);
      const [input, calledCurrentAccount, calledOptions] =
        accountProvisioner.provision.mock.calls[0];
      expect(input).toMatchObject({
        type: IamAccountTypeEnum.USER,
        isActive: true,
        clientId: OAUTH_CLIENT_ID,
        roleIds: [CONTACT_ROLE_ID],
        tenantIds: [TENANT_ID],
        user: expect.objectContaining({ password: 'hunter2', name: 'Ada', surname: 'Lovelace' }),
      });
      expect(calledCurrentAccount).toBe(currentAccount);
      expect(calledOptions).toBe(txOptions);

      expect(payload.accountId).toBe(ACCOUNT_ID);
    });
  });

  describe('syncAccountForPartnerContactUpdate', () => {
    it('false→true: provisions a new account when isUser turns on and requires a password', async () => {
      accountProvisioner.provision.mockResolvedValue({ id: ACCOUNT_ID });
      const previous = buildContact({ isUser: false, accountId: null });
      const payload: any = { id: CONTACT_ID, isUser: true };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        TENANT_ID,
        'newpass',
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.provision).toHaveBeenCalledTimes(1);
      expect(payload.accountId).toBe(ACCOUNT_ID);
    });

    it('true→false: deprovisions the existing account (user before account) and clears payload.accountId', async () => {
      const callOrder: string[] = [];
      accountLoader.loadById.mockImplementation(async () => {
        callOrder.push('loadUser');
        return { id: ACCOUNT_ID, user: { id: USER_ID } };
      });
      accountProvisioner.deprovision.mockImplementation(async () => {
        callOrder.push('deprovisionAccount');
      });
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: false };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        TENANT_ID,
        undefined,
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.provision).not.toHaveBeenCalled();
      expect(accountProvisioner.deprovision).toHaveBeenCalledWith(ACCOUNT_ID, USER_ID, txOptions);
      expect(callOrder).toEqual(['loadUser', 'deprovisionAccount']);
      expect(payload.accountId).toBeNull();
    });

    it('true→true: does NOT provision nor deprovision (no duplicate account, per D6)', async () => {
      const previous = buildContact({ isUser: true, accountId: ACCOUNT_ID });
      const payload: any = { id: CONTACT_ID, isUser: true };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        TENANT_ID,
        undefined,
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.provision).not.toHaveBeenCalled();
      expect(accountProvisioner.deprovision).not.toHaveBeenCalled();
    });

    it('false→false: does nothing', async () => {
      const previous = buildContact({ isUser: false, accountId: null });
      const payload: any = { id: CONTACT_ID, isUser: false };

      await service.syncAccountForPartnerContactUpdate(
        payload,
        previous as any,
        TENANT_ID,
        undefined,
        currentAccount,
        txOptions,
      );

      expect(accountProvisioner.provision).not.toHaveBeenCalled();
      expect(accountProvisioner.deprovision).not.toHaveBeenCalled();
    });
  });

  describe('deprovisionAccountForPartnerContactDelete', () => {
    it('deprovisions (user before account) when the contact has an account', async () => {
      const callOrder: string[] = [];
      accountLoader.loadById.mockImplementation(async () => {
        callOrder.push('loadUser');
        return { id: ACCOUNT_ID, user: { id: USER_ID } };
      });
      accountProvisioner.deprovision.mockImplementation(async () => {
        callOrder.push('deprovisionAccount');
      });
      const contact = buildContact({ accountId: ACCOUNT_ID });

      await service.deprovisionAccountForPartnerContactDelete(contact as any, txOptions);

      expect(callOrder).toEqual(['loadUser', 'deprovisionAccount']);
      expect(accountProvisioner.deprovision).toHaveBeenCalledWith(ACCOUNT_ID, USER_ID, txOptions);
    });

    it('does nothing when the contact has no account', async () => {
      const contact = buildContact({ accountId: null });

      await service.deprovisionAccountForPartnerContactDelete(contact as any, txOptions);

      expect(accountProvisioner.deprovision).not.toHaveBeenCalled();
      expect(accountLoader.loadById).not.toHaveBeenCalled();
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
});
