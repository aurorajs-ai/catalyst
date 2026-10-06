/**
 * Cross-BC READ/projection port for `storage-account`'s signed-url capability
 * (D4). Turns an unsigned private reference into a signed, time-limited URL
 * string — the ONLY thing a consumer needs. It never returns the supplier's
 * `StorageAccountSharedAccessSignatureService` nor the millisecond expiration
 * windows (`STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION` stays a
 * storage-account concept; a consumer passes a plain number of milliseconds).
 *
 * Physically anchored in supplier territory (`@bridges/storage-account/...`)
 * per the closed decision (D4): this is a GENERAL capability owned by
 * storage-account and consumed by many BCs, not a single-consumer read —
 * mirrors the existing `storageAccountFileManagerBridge` placement.
 *
 * See `.claude/skills/catalyst-cross-bounded-context-ports/SKILL.md`.
 */
export interface IStorageAccountSignedUrl {
  // `expiration` is a duration in MILLISECONDS (see
  // `STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION` on the supplier side — consumers pass a
  // plain number, never the const map itself).
  signReadUrl(url: string, expiration: number): string;
}
