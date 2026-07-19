/**
 * @aurora-catalyst-generated
 * @source cliter/tools
 */
import { ToolsKeyValueTypeEnum } from '@api/graphql';

export const boundedContexts = [
  {
    id: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    name: 'Tools',
    root: 'tools',
    sort: 0,
    isActive: true,
  },
];

export const permissions = [
  {
    id: '66609fd9-76d0-56d4-b33a-dabfaa6a225e',
    name: 'tools.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },

  // manually maintained, re-apply after regen: single global permission gating WRITE
  // operations (create/update/delete) across the three custom-fields metadata aggregates
  // (custom-field-group, custom-field-definition, custom-field-option — the retired
  // custom-field-group-entity pivot used to be a fourth, see
  // remodel-custom-field-group-association). Reads (get/paginate) stay on the standard
  // authenticated guard without this permission (design.md D6). Role assignment stays the
  // manual IAM-panel flow (roleIds: [] is intentional, not an oversight).
  {
    id: '9477283b-0aaf-4e58-9488-c7f1205de316',
    name: 'customField.manage',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },

  /* #region tools.keyValue */
  {
    id: '8facf991-d03c-5419-87fb-ffbb37af8cc3',
    name: 'tools.keyValue.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '9f341deb-b156-5f08-aa5f-6416bcb94d6b',
    name: 'tools.keyValue.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '8dbff8eb-a9e9-5c3c-878d-4cff8266df2e',
    name: 'tools.keyValue.create',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '4ed26f0b-5413-54d4-9e63-57f04e7917f1',
    name: 'tools.keyValue.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '0344dc24-e373-50ca-b4d2-4b2548fdbfcd',
    name: 'tools.keyValue.upsert',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '1839720b-b91f-5f9f-b200-7f2773ac8f94',
    name: 'tools.keyValue.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.keyValue */

  /* #region tools.procedure */
  {
    id: 'd1a9899e-7cd6-5269-8f23-a1eb2f7424d0',
    name: 'tools.procedure.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '183242b3-25ca-5a12-a46d-286a6c6d0924',
    name: 'tools.procedure.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '7d9b4616-a3e4-5a82-aa0c-1a331198b884',
    name: 'tools.procedure.create',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '600c1250-a632-5d29-b8d7-bdfeaa79b05b',
    name: 'tools.procedure.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '89b3c58b-bfea-5c23-8e42-9ec414f136fd',
    name: 'tools.procedure.upsert',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '8daa8b52-6a70-5504-8a2d-28c22c594108',
    name: 'tools.procedure.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.procedure */

  /* #region tools.migration */
  {
    id: '4c971cfe-d4b0-595f-ba43-25ee1eeb6552',
    name: 'tools.migration.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '01b44d69-2fb9-5b0c-aa92-9db6231e6564',
    name: 'tools.migration.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '224f2540-b859-5b45-a7af-0fa09cfa928b',
    name: 'tools.migration.create',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '5eced31f-8e24-5145-9999-31cb032a1ac2',
    name: 'tools.migration.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'd2ff2548-a20a-5201-a6e1-046cd1cd9ff5',
    name: 'tools.migration.upsert',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '9007e73a-1de7-568b-802b-4ecafa24241a',
    name: 'tools.migration.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.migration */

  /* #region tools.customField */
  {
    id: 'faa824f3-4068-4c16-a19a-41cd603dc5d8',
    name: 'tools.customField.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.customField */

  /* #region tools.customFieldGroup */
  {
    id: 'cb2cb638-ace9-5740-8698-b81b42f5edf7',
    name: 'tools.customFieldGroup.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'd36df44a-be07-5932-9162-533c3f1acde3',
    name: 'tools.customFieldGroup.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '955b59fe-62bc-50c1-9e7c-cf7f2c0a0590',
    name: 'tools.customFieldGroup.create',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '96a5403d-3d7e-5651-8076-30483df32d2d',
    name: 'tools.customFieldGroup.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'c7f88fbc-1f89-59f9-a046-6d44e752a305',
    name: 'tools.customFieldGroup.upsert',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '25bb2f76-da0d-589d-9aee-6fac6841d145',
    name: 'tools.customFieldGroup.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.customFieldGroup */

  /* #region tools.customFieldDefinition */
  {
    id: '97364027-af0c-511c-897e-adfe78756363',
    name: 'tools.customFieldDefinition.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'd22b2097-b45b-5710-b1d9-a58eb65f5b14',
    name: 'tools.customFieldDefinition.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '16ccc26f-d447-5841-96eb-4867e27c2540',
    name: 'tools.customFieldDefinition.create',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '3fd2e412-2290-5763-b4be-e9f4faa4c0d5',
    name: 'tools.customFieldDefinition.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '6835a258-809d-50f2-b34e-0ee13a4023c7',
    name: 'tools.customFieldDefinition.upsert',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '1fd18b1e-7818-5dd5-a080-8a647a28e820',
    name: 'tools.customFieldDefinition.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.customFieldDefinition */

  /* #region tools.customFieldOption */
  {
    id: 'c789b26c-1cbd-5641-8f6d-e2f9b4269eba',
    name: 'tools.customFieldOption.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'eaee9d5f-936d-515e-adc8-bae7323b14b4',
    name: 'tools.customFieldOption.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '1c989532-3d13-51e7-8339-ef6d63a63e43',
    name: 'tools.customFieldOption.create',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'a63e4cf0-6a51-5a87-bb49-1526c4ce0346',
    name: 'tools.customFieldOption.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '40d9f165-a40c-5d85-a1ee-2fed47909d6a',
    name: 'tools.customFieldOption.upsert',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'bf211229-f38e-5eb9-a561-eebf8c11d428',
    name: 'tools.customFieldOption.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.customFieldOption */
];

// #region customizations — curated custom-field entity catalog (design.md D5,
// remodel-custom-field-group-association). Seeded at boot via
// TOOLS_KEY_VALUE_SEEDER so the frontend `custom-field-group` form's
// entityTypes multiple-select has options from day one, editable at runtime
// without a redeploy. `value` is EXCLUDED from the seeder's
// conflictUpdateFields (see tools.seeder.ts) so an operator's runtime edits
// survive reboots — only `key`/`type`/`description` are re-synced.
export const keyValues = [
  {
    id: 'f4dbf4ed-1860-4051-ab3f-bd99b4e7e93e',
    key: 'tools.customField.entityCatalog',
    type: ToolsKeyValueTypeEnum.ARRAY,
    value: JSON.stringify([{ value: 'IamTag', label: 'Tags' }]),
    isCached: true,
    isActive: true,
    description:
      'Curated catalog of aggregates enabled for custom-field association. Each entry is ' +
      '{ value: aggregateName, label: humanName }; the custom-field-group form multiple-select ' +
      'reads it to populate its entityTypes options. Enable/disable an entity by editing this ' +
      'value at runtime (tools/key-value admin screen) — no redeploy required.',
  },
];
// #endregion
