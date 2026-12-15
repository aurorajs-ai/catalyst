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
  {
    id: 'a8e43149-560d-5b35-b011-edcdc5c83b10',
    name: 'auditing.dataChange.create',
    boundedContextId: '01775be3-d195-53f3-b89d-f126190f30a6',
    roleIds: [],
  },
  {
    id: '4f39d76e-2bf7-54e4-9b38-388defd502b6',
    name: 'auditing.dataChange.update',
    boundedContextId: '01775be3-d195-53f3-b89d-f126190f30a6',
    roleIds: [],
  },
  {
    id: '4cbd9fbc-f5a5-5a2d-b794-75893dae214f',
    name: 'auditing.dataChange.upsert',
    boundedContextId: '01775be3-d195-53f3-b89d-f126190f30a6',
    roleIds: [],
  },
  {
    id: '09265e24-9747-5124-890f-c48e0c498938',
    name: 'auditing.dataChange.delete',
    boundedContextId: '01775be3-d195-53f3-b89d-f126190f30a6',
    roleIds: [],
  },
  /* #endregion auditing.dataChange */
];

// #region AI customizations — auditing.retentionDays key-value, seeded through TOOLS_KEY_VALUE_SEEDER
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
];
// #endregion AI customizations
