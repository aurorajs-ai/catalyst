/**
 * @aurora-catalyst-generated
 * @source blueprint/hub
 */
import { defineRelations } from 'drizzle-orm';

import { hubAppAccountTable } from '@app/hub/app-account/index.js';
import { hubAppTable } from '@app/hub/app/index.js';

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
