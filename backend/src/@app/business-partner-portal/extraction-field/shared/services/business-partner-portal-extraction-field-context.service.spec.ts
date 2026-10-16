import { BusinessPartnerPortalExtractionFieldScopeEnum } from '@api/graphql.js';
import { BusinessPartnerPortalGetExtractionFieldsHandler } from '@app/business-partner-portal/extraction-field/index.js';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalExtractionFieldContextService } from './business-partner-portal-extraction-field-context.service.js';

async function build(rows: { code: string; context: string | null }[]) {
  const get = { main: vi.fn().mockResolvedValue(rows) };
  const moduleRef = await Test.createTestingModule({
    providers: [
      BusinessPartnerPortalExtractionFieldContextService,
      { provide: BusinessPartnerPortalGetExtractionFieldsHandler, useValue: get },
    ],
  }).compile();

  return { service: moduleRef.get(BusinessPartnerPortalExtractionFieldContextService), get };
}

describe('BusinessPartnerPortalExtractionFieldContextService', () => {
  it('queries by scope and by the requested codes in ONE read', async () => {
    const { service, get } = await build([]);

    await service.main(BusinessPartnerPortalExtractionFieldScopeEnum.LINE, ['quantity', 'batch']);

    expect(get.main).toHaveBeenCalledTimes(1);
    expect(get.main).toHaveBeenCalledWith({
      where: { scope: { eq: 'LINE' }, code: { in: ['quantity', 'batch'] } },
    });
  });

  it('maps each found code to its context, a null context unchanged', async () => {
    const { service } = await build([
      { code: 'supplierTin', context: 'Printed under the supplier name' },
      { code: 'dueDate', context: null },
    ]);

    const result = await service.main(BusinessPartnerPortalExtractionFieldScopeEnum.HEADER, [
      'supplierTin',
      'dueDate',
    ]);

    expect(result).toEqual(
      new Map([
        ['supplierTin', 'Printed under the supplier name'],
        ['dueDate', null],
      ]),
    );
  });

  it('leaves a code with no row out of the map', async () => {
    const { service } = await build([{ code: 'supplierTin', context: 'x' }]);

    const result = await service.main(BusinessPartnerPortalExtractionFieldScopeEnum.HEADER, [
      'supplierTin',
      'unknownCode',
    ]);

    expect(result.has('unknownCode')).toBe(false);
    expect(result.size).toBe(1);
  });

  it('returns an empty map without querying when no code is requested', async () => {
    const { service, get } = await build([{ code: 'supplierTin', context: 'x' }]);

    const result = await service.main(BusinessPartnerPortalExtractionFieldScopeEnum.HEADER, []);

    expect(result.size).toBe(0);
    expect(get.main).not.toHaveBeenCalled();
  });
});
