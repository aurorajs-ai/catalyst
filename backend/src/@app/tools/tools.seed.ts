/**
 * @aurora-catalyst-generated
 * @source blueprint/tools
 */
import { ToolsKeyValueTypeEnum } from '@api/graphql.js';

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

  /* #region tools.customFieldEntity */
  {
    id: '1c17a2d9-0b93-5b4e-83f7-784c4f2bed7b',
    name: 'tools.customFieldEntity.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '3fa94a66-7876-517c-8268-5312d78961d1',
    name: 'tools.customFieldEntity.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '9ce6674b-4c2c-56f3-b237-46145b684e7c',
    name: 'tools.customFieldEntity.create',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '6dd3ba48-1ac8-5d40-ad83-c4c1b5ddf023',
    name: 'tools.customFieldEntity.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '3bbb41f8-6c23-5ba1-81ba-b8b6fd46e945',
    name: 'tools.customFieldEntity.upsert',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '10e6a4f9-26fa-5d1f-886d-539123b4f902',
    name: 'tools.customFieldEntity.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.customFieldEntity */

  /* #region tools.mailbox */
  {
    id: 'dd7f0ef2-284c-51d9-9e29-0a70b9de055f',
    name: 'tools.mailbox.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '2adb945a-1cd2-5d80-bf14-b2b297a0410a',
    name: 'tools.mailbox.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '1e39fc4a-0932-56a0-a0ef-2edb242561ab',
    name: 'tools.mailbox.create',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '06440278-bcc1-5a20-80f1-a13bf88d5cfe',
    name: 'tools.mailbox.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '3d1079e9-4457-5eab-919a-0d6957f42dcd',
    name: 'tools.mailbox.upsert',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '4f0ba793-3ec1-5cc2-8788-045f6e96fa45',
    name: 'tools.mailbox.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.mailbox */

  /* #region tools.assistantUsagePolicy */
  {
    id: '162029d8-da41-522b-9a24-ea7f21bc0e5b',
    name: 'tools.assistantUsagePolicy.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '217770e7-6d97-57c5-9cf7-d47073d5693a',
    name: 'tools.assistantUsagePolicy.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'e12b1d08-57cf-51ad-8908-0a28b7fd24e2',
    name: 'tools.assistantUsagePolicy.create',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'bb092726-f6ea-574b-abef-607adcaa777d',
    name: 'tools.assistantUsagePolicy.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'a595f363-078c-5e87-844a-276389afe342',
    name: 'tools.assistantUsagePolicy.upsert',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '266f635a-8b07-5d29-8910-e0886dd056cc',
    name: 'tools.assistantUsagePolicy.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.assistantUsagePolicy */

  /* #region tools.assistantUsage */
  {
    id: '4a059709-3452-5172-a1c6-6b1e27a73bd8',
    name: 'tools.assistantUsage.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '3c3d9ab5-342d-53f4-9ac1-52dcd669ccf1',
    name: 'tools.assistantUsage.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '503a79ca-6578-52b7-bdd5-6fe8b15f7256',
    name: 'tools.assistantUsage.create',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'eda43cf8-398d-50bc-af2b-634e7bb2a79c',
    name: 'tools.assistantUsage.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'c63e965c-e39a-53c7-aba0-c43004085674',
    name: 'tools.assistantUsage.upsert',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '3118570c-dae6-5974-a066-2fc55a2bc26d',
    name: 'tools.assistantUsage.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.assistantUsage */

  /* #region tools.assistant */
  {
    id: '4207f390-ba65-41cc-be66-095c12abe552',
    name: 'tools.assistant.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '1b60809f-1022-4fd9-8793-08f9f6cedf7f',
    name: 'tools.assistant.ask',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.assistant */

  /* #region tools.assistantConversation */
  {
    id: 'a61ddd52-c1da-5397-b576-36f189cb24c1',
    name: 'tools.assistantConversation.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '6a617ddc-3afc-559d-afa4-f94e942ae4ce',
    name: 'tools.assistantConversation.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'afd9af3a-cd64-5b70-9cd8-d520949eeac0',
    name: 'tools.assistantConversation.create',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '232d1312-3d65-513b-920c-5edbee1d4459',
    name: 'tools.assistantConversation.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '88289ada-7563-58eb-90aa-5f4476eedc90',
    name: 'tools.assistantConversation.upsert',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'bdd815a0-874d-5f6e-ad0e-73cdd6207f57',
    name: 'tools.assistantConversation.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.assistantConversation */

  /* #region tools.fileStorage */
  {
    id: '3a70d5ad-0dea-5582-874c-d836a05fa18c',
    name: 'tools.fileStorage.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'd66ba2c9-7b5d-5406-941b-fcd06a4b107e',
    name: 'tools.fileStorage.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '655b0221-49d6-5619-b968-89e69e471117',
    name: 'tools.fileStorage.create',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '2c98640f-dd29-5031-92ad-3a582d6fbf39',
    name: 'tools.fileStorage.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '6fc16c5e-3fee-5df1-9b93-11f31959e20a',
    name: 'tools.fileStorage.upsert',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '73c20bde-75f6-580f-87ce-aa2b3f33c7f8',
    name: 'tools.fileStorage.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.fileStorage */

  /* #region tools.tableView */
  // Not a CRUD permission: the global grant to share a saved view with a tenant.
  {
    id: '5c313f33-c5f2-57f5-9a12-84e7098041fa',
    name: 'tools.tableView.share',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.tableView */

  /* #region tools.agent */
  {
    id: 'bd3c1827-1e09-570e-95ef-349cacb25dcf',
    name: 'tools.agent.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '2e857c20-e2bf-5d63-8b53-7b1d84c0ccab',
    name: 'tools.agent.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '51297373-bfb0-5583-bdcc-2f9567d8c5ef',
    name: 'tools.agent.update',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.agent */

  /* #region tools.agentMajor */
  {
    id: '9b9a8da0-a8e5-573e-b64e-7439c1836817',
    name: 'tools.agentMajor.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'a5b7fcdd-ad1e-59f9-9e20-87f267380b15',
    name: 'tools.agentMajor.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '62ff65e3-da45-52de-97c8-cbeb7cbc6fb5',
    name: 'tools.agentMajor.checkState',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.agentMajor */

  /* #region tools.agentVersion */
  {
    id: '143b35e2-c5e8-502c-90d4-64b3a9e04147',
    name: 'tools.agentVersion.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '26b01f52-5131-5483-8c71-2b4cf5a3ed74',
    name: 'tools.agentVersion.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '80cfc82b-57fc-5032-81e4-e7f0ebea83b1',
    name: 'tools.agentVersion.editDraft',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '55daa360-ffd7-59d9-b685-f12da9311aa1',
    name: 'tools.agentVersion.activate',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '75a75a79-f379-51f0-8343-7b83f34c313b',
    name: 'tools.agentVersion.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'f83e4dac-8b8b-5d7f-aea8-2f1a825f1fdf',
    name: 'tools.agentVersion.export',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '80b5e2fc-d968-59da-96a6-803c00329f2d',
    name: 'tools.agentVersion.import',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.agentVersion */

  /* #region tools.agentRun */
  {
    id: 'afcdee28-ae7c-5b60-8793-ebe6d7a3e6aa',
    name: 'tools.agentRun.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '57c6a827-c5ab-5d67-89e8-a73c537bd0a2',
    name: 'tools.agentRun.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.agentRun */

  /* #region tools.agentCase */
  {
    id: '529f079e-1f36-5775-83ac-c8c9c741244f',
    name: 'tools.agentCase.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '489eb9ef-a4ab-5bd1-a7d5-ab528756e57a',
    name: 'tools.agentCase.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '108cf32f-03f3-5b7b-b602-9cc62969d127',
    name: 'tools.agentCase.load',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '2d29167d-4791-51a8-85f6-dbe0a9fa40d8',
    name: 'tools.agentCase.delete',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.agentCase */

  /* #region tools.agentBatteryRun */
  {
    id: '69a6fefd-aeaf-5606-bbf7-5c62ed13b788',
    name: 'tools.agentBatteryRun.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'de5482b5-3298-5829-804c-7c34ea6ca368',
    name: 'tools.agentBatteryRun.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '05c74d56-6d6c-5fc8-8792-b685adb7c234',
    name: 'tools.agentBatteryRun.start',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.agentBatteryRun */

  /* #region tools.agentActivation */
  {
    id: 'ac7c0802-1303-5c06-b73c-f07d19a989bc',
    name: 'tools.agentActivation.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'c801e317-14b3-529b-b590-e3b9b1a655a7',
    name: 'tools.agentActivation.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.agentActivation */

  /* #region tools.agentCorrection */
  {
    id: '81ec57c2-f0f8-5afd-98a2-e1e442f0ee0f',
    name: 'tools.agentCorrection.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '21b2ae16-b275-5373-bf08-d7db980b4ff5',
    name: 'tools.agentCorrection.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: 'ca01b147-006a-54a7-b2ae-20de896e6cd9',
    name: 'tools.agentCorrection.review',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.agentCorrection */

  /* #region tools.agentBatteryResult */
  {
    id: '88b5e8b5-7bb2-5c16-b46b-592e6957ad14',
    name: 'tools.agentBatteryResult.access',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  {
    id: '88b9ecf8-6b7f-5b27-8aa5-72d1bd38dab0',
    name: 'tools.agentBatteryResult.get',
    boundedContextId: '350811ee-8f03-5cec-b081-f31ed63ad9cb',
    roleIds: [],
  },
  /* #endregion tools.agentBatteryResult */
];

// #region AI customizations — tools.assistant key-values, seeded through TOOLS_KEY_VALUE_SEEDER
export const keyValues = [
  {
    id: '0085182d-a69a-4266-8915-275d9a49061a',
    key: 'tools.assistant.isEnabled',
    type: ToolsKeyValueTypeEnum.BOOLEAN,
    value: null,
    isCached: true,
    isActive: true,
    description: 'Assistant master switch. Null or false keeps the assistant off.',
  },
  {
    id: 'c02c892b-849d-4339-947c-70de277fa5ed',
    key: 'tools.assistant.monthlyTokenCap',
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: null,
    isCached: true,
    isActive: true,
    description: 'Global monthly token cap across all accounts. Null means no global cap.',
  },
  {
    id: '6cd416ca-fc32-47e8-bbc2-88a2d4c4c63f',
    key: 'tools.assistant.conversationRetentionDays',
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: '90',
    isCached: true,
    isActive: true,
    description:
      'Days a stored assistant conversation turn is kept before the daily purge deletes it. Null deletes nothing.',
  },
  {
    id: 'ab6a4d23-5162-4cd4-97de-870ebe6ce6b6',
    key: 'tools.assistant.maxQuestionLength',
    type: ToolsKeyValueTypeEnum.NUMBER,
    value: '2000',
    isCached: true,
    isActive: true,
    description:
      'Maximum characters of a question to the assistant; a longer one is refused before any cost. Null means no limit.',
  },
  {
    id: 'e6e29281-8af4-4973-a5b0-41722468d4c2',
    key: 'tools.assistant.model',
    type: ToolsKeyValueTypeEnum.STRING,
    value: 'claude-haiku-5-5',
    isCached: true,
    isActive: true,
    description:
      'Model id the assistant provider is asked to use. Null or empty makes every question fail until set.',
  },
  {
    id: 'f098e722-5066-425a-8f07-4e655ff23d72',
    key: 'tools.assistant.models',
    type: ToolsKeyValueTypeEnum.OBJECT,
    value: JSON.stringify({
      'claude-haiku-5-5': { hosting: 'HOSTED', inputPricePerMTok: 0.1, outputPricePerMTok: 0.5 },
      'google/gemma-4-e4b': { hosting: 'SELF_HOSTED', inputPricePerMTok: 0, outputPricePerMTok: 0 },
      'google/gemma-4-26b-a4b-qat': {
        hosting: 'SELF_HOSTED',
        inputPricePerMTok: 0,
        outputPricePerMTok: 0,
      },
      'qwen/qwen3.8-27b': { hosting: 'SELF_HOSTED', inputPricePerMTok: 0, outputPricePerMTok: 0 },
      'qwen/qwen3.6-35b-a3b': {
        hosting: 'SELF_HOSTED',
        inputPricePerMTok: 0,
        outputPricePerMTok: 0,
      },
    }),
    isCached: true,
    isActive: true,
    description:
      'Map by model id of the models the assistant may answer with: hosting (HOSTED or SELF_HOSTED) and input and output price per million tokens. Every stored turn takes its hosting and estimated cost from here; a model absent from the map leaves both empty. Edit by hand; the seed never overwrites it.',
  },
  {
    id: '05c1227c-f506-4574-a61a-26e08165634b',
    key: 'tools.assistant.isPushToTalkEnabled',
    type: ToolsKeyValueTypeEnum.BOOLEAN,
    value: null,
    isCached: true,
    isActive: true,
    description:
      'Offers push-to-talk voice input in the assistant chat. Anything but true keeps it off.',
  },
  {
    id: '382bdae0-8848-403b-a024-e15515faa6a8',
    key: 'tools.assistant.isHandsFreeEnabled',
    type: ToolsKeyValueTypeEnum.BOOLEAN,
    value: null,
    isCached: true,
    isActive: true,
    description:
      'Offers hands-free voice input in the assistant chat. Anything but true keeps it off.',
  },
  {
    id: '1e1875d5-b204-4a48-857f-ddc0c5bb9395',
    key: 'tools.assistant.voiceId',
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: true,
    isActive: true,
    description:
      'ElevenLabs voice id the assistant speaks with. Null or empty makes speech fail until set.',
  },
];
// #endregion
