/**
 * Masks a customer's stored account to its last four characters. `BillerCustomer.iban` is stored
 * UNMASKED (the SEPA remittance needs the full value — see `cliter/biller/customer.aurora.yaml`), so
 * masking is this document's own responsibility, applied on every render (design D8).
 *
 * A customer with no account on file prints no value at all — never a row of asterisks that would
 * imply an account exists.
 */
export function billerMaskIban(iban: string | null | undefined): string {
  if (!iban) return '';
  const visible = iban.slice(-4);
  return `${'*'.repeat(Math.max(iban.length - 4, 0))}${visible}`;
}
