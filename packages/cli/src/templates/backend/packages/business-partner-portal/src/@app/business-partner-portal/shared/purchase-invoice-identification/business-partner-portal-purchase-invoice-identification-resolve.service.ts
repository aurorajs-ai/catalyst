import { BusinessPartnerPortalFindBusinessPartnerByIdService } from '@app/business-partner-portal/business-partner/application/find/business-partner-portal-find-business-partner-by-id.service.js';
import { BusinessPartnerPortalGetBusinessPartnersService } from '@app/business-partner-portal/business-partner/application/get/business-partner-portal-get-business-partners.service.js';
import { BusinessPartnerPortalFindLegalEntityByIdService } from '@app/business-partner-portal/legal-entity/application/find/business-partner-portal-find-legal-entity-by-id.service.js';
import { BusinessPartnerPortalGetLegalEntitiesService } from '@app/business-partner-portal/legal-entity/application/get/business-partner-portal-get-legal-entities.service.js';
import { BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/find/business-partner-portal-find-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService } from '@app/business-partner-portal/purchase-invoice-header/application/update/business-partner-portal-update-purchase-invoice-header-by-id.service.js';
import { BusinessPartnerPortalCreatePurchaseInvoiceTraceService } from '@app/business-partner-portal/purchase-invoice-trace/application/create/business-partner-portal-create-purchase-invoice-trace.service.js';
import { BusinessPartnerPortalFindSupplierDocumentService } from '@app/business-partner-portal/supplier-document/application/find/business-partner-portal-find-supplier-document.service.js';
import { DRIZZLE_CONNECTION, HandlerMeta, type DrizzleDatabaseLike } from '@aurorajs.dev/core-back';
import { Inject, Injectable } from '@nestjs/common';
import type {
  BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin,
  BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome,
} from './business-partner-portal-purchase-invoice-identification.types.js';
import {
  BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
  type BusinessPartnerPortalPurchaseInvoiceLegalEntityCopyChanges,
  type BusinessPartnerPortalPurchaseInvoiceMasterDataCopyTrace,
  type BusinessPartnerPortalPurchaseInvoiceSupplierCopyChanges,
} from './business-partner-portal-purchase-invoice-master-data-copy.service.js';
import {
  businessPartnerPortalTinKeys,
  businessPartnerPortalTinsMatch,
} from './business-partner-portal-tin-keys.function.js';

type Supplier = BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome['supplier'];
type LegalEntity = BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome['legalEntity'];

interface InvoiceForSupplier {
  id: string;
  businessPartnerId?: string | null;
  supplierTin?: string | null;
  supplierLegalName?: string | null;
  fiscalPositionId?: string | null;
}

interface SupplierResolution {
  outcome: Supplier;
  /** Value of `businessPartnerId` after the step. */
  businessPartnerId: string | null;
  copy: {
    changes: BusinessPartnerPortalPurchaseInvoiceSupplierCopyChanges;
    trace: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyTrace;
  } | null;
}

interface LegalEntityResolution {
  outcome: LegalEntity;
  legalEntityId: string | null;
  copy: {
    changes: BusinessPartnerPortalPurchaseInvoiceLegalEntityCopyChanges;
    trace: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyTrace;
  } | null;
}

/**
 * Step one of the identification: assigns `businessPartnerId` and `legalEntityId` from the CIFs the
 * invoice carries and copies the masters' fiscal data onto it. It decides from the CURRENT data
 * only (no marker of previous runs), never moves the invoice and never notifies: it reports an
 * outcome and the verdict step acts on it. A CIF read that disagrees with the master is never
 * overwritten and never taken as true, so a second run on the same data reports the same outcome
 * and writes nothing. The header update and the copy trace lines commit or roll back together.
 *
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-038
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-039
 * @rule BR-BPP-PURCHASE-INVOICE-HEADER-041
 */
