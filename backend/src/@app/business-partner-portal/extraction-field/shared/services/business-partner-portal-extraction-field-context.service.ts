import type {
  BusinessPartnerPortalExtractionFieldOriginEnum,
  BusinessPartnerPortalExtractionFieldScopeEnum,
} from '@api/graphql.js';
import { BusinessPartnerPortalGetExtractionFieldsHandler } from '@app/business-partner-portal/extraction-field/index.js';
import type { QueryStatement } from '@aurorajs.dev/core-back';
import { Injectable } from '@nestjs/common';

/**
 * The context the owner wrote for each extraction field, for the extraction to tell the model what
 * a field is and where it usually appears. `main` resolves `code → context` for the rows found in
 * `scope` with the given `origin` (a FIXED and a CUSTOM row may share a code: they are different
 * fields); a code with no row is absent from the map (no error, no invented context) and a `null`
 * context is returned as it is, so a caller treats "absent" and `null` alike.
 */
@Injectable()
export class BusinessPartnerPortalExtractionFieldContextService {
  constructor(
    private readonly getExtractionFieldsHandler: BusinessPartnerPortalGetExtractionFieldsHandler,
  ) {}

  async main(
    scope: BusinessPartnerPortalExtractionFieldScopeEnum,
    origin: BusinessPartnerPortalExtractionFieldOriginEnum,
    codes: string[],
  ): Promise<Map<string, string | null>> {
    if (codes.length === 0) return new Map();

    const rows = await this.getExtractionFieldsHandler.main({
      where: { scope: { eq: scope }, origin: { eq: origin }, code: { in: codes } },
    } satisfies QueryStatement);

    return new Map(rows.map(({ code, context }) => [code, context ?? null]));
  }
}
