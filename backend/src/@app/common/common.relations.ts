/**
 * @aurora-catalyst-generated
 * @source cliter/common
 */
import { commonCountryI18nTable, commonCountryTable } from '@app/common/country/index.js';
import { commonLangTable } from '@app/common/lang/index.js';
import { defineRelations } from 'drizzle-orm';

export const commonSchema = {
  commonLang: commonLangTable,
  commonCountry: commonCountryTable,
  commonCountryI18n: commonCountryI18nTable,
};

export const commonRelations = defineRelations(commonSchema, (r) => ({
  commonLang: {},
  commonCountry: {
    countryI18n: r.many.commonCountryI18n({
      from: r.commonCountry.id,
      to: r.commonCountryI18n.countryId,
    }),
  },
  commonCountryI18n: {
    country: r.one.commonCountry(),
  },
}));
