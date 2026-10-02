// Default expiration window for a shared access signature, in MILLISECONDS. Only
// the window production code reads is kept; other windows are passed by callers
// as plain millisecond numbers. The unused `SharedAccessSignatureAccessType` of
// the legacy BC is intentionally not migrated.
export const STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION = {
  THIRTY_SECONDS: 30 * 1000,
} as const;

// SAS permission flags. Only the permission a read signature grants is kept: the
// Azure implementation signs every SAS with `READ` (Blob SAS `sp=r`).
export const STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_PERMISSION = {
  READ: 'r',
} as const;
