import { BusinessPartnerPortalUpdateBusinessPartnerByIdInput } from '@api/graphql.js';
import {
  BusinessPartnerPortalFindBusinessPartnerByIdService,
  BusinessPartnerPortalUpdateBusinessPartnerByIdService,
} from '@app/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { BusinessPartnerPortalUpdateBusinessPartnerByIdHandler } from './business-partner-portal-update-business-partner-by-id.handler.js';

const BP_ID = 'b1111111-b111-4111-8111-111111111111';
const TENANT_ID = 'a1111111-a111-4111-8111-111111111111';

describe('BusinessPartnerPortalUpdateBusinessPartnerByIdHandler — tinKeys', () => {
  let handler: BusinessPartnerPortalUpdateBusinessPartnerByIdHandler;
  let updateService: { main: Mock };
  let findByIdService: { main: Mock };
  let provisioning: {
    splitBusinessPartnerUpdatePayload: Mock;
    syncTenantForBusinessPartnerUpdate: Mock;
  };
  let db: { transaction: Mock };

  const stored = {
    id: BP_ID,
    tenantId: TENANT_ID,
    tenant: { name: 'Acme', code: 'acme', isActive: true },
    type: ['SUPPLIER'],
    tin: 'B70000013',
    tinKeys: ['B70000013'],
    legalEntityIds: ['ca111111-ca11-4111-8111-111111111111'],
  };

  const update = (payload: Partial<BusinessPartnerPortalUpdateBusinessPartnerByIdInput>) =>
    handler.main({ id: BP_ID, ...payload } as BusinessPartnerPortalUpdateBusinessPartnerByIdInput);
  const persisted = () => updateService.main.mock.calls[0][0];

  beforeEach(async () => {
    updateService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue(stored) };
    // Same behaviour as the real split: the transient `tenant` and the bound `tenantId` leave the payload.
    provisioning = {
      splitBusinessPartnerUpdatePayload: vi.fn(
        ({ tenant, tenantId: _tenantId, ...corePayload }: Record<string, unknown>) => ({
          tenant,
          corePayload,
        }),
      ),
      syncTenantForBusinessPartnerUpdate: vi.fn().mockResolvedValue(undefined),
    };
    db = { transaction: vi.fn((callback: (tx: unknown) => Promise<void>) => callback({})) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalUpdateBusinessPartnerByIdHandler,
        { provide: EventEmitter2, useValue: { emit: vi.fn() } },
        { provide: BusinessPartnerPortalUpdateBusinessPartnerByIdService, useValue: updateService },
        { provide: BusinessPartnerPortalFindBusinessPartnerByIdService, useValue: findByIdService },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: BusinessPartnerPortalIamProvisioningService, useValue: provisioning },
      ],
    }).compile();

    handler = module.get(BusinessPartnerPortalUpdateBusinessPartnerByIdHandler);
  });

  it('recomputes the keys from the tin of the payload', async () => {
    await update({ tin: 'ES-B99999999' });

    expect(persisted()).toMatchObject({
      id: BP_ID,
      tin: 'ES-B99999999',
      tinKeys: ['ESB99999999', 'B99999999'],
    });
  });

  it('stores NULL keys when the tin is set to NULL', async () => {
    await update({ tin: null });

    expect(persisted()).toMatchObject({ tin: null, tinKeys: null });
  });

  it('recomputes the keys from the STORED tin when the payload carries none (heals a row without keys)', async () => {
    findByIdService.main.mockResolvedValue({ ...stored, tinKeys: null });

    await update({ email: 'ops@example.com' });

    expect(persisted()).toMatchObject({ email: 'ops@example.com', tinKeys: ['B70000013'] });
  });

  it('does not rewrite keys that are already right', async () => {
    await update({ email: 'ops@example.com' });

    expect(persisted()).not.toHaveProperty('tinKeys');
  });

  it('rejects a payload that carries tinKeys: the client value never reaches the service', async () => {
    await expect(update({ tin: 'B70000013', tinKeys: ['FORGED'] } as never)).rejects.toMatchObject({
      response: { message: expect.arrayContaining([expect.stringContaining('tinKeys')]) },
    });
    expect(updateService.main).not.toHaveBeenCalled();
  });

  it('keeps the IAM tenant sync inside the same transaction', async () => {
    await update({ tin: 'B99999999', tenant: { id: TENANT_ID, name: 'Renamed' } } as never);

    expect(provisioning.syncTenantForBusinessPartnerUpdate).toHaveBeenCalledTimes(1);
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(persisted().tinKeys).toEqual(['B99999999']);
  });
});
