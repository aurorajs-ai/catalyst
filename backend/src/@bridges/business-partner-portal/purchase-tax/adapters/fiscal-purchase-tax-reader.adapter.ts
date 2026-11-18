/**
 * Adapter for the IBusinessPartnerPortalPurchaseTaxReader port, owned by `business-partner-portal`.
 *
 * Reads the active purchase-side entries of the fiscal tax catalog of a country and the fiscal
 * positions each one is eligible for, and projects them to the minimal shape the purchase invoice
 * tax validation reads (Anti-Corruption Layer: nothing of `fiscal/tax` beyond that leaves the BC).
 *
 * HR-BRIDGES-003, E3: `fiscal` ships in a package that installs without the portal, so the adapter
 * lives in the consumer's `@bridges/business-partner-portal/` and is registered in
 * BridgesModule.providers. FiscalModule exports only the two services it injects — see
 * catalyst-cross-bounded-context-ports.
 */
import { FiscalGetTaxesPositionsService } from '@app/fiscal/tax-position/index.js';
import { FiscalGetTaxesService } from '@app/fiscal/tax/index.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
import type {
  BusinessPartnerPortalPurchaseTax,
  IBusinessPartnerPortalPurchaseTaxReader,
} from '@bridges/business-partner-portal/purchase-tax/index.js';
import { Injectable } from '@nestjs/common';

@Injectable()
export class FiscalPurchaseTaxReaderAdapter implements IBusinessPartnerPortalPurchaseTaxReader {
  constructor(
    private readonly getTaxesService: FiscalGetTaxesService,
    private readonly getTaxPositionsService: FiscalGetTaxesPositionsService,
  ) {}

  async findActivePurchaseTaxesByCountry(
    countryId: string,
  ): Promise<BusinessPartnerPortalPurchaseTax[]> {
    return await this.findActivePurchaseTaxes({ countryId: { eq: countryId } });
  }

  async findActivePurchaseTaxesByIds(ids: string[]): Promise<BusinessPartnerPortalPurchaseTax[]> {
    if (ids.length === 0) return [];

    return await this.findActivePurchaseTaxes({ id: { in: ids } });
  }

  /** The active purchase-side taxes matching `filter`, with the fiscal positions of each. */
  private async findActivePurchaseTaxes(
    filter: NonNullable<QueryStatement['where']>,
  ): Promise<BusinessPartnerPortalPurchaseTax[]> {
    const taxes = await this.getTaxesService.main({
      where: {
        and: [filter, { scope: { eq: 'PURCHASES' } }, { isActive: { eq: true } }],
      },
    } satisfies QueryStatement);

    if (taxes.length === 0) return [];

    const taxPositions = await this.getTaxPositionsService.main({
      where: { taxId: { in: taxes.map(({ id }) => id) } },
    } satisfies QueryStatement);

    return taxes.map((tax) => ({
      id: tax.id,
      code: tax.code,
      percentage: Number(tax.percentage),
      category: tax.category,
      administrativeAreaLevel1Id: tax.administrativeAreaLevel1Id ?? null,
      fiscalPositionIds: taxPositions
        .filter(({ taxId }) => taxId === tax.id)
        .map(({ positionId }) => positionId),
    }));
  }
}
