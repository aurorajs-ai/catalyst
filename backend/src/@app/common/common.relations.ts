/**
 * @aurora-catalyst-generated
 * @source cliter/common
 */
import { commonLangTable } from '@app/common/lang';
import { defineRelations } from 'drizzle-orm';

export const commonSchema = {
  commonLang: commonLangTable,
};

export const commonRelations = defineRelations(commonSchema, (r) => ({
  commonLang: {},
}));
