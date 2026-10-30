import { BusinessPartnerPortalCreateBusinessPartnerInput } from '@api/graphql.js';
import {
  BusinessPartnerPortalCreateBusinessPartnerService,
  BusinessPartnerPortalFindBusinessPartnerByIdService,
} from '@app/business-partner-portal/business-partner/index.js';
import { BusinessPartnerPortalIamProvisioningService } from '@app/business-partner-portal/shared/index.js';
import { DRIZZLE_CONNECTION } from '@aurorajs.dev/core-back';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';
import { BusinessPartnerPortalCreateBusinessPartnerHandler } from './business-partner-portal-create-business-partner.handler.js';

const BP_ID = 'b1111111-b111-4111-8111-111111111111';
const TENANT_ID = 'a1111111-a111-4111-8111-111111111111';
const LEGAL_ENTITY_ID = 'ca111111-ca11-4111-8111-111111111111';

const buildPayload = (
  overrides: Partial<BusinessPartnerPortalCreateBusinessPartnerInput> = {},
): BusinessPartnerPortalCreateBusinessPartnerInput => ({
  id: BP_ID,
  tenantId: TENANT_ID,
  tenant: { id: TENANT_ID, name: 'Test Partner Co', isActive: true },
  type: ['OTHER'],
  externalId: null,
  tin: null,
  email: 'partner@example.com',
  website: null,
  phone: null,
  phoneCountryPrefix: null,
  phoneSanitized: null,
  meta: null,
  legalEntityIds: [LEGAL_ENTITY_ID],
  ...overrides,
});

describe('BusinessPartnerPortalCreateBusinessPartnerHandler — legalEntities validation (T-200)', () => {
  let handler: BusinessPartnerPortalCreateBusinessPartnerHandler;
  let createService: { main: Mock };
  let findByIdService: { main: Mock };
  let eventEmitter: { emit: Mock };
  let provisioning: { provisionTenantForBusinessPartnerCreate: Mock };
  let db: { transaction: Mock };

  beforeEach(async () => {
    createService = { main: vi.fn().mockResolvedValue(undefined) };
    findByIdService = { main: vi.fn().mockResolvedValue({ id: BP_ID }) };
    eventEmitter = { emit: vi.fn() };
    provisioning = {
      provisionTenantForBusinessPartnerCreate: vi.fn().mockResolvedValue(undefined),
    };
    db = { transaction: vi.fn((callback: (tx: unknown) => Promise<void>) => callback({})) };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BusinessPartnerPortalCreateBusinessPartnerHandler,
        { provide: EventEmitter2, useValue: eventEmitter },
        { provide: BusinessPartnerPortalCreateBusinessPartnerService, useValue: createService },
        { provide: BusinessPartnerPortalFindBusinessPartnerByIdService, useValue: findByIdService },
        { provide: DRIZZLE_CONNECTION, useValue: db },
        { provide: BusinessPartnerPortalIamProvisioningService, useValue: provisioning },
      ],
    }).compile();

    handler = module.get<BusinessPartnerPortalCreateBusinessPartnerHandler>(
      BusinessPartnerPortalCreateBusinessPartnerHandler,
    );
  });

  // @rule BR-BPP-001
  // Enforced by @ApplySchema (FieldSchema sibling entry with rules.minLength),
  // which fires on handler.main() inside the TestingModule.
  it('rejects creation when legalEntityIds is an empty array', async () => {
    const payload = buildPayload({ legalEntityIds: [] });

    await expect(handler.main(payload)).rejects.toMatchObject({
      response: {
        message: expect.arrayContaining([
          expect.objectContaining({
            translation: 'business-partner-portal.error.businessPartnerLegalEntitiesRequired',
          }),
        ]),
      },
    });
    expect(createService.main).not.toHaveBeenCalled();
    expect(provisioning.provisionTenantForBusinessPartnerCreate).not.toHaveBeenCalled();
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  // @rule BR-BPP-001
  // `ArrayTypeHandler.validate` (core-back) only reaches `rules.minLength` — and therefore the
  // translated error — once the value passes the `Array.isArray` check. A `nullable: false`
  // column (this one) does NOT short-circuit on `null` the way a nullable column would, so
  // `null` falls into the generic "expected array" rejection instead, as a plain (untranslated)
  // message. Measured against the identical `processIds` precedent
  // (production-planning-create-equipment.handler.spec.ts), which for the same reason only
  // covers the empty-array case, never `null`.
  it('rejects creation when legalEntityIds is null', async () => {
    const payload = buildPayload({
      legalEntityIds: null as unknown as string[],
    });

    await expect(handler.main(payload)).rejects.toMatchObject({
      response: {
        message: expect.arrayContaining([expect.stringContaining('legalEntityIds')]),
      },
    });
    expect(createService.main).not.toHaveBeenCalled();
    expect(provisioning.provisionTenantForBusinessPartnerCreate).not.toHaveBeenCalled();
    expect(eventEmitter.emit).not.toHaveBeenCalled();
  });

  // @rule BR-BPP-001
  it('creates the business partner when legalEntityIds has at least one entry', async () => {
    const payload = buildPayload({ legalEntityIds: [LEGAL_ENTITY_ID] });

    await handler.main(payload);

    expect(provisioning.provisionTenantForBusinessPartnerCreate).toHaveBeenCalled();
    expect(createService.main).toHaveBeenCalled();
    expect(eventEmitter.emit).toHaveBeenCalledWith(
      'businessPartnerPortal.businessPartner.created',
      expect.anything(),
    );
  });
  describe('tinKeys (system-computed from tin)', () => {
    it('stores the keys computed from the tin, inside the transaction, after the tenant provisioning', async () => {
      const sequence: string[] = [];
      provisioning.provisionTenantForBusinessPartnerCreate.mockImplementation(async () => {
        sequence.push('provision');
      });
      createService.main.mockImplementation(async () => {
        sequence.push('create');
      });

      await handler.main(buildPayload({ tin: 'ES-B83910570' }));

      expect(createService.main.mock.calls[0][0].tinKeys).toEqual(['ESB83910570', 'B83910570']);
      expect(sequence).toEqual(['provision', 'create']);
    });

    it('stores NULL, not an empty array, when the tin is NULL or has no letter or digit', async () => {
      await handler.main(buildPayload({ tin: null }));
      await handler.main(buildPayload({ tin: '--' }));

      expect(createService.main.mock.calls[0][0].tinKeys).toBeNull();
      expect(createService.main.mock.calls[1][0].tinKeys).toBeNull();
    });

    it('rejects a payload that carries tinKeys: the client value never reaches the service', async () => {
      const payload = { ...buildPayload({ tin: 'B83910570' }), tinKeys: ['FORGED'] };

      await expect(handler.main(payload)).rejects.toMatchObject({
        response: { message: expect.arrayContaining([expect.stringContaining('tinKeys')]) },
      });
      expect(createService.main).not.toHaveBeenCalled();
    });
  });
});
