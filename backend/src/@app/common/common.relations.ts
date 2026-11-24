/**
 * @aurora-catalyst-generated
 * @source blueprint/common
 */
import { commonAdministrativeAreaLevel1Table } from '@app/common/administrative-area-level-1/index.js';
import { commonAdministrativeAreaLevel2Table } from '@app/common/administrative-area-level-2/index.js';
import { commonAdministrativeAreaLevel3Table } from '@app/common/administrative-area-level-3/index.js';
import { commonCountryI18nTable, commonCountryTable } from '@app/common/country/index.js';
import { commonLangTable } from '@app/common/lang/index.js';
import { defineRelations } from 'drizzle-orm';

export const commonSchema = {
  commonLang: commonLangTable,
  commonCountry: commonCountryTable,
  commonCountryI18n: commonCountryI18nTable,
  commonAdministrativeAreaLevel1: commonAdministrativeAreaLevel1Table,
  commonAdministrativeAreaLevel2: commonAdministrativeAreaLevel2Table,
  commonAdministrativeAreaLevel3: commonAdministrativeAreaLevel3Table,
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
  commonAdministrativeAreaLevel1: {
    country: r.one.commonCountry({
      from: r.commonAdministrativeAreaLevel1.countryId,
      to: r.commonCountry.id,
    }),
  },
  commonAdministrativeAreaLevel2: {
    country: r.one.commonCountry({
      from: r.commonAdministrativeAreaLevel2.countryId,
      to: r.commonCountry.id,
    }),
    administrativeAreaLevel1: r.one.commonAdministrativeAreaLevel1({
      from: r.commonAdministrativeAreaLevel2.administrativeAreaLevel1Id,
      to: r.commonAdministrativeAreaLevel1.id,
    }),
  },
  commonAdministrativeAreaLevel3: {
    country: r.one.commonCountry({
      from: r.commonAdministrativeAreaLevel3.countryId,
      to: r.commonCountry.id,
    }),
    administrativeAreaLevel1: r.one.commonAdministrativeAreaLevel1({
      from: r.commonAdministrativeAreaLevel3.administrativeAreaLevel1Id,
      to: r.commonAdministrativeAreaLevel1.id,
    }),
    administrativeAreaLevel2: r.one.commonAdministrativeAreaLevel2({
      from: r.commonAdministrativeAreaLevel3.administrativeAreaLevel2Id,
      to: r.commonAdministrativeAreaLevel2.id,
    }),
  },
}));
