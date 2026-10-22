import {
  IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP,
  IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP,
} from '@app/iag7/purchase-invoice/index.js';
import { TOOLS_CUSTOM_FIELD_SEEDER } from '@bridges/tools/custom-field/index.js';
import { Test } from '@nestjs/testing';
import { iag7PurchaseInvoiceCustomFieldBindings } from './iag7-purchase-invoice-custom-field.bindings.js';

describe('iag7PurchaseInvoiceCustomFieldBindings', () => {
  const seeder = { seedGroup: vi.fn().mockResolvedValue(true) };

  beforeEach(() => vi.clearAllMocks());

  it('seeds the header and the line custom field groups once when the application initializes', async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        ...iag7PurchaseInvoiceCustomFieldBindings,
        { provide: TOOLS_CUSTOM_FIELD_SEEDER, useValue: seeder },
      ],
    }).compile();

    await moduleRef.init();

    expect(seeder.seedGroup).toHaveBeenCalledTimes(2);
    expect(seeder.seedGroup).toHaveBeenCalledWith(
      IAG7_PURCHASE_INVOICE_HEADER_CUSTOM_FIELD_GROUP,
      expect.any(Array),
    );
    expect(seeder.seedGroup).toHaveBeenCalledWith(
      IAG7_PURCHASE_INVOICE_LINE_CUSTOM_FIELD_GROUP,
      expect.any(Array),
    );
  });
});
