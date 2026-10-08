/**
 * Supplier-side adapter for the IBusinessPartnerPortalPurchaseTaxReader port.
 *
 * Reads the active purchase-side entries of the fiscal tax catalog of a country and the fiscal
 * positions each one is eligible for, and projects them to the minimal shape the purchase invoice
 * tax validation reads (Anti-Corruption Layer: nothing of `fiscal/tax` beyond that leaves the BC).
 *
 * Zero-leak variant: registered in FiscalModule.providers (not BridgesModule), so the internal
 * Fiscal services are not exported. BridgesModule maps the port token via `useExisting` from the
 * exported adapter — see catalyst-cross-bounded-context-ports.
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
    const taxes = await this.getTaxesService.main({
      where: {
        and: [
          { countryId: { eq: countryId } },
          { scope: { eq: 'PURCHASES' } },
          { isActive: { eq: true } },
        ],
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