@Injectable()
export class BusinessPartnerPortalPurchaseInvoiceIdentificationResolveService {
  constructor(
    @Inject(DRIZZLE_CONNECTION) private readonly db: DrizzleDatabaseLike,
    private readonly findInvoiceService: BusinessPartnerPortalFindPurchaseInvoiceHeaderByIdService,
    private readonly updateInvoiceService: BusinessPartnerPortalUpdatePurchaseInvoiceHeaderByIdService,
    private readonly createTraceService: BusinessPartnerPortalCreatePurchaseInvoiceTraceService,
    private readonly findDocumentService: BusinessPartnerPortalFindSupplierDocumentService,
    private readonly findPartnerService: BusinessPartnerPortalFindBusinessPartnerByIdService,
    private readonly getPartnersService: BusinessPartnerPortalGetBusinessPartnersService,
    private readonly findLegalEntityService: BusinessPartnerPortalFindLegalEntityByIdService,
    private readonly getLegalEntitiesService: BusinessPartnerPortalGetLegalEntitiesService,
    private readonly copyService: BusinessPartnerPortalPurchaseInvoiceMasterDataCopyService,
  ) {}

  async main({
    invoiceId,
    origin,
  }: {
    invoiceId: string;
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin;
  }): Promise<BusinessPartnerPortalPurchaseInvoiceIdentificationOutcome> {
    const invoice = await this.findInvoiceService.main(invoiceId);
    const document = await this.findDocumentService.main({
      where: { purchaseInvoiceHeaderId: { eq: invoiceId } },
    });

    // Both are decided from the invoice as it was read, before any copy overwrites its CIFs.
    const supplier = await this.resolveSupplier(
      invoice,
      document?.businessPartnerId ?? null,
      origin,
    );
    const legalEntity = await this.resolveLegalEntity(invoice, origin);

    const payload: Record<string, unknown> = {
      ...(supplier.businessPartnerId !== (invoice.businessPartnerId ?? null)
        ? { businessPartnerId: supplier.businessPartnerId }
        : {}),
      ...(legalEntity.legalEntityId !== (invoice.legalEntityId ?? null)
        ? { legalEntityId: legalEntity.legalEntityId }
        : {}),
      ...supplier.copy?.changes,
      ...legalEntity.copy?.changes,
    };
    const traces = [supplier.copy?.trace, legalEntity.copy?.trace].filter(
      (trace): trace is BusinessPartnerPortalPurchaseInvoiceMasterDataCopyTrace => !!trace,
    );

    if (Object.keys(payload).length > 0 || traces.length > 0) {
      await this.db.transaction(async (tx) => {
        const txHandlerMeta: HandlerMeta = { repositoryOptions: { transaction: tx } };

        if (Object.keys(payload).length > 0) {
          await this.updateInvoiceService.main(
            { id: invoiceId, ...payload },
            undefined,
            txHandlerMeta,
          );
        }

        for (const trace of traces) {
          await this.createTraceService.main(trace, txHandlerMeta);
        }
      });
    }

    return {
      invoiceId,
      legalEntityId: legalEntity.legalEntityId,
      supplier: supplier.outcome,
      legalEntity: legalEntity.outcome,
    };
  }

