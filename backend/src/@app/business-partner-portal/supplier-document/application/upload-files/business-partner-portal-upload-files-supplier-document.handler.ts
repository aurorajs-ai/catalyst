/**
 * @aurora-catalyst-generated
 * @source cliter/business-partner-portal/supplier-document.aurora.yaml
 */
import {
  BusinessPartnerPortalSupplierDocument,
  BusinessPartnerPortalSupplierDocumentDocumentTypeEnum,
  BusinessPartnerPortalSupplierDocumentReceptionChannelEnum,
  BusinessPartnerPortalSupplierDocumentStatusEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalCreateSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/create/business-partner-portal-create-supplier-document.service.js';
import { BusinessPartnerPortalFindSupplierDocumentByIdService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document-by-id.service.js';
import { BusinessPartnerPortalSupplierDocumentFieldSchema } from '@app/business-partner-portal/supplier-document/domain/index.js';
import { ApplySchema, HandlerMeta } from '@aurorajs.dev/core-back';
import {
  IStorageAccountFileManager,
  STORAGE_ACCOUNT_FILE_MANAGER,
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
  tenantId: string;
  businessPartnerId: string;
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
// uploads. Restricts stored files to PDF + common raster images to close a
// stored-XSS vector (e.g. `text/html`, `image/svg+xml` served back from the
// storage account with an attacker-controlled body). Shared with the tenant
// variant — extend only after explicit product sign-off.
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
// risk), nor a client-supplied mimetype without validation (stored-XSS
// risk). Both handlers call these before invoking the storage port.
export function businessPartnerPortalAssertAllowedSupplierDocumentMimetype(mimetype: string): void {
  if (!BUSINESS_PARTNER_PORTAL_SUPPLIER_DOCUMENT_ALLOWED_MIME_TYPES.includes(mimetype)) {
    throw new BadRequestException(
      `BusinessPartnerPortalSupplierDocument does not accept files of type "${mimetype}".`,
    );
  }
}

// Canonical extension per ALLOWED mimetype. Kept in lockstep with
// BUSINESS_PARTNER_PORTAL_SUPPLIER_DOCUMENT_ALLOWED_MIME_TYPES — every entry
// above MUST have a matching entry here. This is the fix for a stored-XSS
// vector: `StorageAccountLocalFileManagerService.uploadFile` derives the
// STORED file's extension from `extname(originFilename)` (the client-chosen
// filename), while the allowlist above only validates the client-declared
// `mimetype`. A client could send `mimetype: image/png` with filename
// `evil.svg`; without pinning, the file is stored as `<uuid>.svg` and
// serve-static serves it back as `image/svg+xml` — an attacker-controlled
// SVG body executes as script in the victim's browser. Pinning the filename's
// extension to the VALIDATED mimetype (never the client's) closes this.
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
  owner: { tenantId: string; businessPartnerId: string },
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
    relativePathSegments: [
      'business-partner-portal',
      'supplier-document',
      owner.tenantId,
      owner.businessPartnerId,
    ],
    containerName: undefined,
  };
}
// #endregion

@Injectable()
export class BusinessPartnerPortalUploadFilesSupplierDocumentHandler {
  constructor(
    @Inject(STORAGE_ACCOUNT_FILE_MANAGER)
    private readonly fileManager: IStorageAccountFileManager,
    private readonly createService: BusinessPartnerPortalCreateSupplierDocumentService,
    private readonly findByIdService: BusinessPartnerPortalFindSupplierDocumentByIdService,
  ) {}

  // Closes a validation gap: documentType, supplierInvoiceDate, supplierInvoiceAmount,
  // currencyCode, documentNumber and supplierInvoiceNumber used to reach persistence
  // unvalidated from this externally-reachable endpoint. `payload` is not aggregate-shaped
  // (it carries `files`, has no `receptionChannel`/`status`), but sanitizeRecord only acts
  // on schema keys PRESENT in the payload and never rejects an absent one, so this is safe.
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
    // `containerName` — pin them server-side, partitioned by the validated
    // payload owner (businessPartnerId/tenantId).
    const pinnedFile = businessPartnerPortalPinSupplierDocumentUploadPath(clientFile, {
      tenantId: payload.tenantId,
      businessPartnerId: payload.businessPartnerId,
    });

    // BR-BPP-SUPPLIER-DOCUMENT (new): supplier-document files are ALWAYS
    // private — a FIXED policy, no per-file or runtime toggle. The read side
    // (find-by-id handlers) signs `file.url` per-read via the cross-BC
    // signed-url port before returning it.
    const [uploadedFile] = await this.fileManager.uploadFiles([pinnedFile], {
      visibility: 'private',
    });

    try {
      await this.createService.main(
        {
          id: payload.id,
          tenantId: payload.tenantId,
          businessPartnerId: payload.businessPartnerId,
          // BR-BPP-SUPPLIER-DOCUMENT-004: this is the admin/back-office upload — always
          // MANUAL, never trusted from the payload.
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
        })
        .catch(() => undefined);
      throw error;
    }

    return await this.findByIdService.main(payload.id, {}, handlerMeta);
    // #endregion
  }
}
