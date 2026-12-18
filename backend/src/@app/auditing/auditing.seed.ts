/**
 * @aurora-catalyst-generated
 * @source blueprint/auditing
 */
import { ToolsKeyValueTypeEnum } from '@api/graphql.js';

export const boundedContexts = [
  {
    id: '01775be3-d195-53f3-b89d-f126190f30a6',
    name: 'Auditing',
    root: 'auditing',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: '565302af-a918-559e-94e8-d83212b26451',
    name: 'auditing.access',
    boundedContextId: '01775be3-d195-53f3-b89d-f126190f30a6',
    roleIds: [],
  },

  /* #region auditing.dataChange */
  {
    id: '8f18d2a8-ee6a-54c8-b703-377a4206bb86',
    name: 'auditing.dataChange.access',
    boundedContextId: '01775be3-d195-53f3-b89d-f126190f30a6',
    roleIds: [],
  },
  {
    id: 'eb79cd4c-5091-5b3b-b6ef-06722b5e5dda',
    name: 'auditing.dataChange.get',
    boundedContextId: '01775be3-d195-53f3-b89d-f126190f30a6',
    roleIds: [],
  },
  /* #endregion auditing.dataChange */

  /* #region auditing.httpCommunication */
  {
    id: '3284ee47-8f04-5878-83f4-737bb4aa7e0c',
    name: 'auditing.httpCommunication.access',
    boundedContextId: '01775be3-d195-53f3-b89d-f126190f30a6',
    roleIds: [],
  },
  {
    id: 'c2ec534d-2dbf-51ef-a925-898cc2fddf22',
    name: 'auditing.httpCommunication.get',
    boundedContextId: '01775be3-d195-53f3-b89d-f126190f30a6',
    roleIds: [],
  },
  /* #endregion auditing.httpCommunication */
];

// #region AI customizations — retention key-values, seeded through TOOLS_KEY_VALUE_SEEDER
export const keyValues = [
  {
    // uuidv5('auditing.retentionDays', '3eb6ecd7-2f06-4d41-934c-3f813c96982a').
    id: 'b59a66c6-bc05-5fc2-bd75-fbc3283cb1bc',
    key: 'auditing.retentionDays',
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: '365',
    isCached: true,
    isActive: true,
    description:
      'Days a data-change audit record is kept before the daily purge deletes it. An integer of 1 or more; any other value deletes nothing.',
  },
  {
    // uuidv5('auditing.httpCommunication.retentionDays', '3eb6ecd7-2f06-4d41-934c-3f813c96982a').
    id: 'bf9b23d3-81ec-5ed9-9789-ae6158d1dca0',
    key: 'auditing.httpCommunication.retentionDays',
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: '30',
    isCached: true,
    isActive: true,
    description:
      'Days an HTTP communication record is kept before the daily purge deletes it. An integer of 1 or more; any other value deletes nothing. Independent of auditing.retentionDays.',
  },
];
// #endregion AI customizations
