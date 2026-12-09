/**
 * @aurora-catalyst-generated
 * @source blueprint/fiscal/tax.module.yaml
 */
import { FiscalTax } from '@api/graphql.js';
import { FiscalFindTaxService } from '@app/fiscal/tax/application/find/fiscal-find-tax.service.js';
import { FiscalTaxFieldSchema } from '@app/fiscal/tax/domain/index.js';
import {
  CoreAddI18nConstraintService,
  Format,
  HandlerMeta,
  QueryStatement,
} from '@aurorajs.dev/core-back';
import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class FiscalFindTaxHandler {
  constructor(
    private readonly findService: FiscalFindTaxService,
    private readonly coreAddI18nConstraintService: CoreAddI18nConstraintService,
  ) {}

  @Format(FiscalTaxFieldSchema)
  async main(
    queryStatement?: QueryStatement,
    constraint?: QueryStatement,
    handlerMeta?: HandlerMeta,
  ): Promise<FiscalTax> {
    // read locale: no header required — an absent/unknown Content-Language falls
    // back server-side to APP_FALLBACK_LANG inside coreAddI18nConstraintService.add()
    // (and '*' selects every translation); an explicit header overrides the default.
    const contentLanguage = handlerMeta?.meta?.contentLanguage as string;

    if (queryStatement?.relations?.country || constraint?.relations?.country) {
      constraint = await this.coreAddI18nConstraintService.add(
        constraint,
        'country.countryI18n',
        contentLanguage,
      );
    }

    ({ queryStatement, constraint } =
      await this.coreAddI18nConstraintService.rewriteI18nFieldReferences(
        { queryStatement, constraint },
        'country.countryI18n',
        [
          'name',
          'slug',
          'administrativeAreaLevel1',
          'administrativeAreaLevel2',
          'administrativeAreaLevel3',
        ],
        contentLanguage,
      ));

    const tax = await this.findService.main(queryStatement, constraint, handlerMeta);

    if (!tax) {
      throw new NotFoundException(`FiscalTax not found`);
    }

    return tax;
  }
}
