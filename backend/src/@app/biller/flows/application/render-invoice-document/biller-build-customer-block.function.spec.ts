import { BillerCustomer } from '@api/graphql';

import { billerBuildCustomerBlock } from './biller-build-customer-block.function';

function buildCustomer(overrides: Partial<BillerCustomer> = {}): BillerCustomer {
  return {
    id: '9bf98f85-9f68-e811-8108-005056b02c00',
    code: 'C-1',
    name: 'Pablo',
    surname: 'Virseda Benito',
    taxId: '51103455P',
    address: 'Playa de Bolnuevo, 38, 1 A A',
    postalCode: '28042',
    city: 'Madrid',
    country: 'ES',
    iban: 'ES1234567890123456007491',
    billingCycleId: 'cycle-1',
    status: 'ACTIVE',
    isBillingFailureSimulated: false,
    ...overrides,
  } as BillerCustomer;
}

describe('billerBuildCustomerBlock', () => {
  it('builds the holder, tax id, two-line address and masked account (PRD 4b.2)', () => {
    const block = billerBuildCustomerBlock(buildCustomer());

    expect(block.customerId).toBe('9bf98f85-9f68-e811-8108-005056b02c00');
    expect(block.holder).toBe('Pablo Virseda Benito');
    expect(block.taxId).toBe('51103455P');
    expect(block.addressLine1).toBe('Playa de Bolnuevo, 38, 1 A A');
    expect(block.addressLine2).toBe('28042 - Madrid');
    expect(block.maskedAccount).toBe('********************7491');
  });

  it('repeats the holder and the address on three lines for the mailing window', () => {
    const block = billerBuildCustomerBlock(buildCustomer());

    expect(block.mailingLines).toEqual([
      'Pablo Virseda Benito',
      'Playa de Bolnuevo, 38, 1 A A',
      '28042 - Madrid',
    ]);
  });

  it('prints no account value for a customer with none on file', () => {
    const block = billerBuildCustomerBlock(buildCustomer({ iban: null }));

    expect(block.maskedAccount).toBe('');
  });
});
