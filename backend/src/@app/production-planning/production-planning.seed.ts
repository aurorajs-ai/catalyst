/**
 * @aurora-catalyst-generated
 * @source cliter/production-planning
 */
import { ToolsKeyValueTypeEnum } from '@api/graphql.js';
import { ProductionPlanningKeysEnum } from '@app/production-planning/shared/index.js';

export const boundedContexts = [
  {
    id: '4a251839-daee-50c9-923c-9ac95e8a149c',
    name: 'Production Planning',
    root: 'production-planning',
    sort: 0,
    isActive: true,
  },
];

// #region AI customizations — fixed process ids, ported verbatim from legacy
// `aurora/backend/src/@app/production-planning/production-planning.seed.ts`.
// `shared/process.ts` references INITIAL_WEIGHING_PROCESS_ID / PRIMARY_CONDITIONING_PROCESS_ID
// by these exact ids (D3).
export const processes = [
  {
    id: '25ba9fdc-f748-4e03-bbb8-8d9596a6e2be',
    name: 'Pesada inicial',
    isWeightRequired: true,
    isEquipmentRequired: false,
  },
  {
    id: '3d6e71d2-74a8-4eb1-8fb0-014bd798429f',
    name: 'Compactar',
    isWeightRequired: true,
    isEquipmentRequired: true,
  },
  {
    id: '8cfe0506-8628-4d10-86f8-ea0e516e312c',
    name: 'Granular',
    isWeightRequired: true,
    isEquipmentRequired: true,
  },
  {
    id: 'e8925a83-38b5-4dfe-ac40-abc9b9368c7b',
    name: 'Tamizar',
    isWeightRequired: true,
    isEquipmentRequired: true,
  },
  {
    id: '6ff1d2d4-f9a6-4a32-96d2-385bbe851fce',
    name: 'Tamizar manualmente',
    isWeightRequired: true,
    isEquipmentRequired: true,
  },
  {
    id: 'e690e1d6-0ee6-4c2f-b68b-3d706470e642',
    name: 'Mezclar',
    isWeightRequired: true,
    isEquipmentRequired: true,
  },
  {
    id: '00712054-fda7-4654-a67b-1ad6cc73703f',
    name: 'Moler',
    isWeightRequired: true,
    isEquipmentRequired: true,
  },
  {
    id: 'ef8745d8-c9af-4983-8656-6a4ad4e7fb97',
    name: 'Acondicionamiento primario',
    isWeightRequired: true,
    isEquipmentRequired: false,
  },
  {
    id: '9739addd-adc7-4df0-9ff0-8a0dbf2564d5',
    name: 'Acondicionamiento secundario',
    isWeightRequired: false,
    isEquipmentRequired: false,
  },
  {
    id: 'e564eaaf-8da5-4026-9eb9-d8b6c0b4b772',
    name: 'Limpieza',
    isWeightRequired: false,
    isEquipmentRequired: false,
  },
  {
    id: '97833e74-f839-47c4-9875-1e07563ed594',
    name: 'Montaje',
    isWeightRequired: false,
    isEquipmentRequired: false,
  },
];
// #endregion

