/**
 * @aurora-catalyst-generated
 * @source blueprint/reporting
 */
export const boundedContexts = [
  {
    id: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    name: 'Reporting',
    root: 'reporting',
    sort: 0,
    isActive: true,
  },
];

/* #region customizations */
/**
 * Default report-category palette, seeded INSERT-ONLY (never overwritten on reboot —
 * see `ReportingSeedReportCategoriesService`). `report-category` is an operator-editable
 * CRUD entity (`reporting.reportCategory.update` permission exists above), NOT a
 * code-owned `isSystem` row: this array is the INITIAL seed, not an authoritative
 * source the boot re-imposes. Ids are deterministic (uuidv5 of
 * `reporting.reportCategory.<name>`, same namespace as `boundedContexts`/`permissions`
 * above) so re-seeding is a no-op for already-present categories. Colors come from the
 * design-handoff palette (§7 of refine-reporting-catalog-and-categories).
 */
export const reportCategories = [
  { id: '4926ca88-4693-5e11-8bb5-9ea37939c057', name: 'Ventas', color: '#f97316' },
  { id: 'a1d33605-60f0-50bf-aa72-8522f5631e39', name: 'Finanzas', color: '#16a34a' },
  { id: '65d98849-30a3-5368-8dab-08e6b463f05b', name: 'RRHH', color: '#8b5cf6' },
  { id: 'f118d6ff-a377-508c-b118-14d394dcf59c', name: 'Operaciones', color: '#3b82f6' },
  { id: '46ecd5b0-245b-5325-88cb-8e8a1da7e151', name: 'Marketing', color: '#ec4899' },
  { id: '5ab00feb-0a17-5320-aa73-1ebecf6d46b1', name: 'System', color: '#71717a' },
  { id: '4ee211c8-0643-5cb2-b37b-19342e6b7f0e', name: 'IAM', color: '#6366f1' },
  { id: '1914c70a-1c66-5650-a3bb-27a4e9e72464', name: 'Producción', color: '#0d9488' },
];
/* #endregion customizations */

export const permissions = [
  {
    id: '2014e7ba-f244-5730-9774-1b1a33c7b4f2',
    name: 'reporting.access',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },

  /* #region customizations */
  {
    id: 'c603619b-c15c-52b2-a060-2fb3fcbbc24e',
    name: 'reporting.reportManager.access',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  // End-user permission gating the catalog, execute-report and toggle-report-favorite
  // (precedent: hub.launchpad.access). The generic `reporting.report.*` permissions stay
  // admin-only because the generic report endpoints do not filter by account or tenant.
  {
    id: '7b1e4c52-9d3a-4f60-8a2e-5c6d0f91b3e8',
    name: 'reporting.catalog.access',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  /* #endregion customizations */

  /* #region reporting.report */
  {
    id: 'd2d0b5a9-2900-5728-b7b0-c52dbc5a1f72',
    name: 'reporting.report.access',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: 'ff157af0-4e8e-5595-8226-162d7cd04d22',
    name: 'reporting.report.get',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: '07c157dc-f78d-51a9-9c0e-898be4085353',
    name: 'reporting.report.create',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: '0fba7bb4-b3af-5928-b9cc-2a65258e69dd',
    name: 'reporting.report.update',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: '8713b56a-c4cb-5f91-9691-a979db68cacc',
    name: 'reporting.report.upsert',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: 'd35defc4-2c13-5de8-b542-49d35b1d77c2',
    name: 'reporting.report.delete',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  /* #endregion reporting.report */

  /* #region reporting.reportCategory */
  {
    id: '44411e9b-0f75-5925-8e04-8385e0c00030',
    name: 'reporting.reportCategory.access',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: '2e433337-d5c0-524f-a9f4-ca2b1c934499',
    name: 'reporting.reportCategory.get',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: '868b5194-b06f-5a35-b2ec-23a383e48108',
    name: 'reporting.reportCategory.create',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: '05c37901-d68b-5bd6-a49f-8b89bbbc26ee',
    name: 'reporting.reportCategory.update',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: '558a4f39-74c8-5e9c-a6d8-81eba8a9affc',
    name: 'reporting.reportCategory.upsert',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: 'a2f78083-1acd-5f54-9d53-4871e51c1364',
    name: 'reporting.reportCategory.delete',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  /* #endregion reporting.reportCategory */

  /* #region reporting.reportFavorite */
  {
    id: 'e9eebca0-5728-52ba-ac7a-79c702a3507d',
    name: 'reporting.reportFavorite.access',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: '6a2fae5e-3c7c-59de-8d42-15c99b849b12',
    name: 'reporting.reportFavorite.get',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: '6639fed6-f9a8-5325-838f-45d5f7948245',
    name: 'reporting.reportFavorite.create',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: 'a69ccd43-74eb-5788-88f8-f1b617beb433',
    name: 'reporting.reportFavorite.update',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: '5a293bd6-9334-5a70-b727-8e8a26d09c63',
    name: 'reporting.reportFavorite.upsert',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  {
    id: '31fe2f87-852c-5848-8d7d-66a13d980867',
    name: 'reporting.reportFavorite.delete',
    boundedContextId: '20bbb86f-d350-51f5-8f84-d7d90afe6d5f',
    roleIds: [],
  },
  /* #endregion reporting.reportFavorite */
];
