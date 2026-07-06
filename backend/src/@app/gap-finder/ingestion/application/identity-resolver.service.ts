import { GapFinderCompany } from '@api/graphql';
import {
  GapFinderCreateCompanyHandler,
  GapFinderFindCompanyHandler,
} from '@app/gap-finder/company';
import { AssetId, AssetProfile } from '@app/gap-finder/sources/domain';
import { HandlerMeta, uuid } from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

/**
 * G1: identity resolution by ticker. History always hangs off `companyId`, never off the
 * ticker directly — this is the single place a ticker turns into a `companyId`, so every
 * other ingestion step (financials, estimates, peers) consumes the resolved company, not
 * the raw ticker.
 *
 * The profile is provided LAZILY: it is only fetched when the company must be created.
 * A cached company (7-day rule in `IngestionService`) must not trigger a single source
 * call, so the resolver cannot demand the profile up front.
 */
@Injectable()
export class IdentityResolver {
  constructor(
    private readonly findCompanyHandler: GapFinderFindCompanyHandler,
    private readonly createCompanyHandler: GapFinderCreateCompanyHandler,
  ) {}

  async resolveCompany(
    assetId: AssetId,
    loadProfile: () => Promise<AssetProfile>,
    handlerMeta?: HandlerMeta,
  ): Promise<GapFinderCompany> {
    try {
      return await this.findCompanyHandler.main(
        { where: { ticker: { eq: assetId.ticker } } },
        undefined,
        handlerMeta,
      );
    } catch (error) {
      if (!(error instanceof NotFoundException)) {
        throw error;
      }
    }

    const profile = await loadProfile();

    return this.createCompanyHandler.main(
      {
        id: uuid(),
        ticker: assetId.ticker,
        name: profile.name,
        sector: profile.sector,
        industry: profile.industry,
        country: profile.country,
        cik: profile.assetId.cik ?? assetId.cik,
        isin: profile.assetId.isin ?? assetId.isin,
        fiscalYearEnd: profile.fiscalYearEnd,
        reportingCurrency: profile.reportingCurrency,
      },
      handlerMeta,
    );
  }
}
