const AMOUNT_FORMATTER = new Intl.NumberFormat('es-ES', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  useGrouping: true,
});

/**
 * Prints a monetary amount in the document's own fixed format — dot thousands separator, comma
 * decimal, two decimals, currency symbol after a space — independent of the caller's or the
 * server's locale (spec: "Amounts, dates and times follow the document's own formats").
 *
 * Accepts the decimal STRING the biller repository hands back (this bounded context's own D3:
 * "decimals travel as strings, never as JavaScript numbers"), converting to `number` only for
 * `Intl.NumberFormat`'s own display rounding — never for arithmetic.
 */
export function billerFormatAmount(value: string | number): string {
  const amount = typeof value === 'number' ? value : Number(value);
  return `${AMOUNT_FORMATTER.format(amount)} €`;
}
