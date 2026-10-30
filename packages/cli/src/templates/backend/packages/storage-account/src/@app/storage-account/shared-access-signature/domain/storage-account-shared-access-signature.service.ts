// Abstract shared-access-signature contract. Injected by this class as its own
// DI token (`{ provide: StorageAccountSharedAccessSignatureService, useClass:
// <Local|Azure> }`). `generateReadSharedAccessSignature` returns a URL granting
// time-limited READ access; `expiration` is a duration in MILLISECONDS
// (see `STORAGE_ACCOUNT_SHARED_ACCESS_SIGNATURE_EXPIRATION`).
export abstract class StorageAccountSharedAccessSignatureService {
  abstract generateReadSharedAccessSignature(url: string, expiration: number): string;
}
