import { BillerCustomer } from '@api/graphql';

import { billerMaskIban } from './biller-mask-iban.function';

export interface BillerCustomerBlockData {
  customerId: string;
  holder: string;
  taxId: string;
  addressLine1: string;
  addressLine2: string;
  maskedAccount: string;
  mailingLines: [string, string, string];
}

/**
 * The "Datos del cliente" block of PRD 4b.2, plus the mailing window repeated beside it: the
 * customer's own unique id, and the holder/address printed again on three lines.
 */
export function billerBuildCustomerBlock(customer: BillerCustomer): BillerCustomerBlockData {
  const holder = `${customer.name} ${customer.surname}`.trim();
  const addressLine1 = customer.address ?? '';
  const addressLine2 = [customer.postalCode, customer.city].filter(Boolean).join(' - ');

  return {
    customerId: customer.id,
    holder,
    taxId: customer.taxId ?? '',
    addressLine1,
    addressLine2,
    maskedAccount: billerMaskIban(customer.iban),
    mailingLines: [holder, addressLine1, addressLine2],
  };
}
