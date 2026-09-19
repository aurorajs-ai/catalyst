/**
 * @aurora-catalyst-generated
 * @source cliter/hub
 */
import { defineRelations } from 'drizzle-orm';

import { hubAppTable } from '@app/hub/app/index.js';
import { hubAppAccountTable } from '@app/hub/app-account/index.js';

export const hubSchema = {
  hubApp: hubAppTable,
  hubAppAccount: hubAppAccountTable,
};

export const hubRelations = defineRelations(hubSchema, (r) => ({
  hubApp: {},
  hubAppAccount: {
    app: r.one.hubApp({
      from: r.hubAppAccount.appId,
      to: r.hubApp.id,
    }),
  },
}));
