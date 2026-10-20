import { BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER } from '@bridges/business-partner-portal/purchase-invoice-sending/index.js';
import { Test } from '@nestjs/testing';
import { Iag7PurchaseInvoiceSenderAdapter } from './iag7-purchase-invoice-sender.adapter.js';
import { iag7BtpPurchaseInvoiceSenderBindings } from './iag7-purchase-invoice-sender.bindings.js';

describe('iag7BtpPurchaseInvoiceSenderBindings', () => {
  const ENV = {
    IAG7_BTP_INVOICE_URL: 'https://btp.example.invalid/travel/invoice',
    IAG7_BTP_TOKEN_URL: 'https://auth.example.invalid/oauth/token',
    IAG7_BTP_CLIENT_ID: 'sb-client-id-0000',
    IAG7_BTP_CLIENT_SECRET: 'fictitious-secret-0000',
  };

  afterEach(() => vi.unstubAllEnvs());

  it('binds the send port to the BTP adapter', async () => {
    for (const [name, value] of Object.entries(ENV)) vi.stubEnv(name, value);

    const moduleRef = await Test.createTestingModule({
      providers: [...iag7BtpPurchaseInvoiceSenderBindings],
    }).compile();

    expect(moduleRef.get(BUSINESS_PARTNER_PORTAL_PURCHASE_INVOICE_SENDER)).toBeInstanceOf(
      Iag7PurchaseInvoiceSenderAdapter,
    );
  });

  it('fails the boot naming the missing variable, and no value, when the configuration is incomplete', async () => {
    for (const [name, value] of Object.entries(ENV)) vi.stubEnv(name, value);
    vi.stubEnv('IAG7_BTP_CLIENT_SECRET', '');

    const failure = await Test.createTestingModule({
      providers: [...iag7BtpPurchaseInvoiceSenderBindings],
    })
      .compile()
      .catch((error: unknown) => error as Error);

    expect(failure).toBeInstanceOf(Error);
    expect((failure as Error).message).toContain('IAG7_BTP_CLIENT_SECRET');
    expect((failure as Error).message).not.toContain(ENV.IAG7_BTP_CLIENT_ID);
  });
});