  private async resolveSupplier(
    invoice: InvoiceForSupplier,
    channelBusinessPartnerId: string | null,
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin,
  ): Promise<SupplierResolution> {
    const readTin = invoice.supplierTin ?? null;

    // 1. PORTAL channel: the supplier is known from the upload, but a CIF read that contradicts its
    // tin is not taken as true, so the channel supplier is neither assigned nor copied. The read CIF
    // is searched among the suppliers like in case 3: a unique match is assigned (its tin matches
    // the CIF read, so the copy overwrites nothing that disagrees); no match keeps the mismatch for
    // the review; several matches keep it too and report them. A master without tin contradicts
    // nothing, as in case 2.
    if (!invoice.businessPartnerId && channelBusinessPartnerId) {
      const channelPartner = await this.findPartnerService.main(channelBusinessPartnerId);

      if (
        businessPartnerPortalTinKeys(readTin).length > 0 &&
        businessPartnerPortalTinKeys(channelPartner.tin).length > 0 &&
        !businessPartnerPortalTinsMatch(readTin, channelPartner.tin)
      ) {
        const candidates = await this.searchSuppliers(readTin);

        if (candidates.length === 1) {
          return await this.assignedByTin(invoice, candidates[0].id, origin);
        }

        return {
          outcome: {
            status: candidates.length > 1 ? 'SEVERAL' : 'TIN_MISMATCH',
            tinMismatch: { readTin: readTin!, supplierTin: channelPartner.tin! },
          },
          businessPartnerId: null,
          copy: null,
        };
      }

      return {
        outcome: { status: 'ASSIGNED_BY_CHANNEL', tinMismatch: null },
        businessPartnerId: channelBusinessPartnerId,
        copy: await this.copyService.supplier({
          invoice,
          businessPartnerId: channelBusinessPartnerId,
          origin,
          accountId: null,
        }),
      };
    }

    // 2. A master without tin contradicts nothing.
    if (invoice.businessPartnerId) {
      const assigned = await this.findPartnerService.main(invoice.businessPartnerId);

      if (!assigned.tin || businessPartnerPortalTinsMatch(readTin, assigned.tin)) {
        return {
          outcome: { status: 'KEPT', tinMismatch: null },
          businessPartnerId: invoice.businessPartnerId,
          copy: null,
        };
      }
    }

    // 3. Search by the invoice CIF among the partners that are suppliers.
    const candidates = await this.searchSuppliers(readTin);

    if (candidates.length === 1) {
      return await this.assignedByTin(invoice, candidates[0].id, origin);
    }

    return {
      outcome: { status: candidates.length > 1 ? 'SEVERAL' : 'NOT_FOUND', tinMismatch: null },
      businessPartnerId: null,
      copy: null,
    };
  }

  // The stored keys and their GIN index make the key overlap the match rule itself, so the result is
  // the candidate set.
  private async searchSuppliers(readTin: string | null) {
    const readKeys = businessPartnerPortalTinKeys(readTin);

    return readKeys.length > 0
      ? await this.getPartnersService.main({
          where: {
            and: [{ tinKeys: { overlap: readKeys } }, { type: { contains: ['SUPPLIER'] } }],
          },
        })
      : [];
  }

  private async assignedByTin(
    invoice: InvoiceForSupplier,
    businessPartnerId: string,
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin,
  ): Promise<SupplierResolution> {
    return {
      outcome: { status: 'ASSIGNED_BY_TIN', tinMismatch: null },
      businessPartnerId,
      copy: await this.copyService.supplier({
        invoice,
        businessPartnerId,
        origin,
        accountId: null,
      }),
    };
  }

  private async resolveLegalEntity(
    invoice: {
      id: string;
      legalEntityId?: string | null;
      legalEntityTin?: string | null;
      legalEntityLegalName?: string | null;
    },
    origin: BusinessPartnerPortalPurchaseInvoiceIdentificationOrigin,
  ): Promise<LegalEntityResolution> {
    const readTin = invoice.legalEntityTin ?? null;

    // 1. The customer CIF matches the assigned legal entity.
    if (invoice.legalEntityId) {
      const assigned = await this.findLegalEntityService.main(invoice.legalEntityId);

      if (businessPartnerPortalTinsMatch(readTin, assigned.tin)) {
        return {
          outcome: { status: 'KEPT', readTin: null },
          legalEntityId: invoice.legalEntityId,
          copy: null,
        };
      }
    }

    // 2. A unique match of the customer CIF wins over the channel's legal entity.
    const matches = (await this.getLegalEntitiesService.main()).filter((legalEntity) =>
      businessPartnerPortalTinsMatch(readTin, legalEntity.tin),
    );

    if (matches.length === 1) {
      return {
        outcome: { status: 'ASSIGNED_BY_TIN', readTin: null },
        legalEntityId: matches[0].id,
        copy: await this.copyService.legalEntity({
          invoice,
          legalEntityId: matches[0].id,
          origin,
          accountId: null,
        }),
      };
    }

    // 3. Several, none or no CIF: the assigned one stays and the CIF read is kept, never overwritten;
    // the verdict step is told which CIF was read.
    return {
      outcome: { status: 'WITHOUT_LEGAL_ENTITY', readTin },
      legalEntityId: invoice.legalEntityId ?? null,
      copy: null,
    };
  }
}
