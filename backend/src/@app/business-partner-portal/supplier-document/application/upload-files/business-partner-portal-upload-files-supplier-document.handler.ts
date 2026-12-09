/**
 * @aurora-catalyst-generated
 * @source blueprint/business-partner-portal/supplier-document.module.yaml
 */
import {
  BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalSupplierDocumentDocumentTypeEnum,
  BusinessPartnerPortalSupplierDocumentReceptionChannelEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import { BusinessPartnerPortalSupplierDocumentReceptionService } from '@app/business-partner-portal/supplier-document/shared/index.js';
import { ApplySchema, HandlerMeta } from '@aurorajs.dev/core-back';
import {
  IStorageAccountFileManager,
  STORAGE_ACCOUNT_FILE_MANAGER,
  STORAGE_ACCOUNT_VISIBILITY,
  StorageAccountFileManagerFileUploadedInput,
} from '@bridges/storage-account/file-manager/index.js';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';

// #region customizations
/**
 * Hand-authored payload for this additionalApis flow (Phase 1 refinement,
 * catalyst-handler-composer additional-apis-workflow): the CLI's generic
 * `<Bc>Update<Mod>ByIdInput` scaffold has no `Upload` slot, so this handler
 * declares its own shape instead. `files` is ALREADY resolved to a stream by
 * the resolver's ACL mapping (mirrors storageAccountMapResolverFilesWithStream)
 * before `main()` runs — this handler never touches the raw GraphQL `Upload`
 * scalar, only the domain `StorageAccountFileManagerFileUploadedInput` shape.
 *
 * `file` is a SINGLE jsonb column on the aggregate — one physical file per
 * supplier-document (see the YAML description: "Each record represents a
 * document"). The storage port's `uploadFiles` is plural, so `files` accepts
 * an array to match its contract, but exactly one entry is expected per call
 * (guarded in `main()` below).
 */
export interface BusinessPartnerPortalUploadFilesSupplierDocumentPayload {
  id: string;
  /**
   * The receiving company ("sociedad"). The back-office upload carries no supplier or tenant:
   * the document arrives unidentified, like the EMAIL channel, and is linked later.
   */
  legalEntityId: string;
  documentNumber?: string | null;
  documentType?: BusinessPartnerPortalSupplierDocumentDocumentTypeEnum | null;
  supplierInvoiceNumber?: string | null;
  supplierInvoiceDate?: Date | string | null;
  supplierInvoiceAmount?: number | null;
  currencyCode?: string | null;
  supplierNotes?: string | null;
  files: StorageAccountFileManagerFileUploadedInput[];
}

// Product decision to confirm: default content allowlist for supplier-document
// uploads. Restricts stored files to PDF + common raster images, the document
// types the portal accepts. This is the business rule of what a supplier
// document may be, not the XSS defence: files the backend serves itself (Local
// provider) carry `Content-Security-Policy: script-src 'none'` + `nosniff`, and
// with Azure they are served from the storage account origin, never the
// backend's. Shared with the tenant variant — extend only after explicit
// product sign-off.
export const BUSINESS_PARTNER_PORTAL_SUPPLIER_DOCUMENT_ALLOWED_MIME_TYPES: readonly string[] = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
];

// Guards shared by both the admin and tenant upload-files handlers: the
// server NEVER trusts a client-supplied `id` / `relativePathSegments` /
// `containerName` on the upload payload (path-traversal / in-root-overwrite
// risk), nor a client-supplied mimetype outside the allowed document types.
// Both handlers call these before invoking the storage port.
export function businessPartnerPortalAssertAllowedSupplierDocumentMimetype(mimetype: string): void {
  if (!BUSINESS_PARTNER_PORTAL_SUPPLIER_DOCUMENT_ALLOWED_MIME_TYPES.includes(mimetype)) {
    throw new BadRequestException(
      `BusinessPartnerPortalSupplierDocument does not accept files of type "${mimetype}".`,
    );
  }
}

// Canonical extension per ALLOWED mimetype. Kept in lockstep with
// BUSINESS_PARTNER_PORTAL_SUPPLIER_DOCUMENT_ALLOWED_MIME_TYPES — every entry
// above MUST have a matching entry here. `StorageAccountLocalFileManagerService.uploadFile`
// derives the STORED file's extension from `extname(originFilename)` (the
// client-chosen filename), while the allowlist above only validates the
// client-declared `mimetype`. A client could send `mimetype: image/png` with
// filename `evil.svg`; without pinning, the file is stored as `<uuid>.svg` and
// served back as `image/svg+xml` — a document type the portal never accepted.
// Pinning the filename's extension to the VALIDATED mimetype (never the
// client's) keeps what is stored equal to what the business allows. Script in
// such a body would not run in the backend origin anyway: the backend serves its own files
// with `Content-Security-Policy: script-src 'none'` and `nosniff`, and Azure
// files come from the storage account origin.
const BUSINESS_PARTNER_PORTAL_SUPPLIER_DOCUMENT_MIME_TYPE_TO_EXTENSION: Readonly<
  Record<string, string>
