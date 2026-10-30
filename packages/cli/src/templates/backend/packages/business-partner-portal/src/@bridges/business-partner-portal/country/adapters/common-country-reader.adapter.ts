/**
 * Adapter for the IBusinessPartnerPortalCountryReader port, owned by `business-partner-portal`.
 *
 * Resolves a CommonCountry by its ISO 3166-1 alpha-2 code, translating "not found" into `null`
 * (never throws) — the caller decides what a missing lookup means.
 *
 * HR-BRIDGES-003, E3: `common` ships in a package that installs without the portal, so the adapter
 * lives in the consumer's `@bridges/business-partner-portal/` and is registered in
 * BridgesModule.providers. CommonModule exports only the handler it injects — see
 * catalyst-cross-bounded-context-ports.
 */
import { CommonFindCountryHandler } from '@app/common/country/index.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
import type {
  BusinessPartnerPortalCountryLookup,
  IBusinessPartnerPortalCountryReader,
} from '@bridges/business-partner-portal/country/index.js';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CommonCountryReaderAdapter implements IBusinessPartnerPortalCountryReader {
  constructor(private readonly findCountryHandler: CommonFindCountryHandler) {}

  async findCountryByIso3166Alpha2(
    iso3166Alpha2: string,
  ): Promise<BusinessPartnerPortalCountryLookup | null> {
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
}
