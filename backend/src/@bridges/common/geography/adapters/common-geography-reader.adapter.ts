/**
 * Supplier-side adapter for the IFiscalGeographyReader and IBusinessPartnerPortalCountryReader
 * ports (the country lookup is the same for both consumers).
 *
 * Resolves a CommonCountry by its ISO 3166-1 alpha-2 code and a
 * CommonAdministrativeAreaLevel1 by its ISO 3166-2 code, translating "not found" into `null`
 * (never throws) — the caller decides what a missing lookup means.
 *
 * Zero-leak variant: registered in CommonModule.providers (not BridgesModule), so the
 * internal Common handlers never need to be exported wholesale. BridgesModule maps the port
 * token via `useExisting` from the exported adapter — see catalyst-cross-bounded-context-ports.
 */
import { CommonFindAdministrativeAreaLevel1Handler } from '@app/common/administrative-area-level-1/index.js';
import { CommonFindCountryHandler } from '@app/common/country/index.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
import type { IBusinessPartnerPortalCountryReader } from '@bridges/business-partner-portal/country/index.js';
import type {
  FiscalAdministrativeAreaLevel1Lookup,
  FiscalCountryLookup,
  IFiscalGeographyReader,
} from '@bridges/fiscal/geography/index.js';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonGeographyReaderAdapter
  implements IFiscalGeographyReader, IBusinessPartnerPortalCountryReader
{
  constructor(
    private readonly findCountryHandler: CommonFindCountryHandler,
    private readonly findAdministrativeAreaLevel1Handler: CommonFindAdministrativeAreaLevel1Handler,
  ) {}

  async findCountryByIso3166Alpha2(iso3166Alpha2: string): Promise<FiscalCountryLookup | null> {
    try {
      const country = await this.findCountryHandler.main({
        where: { iso3166Alpha2: { eq: iso3166Alpha2 } },
      } satisfies QueryStatement);

      return { id: country.id };
    } catch (error) {
      if (error instanceof NotFoundException) {
        return null;
      }
      throw error;
    }
  }

  async findAdministrativeAreaLevel1ByCode(
    code: string,
  ): Promise<FiscalAdministrativeAreaLevel1Lookup | null> {
    try {
      const area = await this.findAdministrativeAreaLevel1Handler.main({
        where: { code: { eq: code } },
      } satisfies QueryStatement);

      return { id: area.id };
    } catch (error) {
      if (error instanceof NotFoundException) {
        return null;
      }
      throw error;
    }
  }
}
