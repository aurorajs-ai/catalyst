# Spec Delta

## REMOVED Requirements

### Requirement: IAG7 archives a purchase invoice through the linked file storage

**Reason**: It describes the IAG7 archiver adapter, which leaves catalyst. The product binds the empty archiver, which declares the archive disabled.

**Migration**: The requirement is owned by the IAG7 repository, which holds the adapter. The legal entity keeps `archiveFileStorageId` ("A legal entity references the file storage it archives to").

### Requirement: A legal entity without a file storage fails as incomplete configuration

**Reason**: Reading the linked file storage, failing when it is null and translating the writer-port codes are done by the IAG7 archiver adapter, which leaves catalyst. The portal side of a failed archive (`SENT` with `ARCHIVE_FAILED`, the `INCOMPLETE_LEGAL_ENTITY_CONFIGURATION` notice) stays specified by BR-BPP-PURCHASE-INVOICE-HEADER-058 and by "A failed archive leaves the invoice in SENT with ARCHIVE_FAILED" in `business-partner-portal-purchase-invoice-sending`.

**Migration**: The adapter behavior is owned by the IAG7 repository.

### Requirement: The legal entity archive connection test delegates to the file storage test

**Reason**: Testing the linked file storage through the tools write port is done by the IAG7 archiver adapter, which leaves catalyst. The portal calls the archiver port's connection test and re-enqueues the `SENT` invoices on success, as BR-BPP-PURCHASE-INVOICE-HEADER-058 (case 8) defines.

**Migration**: The adapter behavior is owned by the IAG7 repository.
