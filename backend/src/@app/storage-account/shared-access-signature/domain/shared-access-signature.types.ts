// Expiration windows for a shared access signature, expressed in MILLISECONDS.
// Migrated verbatim from the legacy BC. The unused `SharedAccessSignatureAccessType`
// enum is intentionally not migrated (no consumer needs it).
export enum SharedAccessSignatureExpiration {
  TEN_SECONDS = 10 * 1000,
  THIRTY_SECONDS = 30 * 1000,
  TEN_MINUTES = 10 * 60 * 1000,
  THREE_DAYS = 3 * 24 * 60 * 60 * 1000,
}

// SAS permission flags. Only the values the Azure SAS implementation actually
// consumes are relevant today; the full set is migrated for faithfulness with
// the legacy contract. The Azure impl uses `READ` (Blob SAS `sp=r`).
export enum SharedAccessSignaturePermissions {
  READ = 'r',
  WRITE = 'w',
  CREATE = 'c',
  DELETE = 'd',
  LIST = 'l',
  ADD = 'a',
  UPDATE = 'u',
  PROCESS = 'p',
  READ_WRITE = 'rw',
  CREATE_WRITE = 'cw',
}
