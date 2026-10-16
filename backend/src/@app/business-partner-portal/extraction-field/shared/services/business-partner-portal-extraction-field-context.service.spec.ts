import {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetExtractionFieldsHandler } from '@app/business-partner-portal/extraction-field/index.js';
import { Test } from '@nestjs/testing';

import { BusinessPartnerPortalExtractionFieldContextService } from './business-partner-portal-extraction-field-context.service.js';

const FIXED = BusinessPartnerPortalExtractionFieldOriginEnum.FIXED;
const CUSTOM = BusinessPartnerPortalExtractionFieldOriginEnum.CUSTOM;

interface StoredRow {
  scope?: string;
  origin?: string;
  code: string;
  context: string | null;
}

/** The fake `get` honours the `scope` / `origin` equality filters of the query it receives. */
async function build(rows: StoredRow[]) {
  const get = {
    main: vi.fn(async (query: { where: { scope?: { eq: string }; origin?: { eq: string } } }) =>
      rows.filter(
        (row) =>
          (row.scope === undefined || row.scope === query.where.scope?.eq) &&
          (row.origin === undefined || row.origin === query.where.origin?.eq),
      ),
    ),
  };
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

    await service.main(BusinessPartnerPortalExtractionFieldScopeEnum.LINE, FIXED, [
      'quantity',
      'batch',
    ]);

    expect(get.main).toHaveBeenCalledTimes(1);
    expect(get.main).toHaveBeenCalledWith({
      where: {
        scope: { eq: 'LINE' },
        origin: { eq: 'FIXED' },
        code: { in: ['quantity', 'batch'] },
      },
    });
  });

  it('maps each found code to its context, a null context unchanged', async () => {
    const { service } = await build([
      { code: 'supplierTin', context: 'Printed under the supplier name' },
      { code: 'dueDate', context: null },
    ]);

    const result = await service.main(BusinessPartnerPortalExtractionFieldScopeEnum.HEADER, FIXED, [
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

    const result = await service.main(BusinessPartnerPortalExtractionFieldScopeEnum.HEADER, FIXED, [
      'supplierTin',
      'unknownCode',
    ]);

    expect(result.has('unknownCode')).toBe(false);
    expect(result.size).toBe(1);
  });

  it('returns an empty map without querying when no code is requested', async () => {
    const { service, get } = await build([{ code: 'supplierTin', context: 'x' }]);

    const result = await service.main(
      BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      FIXED,
      [],
    );

    expect(result.size).toBe(0);
    expect(get.main).not.toHaveBeenCalled();
  });

  it('returns only the context of the requested origin when a FIXED and a CUSTOM row share a code', async () => {
    const { service } = await build([
      { scope: 'HEADER', origin: 'FIXED', code: 'invoiceDate', context: 'fixed context' },
      { scope: 'HEADER', origin: 'CUSTOM', code: 'invoiceDate', context: 'custom context' },
    ]);

    const custom = await service.main(
      BusinessPartnerPortalExtractionFieldScopeEnum.HEADER,
      CUSTOM,
      ['invoiceDate'],
    );
    const fixed = await service.main(BusinessPartnerPortalExtractionFieldScopeEnum.HEADER, FIXED, [
      'invoiceDate',
    ]);

    expect(custom).toEqual(new Map([['invoiceDate', 'custom context']]));
    expect(fixed).toEqual(new Map([['invoiceDate', 'fixed context']]));
  });
});