export const permissions = [
  {
    id: '1657e9b1-84b9-5c4a-885d-549b0c8ebff2',
    name: 'productionPlanning.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },

  /* #region productionPlanning.productionCenter */
  {
    id: '4840c7b7-c4f0-5804-a566-27aa3406454a',
    name: 'productionPlanning.productionCenter.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'ccfb18bb-f7d6-5372-acf2-295b31e3b05e',
    name: 'productionPlanning.productionCenter.get',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '775a386a-ceaa-5aed-b24e-d5007942755d',
    name: 'productionPlanning.productionCenter.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '391ff6e4-aaa8-5be8-8116-db77ca6fd32c',
    name: 'productionPlanning.productionCenter.update',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'b8b9b82c-3a7f-5314-8a4a-304b9bcebfe0',
    name: 'productionPlanning.productionCenter.upsert',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '1a6675da-601f-5849-8869-0c78c6c058ba',
    name: 'productionPlanning.productionCenter.delete',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.productionCenter */

  /* #region productionPlanning.room */
  {
    id: '7b77fca7-25dd-5bf9-be62-a6356b07d252',
    name: 'productionPlanning.room.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'f577b594-8d43-5b9c-aac6-898c2ad327fe',
    name: 'productionPlanning.room.get',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '224ea276-06ab-5af0-9cbe-6f2ccc85d4a6',
    name: 'productionPlanning.room.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'b84903d8-ace8-53ef-8bfe-6382a87f0b42',
    name: 'productionPlanning.room.update',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'fdb582a7-8153-5d47-9237-06a76f57f986',
    name: 'productionPlanning.room.upsert',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '5bf4d9d7-6a7f-5405-aac1-d61e1da985cd',
    name: 'productionPlanning.room.delete',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.room */

  /* #region productionPlanning.product */
  {
    id: 'ad1c5197-7421-50cd-9728-2faa296d713f',
    name: 'productionPlanning.product.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '624deead-cf2c-5cf4-bf43-9d2850fc8a1a',
    name: 'productionPlanning.product.get',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '233bf98d-de5f-5c3c-80e0-65478c118caf',
    name: 'productionPlanning.product.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '434879a0-2e00-502d-b3b7-c19d4f5685ff',
    name: 'productionPlanning.product.update',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'ac3560f9-9074-52a7-9461-734849590f95',
    name: 'productionPlanning.product.upsert',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '3a16a578-d823-5fc0-95f0-207a1a471d7b',
    name: 'productionPlanning.product.delete',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.product */

  /* #region productionPlanning.process */
  {
    id: '8795018f-3b57-5f48-811e-645be89c5aba',
    name: 'productionPlanning.process.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'f1098b25-5764-5945-9b45-6b129b7cb262',
    name: 'productionPlanning.process.get',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'df67e543-7cae-54da-b410-7e8bc3b58f10',
    name: 'productionPlanning.process.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '04fe931d-0b43-50b1-b759-e255cdd40356',
    name: 'productionPlanning.process.update',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '58972f13-96ec-5560-b970-c408e2e8f5a7',
    name: 'productionPlanning.process.upsert',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'c057aa5f-bc82-5bd5-9b4b-8a62f55ea352',
    name: 'productionPlanning.process.delete',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.process */

  /* #region productionPlanning.issueType */
  {
    id: 'e45c09cf-d0f7-52b0-9536-8ccc04f8a582',
    name: 'productionPlanning.issueType.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '44c7b2f4-992d-5140-9e18-a679a57d20ae',
    name: 'productionPlanning.issueType.get',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'a96b0617-07c1-5ced-8b25-5aca0f9d4b16',
    name: 'productionPlanning.issueType.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '985fc6bc-09ba-59d3-98f3-bcad8649de89',
    name: 'productionPlanning.issueType.update',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '9cf47f10-7075-5f0b-83a2-93be1f1d8fdf',
    name: 'productionPlanning.issueType.upsert',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '1d0ffc17-1df4-5aa1-8275-377a127d24f2',
    name: 'productionPlanning.issueType.delete',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.issueType */

  /* #region productionPlanning.equipment */
  {
    id: '8437242e-1f16-5842-9c1d-9439480a6b7f',
    name: 'productionPlanning.equipment.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '4cc4f99a-774e-5d15-b2f1-fcef8ee0b656',
    name: 'productionPlanning.equipment.get',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '6df7d516-e9ba-521d-a385-4296255db71e',
    name: 'productionPlanning.equipment.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'cc0abc86-9f6e-59e1-9392-3e97afc2ca4c',
    name: 'productionPlanning.equipment.update',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '69394177-b1fb-5b71-aa52-aa926989b13d',
    name: 'productionPlanning.equipment.upsert',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'ed5151e2-a796-5a13-a9a3-2eb1df5baaab',
    name: 'productionPlanning.equipment.delete',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.equipment */

  /* #region productionPlanning.equipmentFormat */
  {
    id: '719c59cc-600c-53bc-aa10-7f7529f159a4',
    name: 'productionPlanning.equipmentFormat.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'c0884c06-3f15-55fd-9b7e-7a786945b71a',
    name: 'productionPlanning.equipmentFormat.get',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'e5d6217f-342a-5620-82d6-d640f7ed17aa',
    name: 'productionPlanning.equipmentFormat.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '0802e8b6-0ea8-5ffa-bf82-6e197f2ef4ee',
    name: 'productionPlanning.equipmentFormat.update',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'e8d11db3-d496-514b-aeeb-cf7e33647534',
    name: 'productionPlanning.equipmentFormat.upsert',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'a8477bf0-6c8f-5f85-a814-7bba5d79e087',
    name: 'productionPlanning.equipmentFormat.delete',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.equipmentFormat */

  /* #region productionPlanning.productionOrderHeader */
  {
    id: '4d54fd33-ec05-5411-9f07-4d00193fedbb',
    name: 'productionPlanning.productionOrderHeader.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '91864c5e-83bb-5deb-b586-b6e343a877b1',
    name: 'productionPlanning.productionOrderHeader.get',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'ed38bd7d-a54b-5b3e-b148-90dda8d0746d',
    name: 'productionPlanning.productionOrderHeader.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'c43a0e24-9630-51e6-bc40-10c7832d6ccd',
    name: 'productionPlanning.productionOrderHeader.update',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '38f64cf6-ae80-5055-ae2c-ee138de8f593',
    name: 'productionPlanning.productionOrderHeader.upsert',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '08f20bec-4f62-5836-82ae-dcdbb9d5c4d8',
    name: 'productionPlanning.productionOrderHeader.delete',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.productionOrderHeader */

  /* #region productionPlanning.productionOrderPosition */
  {
    id: '56c849f7-58b1-5f8f-8057-1ca66dc25f63',
    name: 'productionPlanning.productionOrderPosition.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'd936753c-e996-5ba9-9813-008c34b602e3',
    name: 'productionPlanning.productionOrderPosition.get',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '92b9f4e5-b83d-55ff-8684-5efbf9002910',
    name: 'productionPlanning.productionOrderPosition.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '906c1455-964c-5580-9b0d-05a093b5112f',
    name: 'productionPlanning.productionOrderPosition.update',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '29a117a4-d43e-5dbd-9952-4f7f62e012e8',
    name: 'productionPlanning.productionOrderPosition.upsert',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '37a8949c-7cc3-58d4-a90b-f623628a1265',
    name: 'productionPlanning.productionOrderPosition.delete',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.productionOrderPosition */

  /* #region productionPlanning.productionOrderPositionEvent */
  {
    id: 'fc628973-6253-50dd-a3cd-57034bcf28da',
    name: 'productionPlanning.productionOrderPositionEvent.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '38c68223-d927-5a7c-ac29-f86419ecd9a5',
    name: 'productionPlanning.productionOrderPositionEvent.get',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '3da87804-6810-5492-aa68-5fe56d40b50e',
    name: 'productionPlanning.productionOrderPositionEvent.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'bc55ef38-b6ab-57b5-9e0f-f32fc603148a',
    name: 'productionPlanning.productionOrderPositionEvent.update',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'f3a1b924-4a5c-555e-9072-160ae707b45c',
    name: 'productionPlanning.productionOrderPositionEvent.upsert',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'b78eec27-ed89-577c-8c3b-895c68ae8836',
    name: 'productionPlanning.productionOrderPositionEvent.delete',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.productionOrderPositionEvent */

  // #region AI customizations — permisos de superficies hand-written (D3):
  // navegación (master/planner/productionDashboard) y pivot completo
  // (get/update no existían en legacy, requeridos por los resolvers/controllers
  // generados por catalyst generate para account-production-order-position).
  /* #region productionPlanning.master */
  {
    id: 'a296a441-7983-4e7c-8eeb-6b288084be19',
    name: 'productionPlanning.master.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.master */

  /* #region productionPlanning.planner */
  {
    id: '0d16bcce-6dba-4287-9e73-4b6de8feb056',
    name: 'productionPlanning.planner.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.planner */

  /* #region productionPlanning.productionDashboard */
  {
    id: 'd1c8e5b7-9c3a-4c9b-9f0c-8a1e5f6b7a2e',
    name: 'productionPlanning.productionDashboard.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.productionDashboard */

  /* #region productionPlanning.accountProductionOrderPosition */
  {
    id: '5f1b6361-9331-469c-9e8f-0f36dfaa6902',
    name: 'productionPlanning.accountProductionOrderPosition.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '9f16f723-954a-4cbb-8ba1-00c6930b98e1',
    name: 'productionPlanning.accountProductionOrderPosition.get',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '060dc0e9-b2ba-43cb-917e-513ae6cabec1',
    name: 'productionPlanning.accountProductionOrderPosition.update',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '0d0305d6-539e-4a27-9c98-e593526d5dc4',
    name: 'productionPlanning.accountProductionOrderPosition.delete',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.accountProductionOrderPosition */
  // #endregion

  /* #region productionPlanning.equipmentProcess */
  {
    id: '0fdf4c51-1af9-59bc-9423-62f98dcbabd9',
    name: 'productionPlanning.equipmentProcess.access',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '4f4fffa8-5c76-5eac-931d-0e7d55264394',
    name: 'productionPlanning.equipmentProcess.get',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '3c283b32-61ae-5632-a767-f644c89b756a',
    name: 'productionPlanning.equipmentProcess.create',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '62d0598f-f4f1-5765-a1b5-3107bb77a07b',
    name: 'productionPlanning.equipmentProcess.update',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: 'acc13d10-1b2f-561b-b8cb-cac5f1f5f29c',
    name: 'productionPlanning.equipmentProcess.upsert',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  {
    id: '573107dc-8fb4-582c-a8cc-fdf80a7d4043',
    name: 'productionPlanning.equipmentProcess.delete',
    boundedContextId: '4a251839-daee-50c9-923c-9ac95e8a149c',
    roleIds: [],
  },
  /* #endregion productionPlanning.equipmentProcess */
];

// #region AI customizations — key-value seed (D5, exento de TDD): rol de operario
export const keyValues = [
  {
    id: 'c29d64a8-dbae-44a6-9d73-3b399945c437',
    key: ProductionPlanningKeysEnum.PRODUCTION_PLANNING_OPERATOR_ROLE_ID,
    type: ToolsKeyValueTypeEnum.STRING,
    value: null,
    isCached: true,
    isActive: true,
    description: 'Role ID for the operator',
  },
];
// #endregion
