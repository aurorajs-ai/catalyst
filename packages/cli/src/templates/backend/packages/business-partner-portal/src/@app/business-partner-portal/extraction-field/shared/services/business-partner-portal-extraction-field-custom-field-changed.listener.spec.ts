import { EventEmitter2, EventEmitterModule } from '@nestjs/event-emitter';
import { Test, TestingModule } from '@nestjs/testing';
import type { Mock } from 'vitest';

import { BusinessPartnerPortalExtractionFieldCustomFieldChangedListener } from './business-partner-portal-extraction-field-custom-field-changed.listener.js';
import { BusinessPartnerPortalExtractionFieldCustomReconcilerService } from './business-partner-portal-extraction-field-custom-reconciler.service.js';

describe('BusinessPartnerPortalExtractionFieldCustomFieldChangedListener', () => {
  let moduleRef: TestingModule;
  let reconciler: { main: Mock };

  beforeEach(async () => {
    reconciler = { main: vi.fn().mockResolvedValue(undefined) };

    moduleRef = await Test.createTestingModule({
      imports: [EventEmitterModule.forRoot()],
      providers: [
        BusinessPartnerPortalExtractionFieldCustomFieldChangedListener,
        {
          provide: BusinessPartnerPortalExtractionFieldCustomReconcilerService,
          useValue: reconciler,
        },
      ],
    }).compile();
    await moduleRef.init();
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  it.each([
    'tools.customFieldDefinition.created',
    'tools.customFieldDefinition.updated',
    'tools.customFieldDefinition.deleted',
    'tools.customFieldGroup.created',
    'tools.customFieldGroup.updated',
    'tools.customFieldGroup.deleted',
  ])('reconciles once on %s', async (eventName) => {
    await moduleRef.get(EventEmitter2).emitAsync(eventName, { payload: { id: 'any' } });

    expect(reconciler.main).toHaveBeenCalledTimes(1);
  });

  it('does not reconcile on an unrelated event', async () => {
    await moduleRef.get(EventEmitter2).emitAsync('tools.keyValue.updated', { payload: {} });

    expect(reconciler.main).not.toHaveBeenCalled();
  });
});
