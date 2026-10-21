export interface Iag7ArchiveRemotePathInput {
  /** Configured folder of the legal entity archive; empty means the home of the SFTP user. */
  basePath: string;
  /** `YYYY-MM-DD`, as the invoice stores it. */
  invoiceDate: string;
  supplierExternalId: string;
  legalEntityExternalId: string;
  /** The level is left out when the invoice has no payment method. */
  paymentMethodCode: string | null;
  filename: string;
}

export interface Iag7ArchiveFilenameInput {
  supplierInvoiceNumber: string | null;
  invoiceId: string;
  extension: string;
}

const INVOICE_DATE = /^(\d{4})-(\d{2})-\d{2}$/;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/g;
const SEPARATORS = /[\\/]/g;
const DOT_RUNS = /\.{2,}/g;

/**
 * One folder or file name, whatever the data holds: no control character, no separator (a `/` or `\`
 * becomes `_`, so the value stays readable and never adds a level) and no run of dots (so `..` cannot
 * appear). A value that ends up empty or as a single dot becomes `_`: a level is never dropped.
 */
function sanitizeSegment(value: string): string {
  const cleaned = value
    .replace(CONTROL_CHARACTERS, '')
    .replace(SEPARATORS, '_')
    .replace(DOT_RUNS, '_')
    .trim();

  return cleaned === '' || cleaned === '.' ? '_' : cleaned;
}

/**
 * The configured base folder, normalized: repeated slashes collapse, `.` and `..` levels are dropped
 * (a base can never climb out of itself) and the rest is sanitized. It stays absolute when it starts
 * with `/`; an empty base yields no prefix at all.
 */
export function iag7NormalizeArchiveBasePath(basePath: string): string {
  const trimmed = basePath.trim();
  const levels = trimmed
    .split('/')
    .map((level) => level.trim())
    .filter((level) => level !== '' && level !== '.' && level !== '..')
    .map(sanitizeSegment);

  if (levels.length === 0) return trimmed.startsWith('/') ? '/' : '';

  return `${trimmed.startsWith('/') ? '/' : ''}${levels.join('/')}`;
}

/**
 * `base/YYYY/MM/supplier/legalEntity[/paymentMethod]/filename` (PRD IAG7 F15). Year and month come
 * from the date string as written: a `Date` conversion could shift the day with the time zone. Every
 * value that comes from the data is sanitized as ONE level, so no value can add, remove or climb a
 * level (path traversal is impossible).
 */
export function iag7BuildArchiveRemotePath({
  basePath,
  invoiceDate,
  supplierExternalId,
  legalEntityExternalId,
  paymentMethodCode,
  filename,
}: Iag7ArchiveRemotePathInput): string {
  const date = INVOICE_DATE.exec(invoiceDate);
  if (!date) {
    throw new Error(
      'The invoice date is not a YYYY-MM-DD date, so the archive path cannot be built',
    );
  }

  const [, year, month] = date;
  const paymentMethod = paymentMethodCode?.trim();
  const levels = [
    year!,
    month!,
    sanitizeSegment(supplierExternalId),
    sanitizeSegment(legalEntityExternalId),
    ...(paymentMethod ? [sanitizeSegment(paymentMethod)] : []),
    sanitizeSegment(filename),
  ];
  const base = iag7NormalizeArchiveBasePath(basePath);

  if (base === '') return levels.join('/');

  return `${base.endsWith('/') ? base : `${base}/`}${levels.join('/')}`;
}

/**
 * `<supplier invoice number>_<invoice id>.<extension>`, or `<invoice id>.<extension>` when the
 * supplier invoice number is missing. The invoice id is always part of the name: two invoices of a
 * supplier with the same number (a duplicate, a rectification) never overwrite each other, and a
 * retry of the same invoice overwrites its own file, so the upload is idempotent.
 */
export function iag7BuildArchiveFilename({
  supplierInvoiceNumber,
  invoiceId,
  extension,
}: Iag7ArchiveFilenameInput): string {
  const number = supplierInvoiceNumber?.trim();
  const stem = number
    ? `${sanitizeSegment(number)}_${sanitizeSegment(invoiceId)}`
    : sanitizeSegment(invoiceId);
  const suffix = extension.replace(/[^A-Za-z0-9]/g, '') || 'bin';

  return `${stem}.${suffix}`;
}