> = {
  'application/pdf': '.pdf',
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

function businessPartnerPortalPinSupplierDocumentUploadFilename(
  filename: string,
  validatedMimetype: string,
): string {
  // The allowlist gate (businessPartnerPortalAssertAllowedSupplierDocumentMimetype)
  // always runs before this pin function, so `validatedMimetype` is guaranteed
  // to be a key of the map above — the fallback below is defensive only and
  // should be unreachable.
  const canonicalExtension =
    BUSINESS_PARTNER_PORTAL_SUPPLIER_DOCUMENT_MIME_TYPE_TO_EXTENSION[validatedMimetype];
  if (!canonicalExtension) {
    throw new BadRequestException(
      `BusinessPartnerPortalSupplierDocument has no canonical extension configured for mimetype "${validatedMimetype}".`,
    );
  }

  const clientExtension = extname(filename);
  const baseName = clientExtension ? filename.slice(0, -clientExtension.length) : filename;
  return `${baseName}${canonicalExtension}`;
}

export function businessPartnerPortalPinSupplierDocumentUploadPath(
  file: StorageAccountFileManagerFileUploadedInput,
  relativePathSegments: string[],
): StorageAccountFileManagerFileUploadedInput {
  return {
    ...file,
    id: randomUUID(),
    file: {
      ...file.file,
      // Never trust the client-chosen filename's extension — pin it to the
      // extension canonical for the ALREADY-VALIDATED mimetype instead.
      filename: businessPartnerPortalPinSupplierDocumentUploadFilename(
        file.file.filename,
        file.file.mimetype,
      ),
    },
    // Each caller states its own partition: the tenant flow uses tenant/businessPartner, the
    // back-office flow the receiving legal entity.
    relativePathSegments,
    containerName: undefined,
  };
}
// #endregion

@Injectable()
export class BusinessPartnerPortalUploadFilesSupplierDocumentHandler {
  constructor(
    @Inject(STORAGE_ACCOUNT_FILE_MANAGER)
    private readonly fileManager: IStorageAccountFileManager,
    private readonly receptionService: BusinessPartnerPortalSupplierDocumentReceptionService,
    private readonly findByIdService: BusinessPartnerPortalFindSupplierDocumentByIdService,
  ) {}

  // Validates the client-supplied fields against the aggregate schema before they reach
  // persistence. `payload` is not aggregate-shaped (it carries `files`, has no
  // `receptionChannel`/`status`), but sanitizeRecord only acts on schema keys PRESENT in
  // the payload and never rejects an absent one, so this is safe.
  /**
   * Back-office (MANUAL) upload of ONE file for a receiving legal entity.
   *
   * @rule BR-BPP-SUPPLIER-DOCUMENT-022
   * @rule BR-BPP-SUPPLIER-DOCUMENT-009
   */
  @ApplySchema({ schema: BusinessPartnerPortalSupplierDocumentFieldSchema, operation: 'create' })
  async main(
    payload: BusinessPartnerPortalUploadFilesSupplierDocumentPayload,
    handlerMeta?: HandlerMeta,
  ): Promise<BusinessPartnerPortalSupplierDocument> {
    // #region customizations
    if (payload.files.length !== 1) {
      throw new BadRequestException(
        'BusinessPartnerPortalSupplierDocument accepts exactly one file per upload.',
      );
    }

    const [clientFile] = payload.files;
    businessPartnerPortalAssertAllowedSupplierDocumentMimetype(clientFile.file.mimetype);

    // Never trust the client-supplied `id` / `relativePathSegments` /
    // `containerName` — pin them server-side, partitioned by the receiving
    // legal entity (same partition as the EMAIL channel).
    const pinnedFile = businessPartnerPortalPinSupplierDocumentUploadPath(clientFile, [
      'business-partner-portal',
      'supplier-document',
      'legal-entity',
      payload.legalEntityId,
    ]);

    // BR-BPP-SUPPLIER-DOCUMENT (new): supplier-document files are ALWAYS
    // private — a FIXED policy, no per-file or runtime toggle. The read side
    // (find-by-id handlers) signs `file.url` per-read via the cross-BC
    // signed-url port before returning it.
    const [uploadedFile] = await this.fileManager.uploadFiles([pinnedFile], {
      visibility: STORAGE_ACCOUNT_VISIBILITY.PRIVATE,
    });

    try {
      await this.receptionService.main(
        {
          id: payload.id,
          legalEntityId: payload.legalEntityId,
          // The back-office upload is always MANUAL; the channel is never read from
          // the payload. No tenantId/businessPartnerId: the document is identified later.
          receptionChannel: BusinessPartnerPortalSupplierDocumentReceptionChannelEnum.MANUAL,
          documentNumber: payload.documentNumber,
          documentType: payload.documentType,
          status: BusinessPartnerPortalSupplierDocumentStatusEnum.UPLOADED,
          file: uploadedFile,
          supplierInvoiceNumber: payload.supplierInvoiceNumber,
          supplierInvoiceDate: payload.supplierInvoiceDate,
          supplierInvoiceAmount: payload.supplierInvoiceAmount,
          currencyCode: payload.currencyCode,
          supplierNotes: payload.supplierNotes,
          retryCount: 0,
          isArchived: false,
        },
        handlerMeta,
      );
    } catch (error) {
      // The blob is already written at this point — delete it (best-effort,
      // never masking the original error) instead of leaving an orphan file
      // with no aggregate referencing it.
      await this.fileManager
        .deleteFile({
          filename: uploadedFile.filename,
          relativePathSegments: uploadedFile.relativePathSegments,
          containerName: uploadedFile.containerName,
          // The upload was private: deleteFile must target the private side.
          visibility: uploadedFile.visibility,
        })
        .catch(() => undefined);
      throw error;
    }

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
    // #endregion
  }
}
