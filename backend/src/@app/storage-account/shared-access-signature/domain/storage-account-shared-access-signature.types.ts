// Expiration windows for a shared access signature, expressed in MILLISECONDS.
// Migrated from the legacy BC. The unused `SharedAccessSignatureAccessType` is
// intentionally not migrated (no consumer needs it).
export const STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION = {
  TEN_SECONDS: 10 * 1000,
  THIRTY_SECONDS: 30 * 1000,
  TEN_MINUTES: 10 * 60 * 1000,
  THREE_DAYS: 3 * 24 * 60 * 60 * 1000,
} as const;

// SAS permission flags. Only the permission a read signature grants is kept: the
// Azure implementation signs every SAS with `READ` (Blob SAS `sp=r`).
export const STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_PERMISSION = {
  READ: 'r',
} as const;
