
/*
 * -------------------------------------------------------
 * THIS FILE WAS AUTOMATICALLY GENERATED (DO NOT MODIFY)
 * -------------------------------------------------------
 */

/* tslint:disable */
/* eslint-disable */

export enum IamAccountTypeEnum {
    USER = "USER",
    SERVICE = "SERVICE"
}

export enum NorthwindShipmentStatusEnum {
    SUCCESS = "SUCCESS",
    FAIL = "FAIL"
}

export enum OAuthClientGrantTypeEnum {
    AUTHORIZATION_CODE = "AUTHORIZATION_CODE",
    CLIENT_CREDENTIALS = "CLIENT_CREDENTIALS",
    PASSWORD = "PASSWORD",
    REFRESH_TOKEN = "REFRESH_TOKEN"
}

export enum OAuthCredentialGrantTypeEnum {
    PASSWORD = "PASSWORD",
    REFRESH_TOKEN = "REFRESH_TOKEN",
    AUTHORIZATION_CODE = "AUTHORIZATION_CODE"
}

export enum SapIntegrationSapEventLogStatusEnum {
    RECEIVED = "RECEIVED",
    PROCESSED = "PROCESSED",
    DEAD_LETTERED = "DEAD_LETTERED"
}

export enum SapIntegrationSapSyncErrorSourceEnum {
    EVENT_MESH = "EVENT_MESH",
    POLLING = "POLLING"
}

export enum SapIntegrationSapSyncErrorStageEnum {
    FETCH = "FETCH",
    PROJECT = "PROJECT"
}

export enum ToolsKeyValueTypeEnum {
    ARRAY = "ARRAY",
    BOOLEAN = "BOOLEAN",
    DATE = "DATE",
    NUMBER = "NUMBER",
    OBJECT = "OBJECT",
    SECRET = "SECRET",
    STRING = "STRING",
    TIME = "TIME",
    TIMESTAMP = "TIMESTAMP"
}

export enum ToolsProcedureTypeEnum {
    FUNCTION = "FUNCTION",
    PROCEDURE = "PROCEDURE",
    TRIGGER = "TRIGGER"
}

export enum CoreLangDir {
    LTR = "LTR",
    RTL = "RTL"
}

export enum CoreSearchKeyLang {
    id = "id",
    iso6392 = "iso6392",
    iso6393 = "iso6393",
    ietf = "ietf"
}

export interface DashboardCreateLayoutItemInput {
    id: string;
    layoutId: string;
    widgetId: GraphQLString;
    x: GraphQLInt;
    y: GraphQLInt;
    cols: GraphQLInt;
    rows: GraphQLInt;
    sort?: Nullable<GraphQLInt>;
}

export interface DashboardUpdateLayoutItemByIdInput {
    id: string;
    layoutId?: Nullable<string>;
    widgetId?: Nullable<GraphQLString>;
    x?: Nullable<GraphQLInt>;
    y?: Nullable<GraphQLInt>;
    cols?: Nullable<GraphQLInt>;
    rows?: Nullable<GraphQLInt>;
    sort?: Nullable<GraphQLInt>;
}

export interface DashboardUpdateLayoutItemsInput {
    id?: Nullable<string>;
    layoutId?: Nullable<string>;
    widgetId?: Nullable<GraphQLString>;
    x?: Nullable<GraphQLInt>;
    y?: Nullable<GraphQLInt>;
    cols?: Nullable<GraphQLInt>;
    rows?: Nullable<GraphQLInt>;
    sort?: Nullable<GraphQLInt>;
}

export interface DashboardCreateLayoutInput {
    id: string;
    accountId?: Nullable<string>;
    roleId?: Nullable<string>;
    name?: Nullable<GraphQLString>;
}

export interface DashboardUpdateLayoutByIdInput {
    id: string;
    accountId?: Nullable<string>;
    roleId?: Nullable<string>;
    name?: Nullable<GraphQLString>;
}

export interface DashboardUpdateLayoutsInput {
    id?: Nullable<string>;
    accountId?: Nullable<string>;
    roleId?: Nullable<string>;
    name?: Nullable<GraphQLString>;
}

export interface DashboardSaveMyLayoutItemInput {
    id?: Nullable<string>;
    widgetId: GraphQLString;
    x: GraphQLInt;
    y: GraphQLInt;
    cols: GraphQLInt;
    rows: GraphQLInt;
    sort?: Nullable<GraphQLInt>;
}

export interface DashboardSaveMyLayoutInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    items: DashboardSaveMyLayoutItemInput[];
}

export interface HubCreateAppAccountInput {
    appId: string;
    accountId: string;
    isFavorite: GraphQLBoolean;
    x?: Nullable<GraphQLInt>;
    y?: Nullable<GraphQLInt>;
}

export interface HubUpdateAppAccountByIdInput {
    appId: string;
    accountId: string;
    isFavorite?: Nullable<GraphQLBoolean>;
    x?: Nullable<GraphQLInt>;
    y?: Nullable<GraphQLInt>;
}

export interface HubUpdateAppsAccountsInput {
    appId?: Nullable<string>;
    accountId?: Nullable<string>;
    isFavorite?: Nullable<GraphQLBoolean>;
    x?: Nullable<GraphQLInt>;
    y?: Nullable<GraphQLInt>;
}

export interface HubCreateAppInput {
    id: string;
    code: GraphQLString;
    name: GraphQLString;
    description?: Nullable<GraphQLString>;
    url: GraphQLString;
    icon?: Nullable<GraphQLString>;
    color?: Nullable<GraphQLString>;
    sort?: Nullable<GraphQLInt>;
    applicationId: string;
    redirectUri: GraphQLString;
    isActive: GraphQLBoolean;
}

export interface HubUpdateAppByIdInput {
    id: string;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    description?: Nullable<GraphQLString>;
    url?: Nullable<GraphQLString>;
    icon?: Nullable<GraphQLString>;
    color?: Nullable<GraphQLString>;
    sort?: Nullable<GraphQLInt>;
    applicationId?: Nullable<string>;
    isActive?: Nullable<GraphQLBoolean>;
}

export interface HubUpdateAppsInput {
    id?: Nullable<string>;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    description?: Nullable<GraphQLString>;
    url?: Nullable<GraphQLString>;
    icon?: Nullable<GraphQLString>;
    color?: Nullable<GraphQLString>;
    sort?: Nullable<GraphQLInt>;
    applicationId?: Nullable<string>;
    isActive?: Nullable<GraphQLBoolean>;
}

export interface HubToggleFavoriteAppInput {
    appId: string;
}

export interface HubSaveMyLaunchpadLayoutItemInput {
    appId: string;
    isFavorite: GraphQLBoolean;
    x?: Nullable<GraphQLInt>;
    y?: Nullable<GraphQLInt>;
}

export interface HubSaveMyLaunchpadLayoutInput {
    items: HubSaveMyLaunchpadLayoutItemInput[];
}

export interface IamCreateAccountInput {
    id: string;
    type: IamAccountTypeEnum;
    code?: Nullable<GraphQLString>;
    email?: Nullable<GraphQLString>;
    username: GraphQLString;
    isActive: GraphQLBoolean;
    clientId: string;
    tags?: Nullable<GraphQLString[]>;
    scopes?: Nullable<GraphQLString[]>;
    dApplicationCodes: GraphQLString[];
    dPermissions: JSON;
    dTenants: string[];
    meta?: Nullable<JSON>;
    roleIds?: Nullable<string[]>;
    tenantIds?: Nullable<string[]>;
    hasAddChildTenants?: Nullable<GraphQLBoolean>;
    user?: Nullable<IamCreateUserInput>;
}

export interface IamUpdateAccountByIdInput {
    id: string;
    type?: Nullable<IamAccountTypeEnum>;
    code?: Nullable<GraphQLString>;
    email?: Nullable<GraphQLString>;
    username?: Nullable<GraphQLString>;
    isActive?: Nullable<GraphQLBoolean>;
    clientId?: Nullable<string>;
    tags?: Nullable<GraphQLString[]>;
    scopes?: Nullable<GraphQLString[]>;
    dApplicationCodes?: Nullable<GraphQLString[]>;
    dPermissions?: Nullable<JSON>;
    dTenants?: Nullable<string[]>;
    meta?: Nullable<JSON>;
    roleIds?: Nullable<string[]>;
    tenantIds?: Nullable<string[]>;
    hasAddChildTenants?: Nullable<GraphQLBoolean>;
    user?: Nullable<IamUpdateUserByIdInput>;
}

export interface IamUpdateAccountsInput {
    id?: Nullable<string>;
    type?: Nullable<IamAccountTypeEnum>;
    code?: Nullable<GraphQLString>;
    email?: Nullable<GraphQLString>;
    username?: Nullable<GraphQLString>;
    isActive?: Nullable<GraphQLBoolean>;
    clientId?: Nullable<string>;
    tags?: Nullable<GraphQLString[]>;
    scopes?: Nullable<GraphQLString[]>;
    dApplicationCodes?: Nullable<GraphQLString[]>;
    dPermissions?: Nullable<JSON>;
    dTenants?: Nullable<string[]>;
    meta?: Nullable<JSON>;
    roleIds?: Nullable<string[]>;
    tenantIds?: Nullable<string[]>;
    user?: Nullable<IamUpdateUsersInput>;
}

export interface IamCreateBoundedContextInput {
    id: string;
    name: GraphQLString;
    root: GraphQLString;
    sort?: Nullable<GraphQLInt>;
    isActive: GraphQLBoolean;
}

export interface IamUpdateBoundedContextByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
    root?: Nullable<GraphQLString>;
    sort?: Nullable<GraphQLInt>;
    isActive?: Nullable<GraphQLBoolean>;
}

export interface IamUpdateBoundedContextsInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    root?: Nullable<GraphQLString>;
    sort?: Nullable<GraphQLInt>;
    isActive?: Nullable<GraphQLBoolean>;
}

export interface IamCreatePermissionRoleInput {
    permissionId: string;
    roleId: string;
}

export interface IamUpdatePermissionRoleByIdInput {
    permissionId: string;
    roleId: string;
}

export interface IamUpdatePermissionsRolesInput {
    permissionId?: Nullable<string>;
    roleId?: Nullable<string>;
}

export interface IamCreatePermissionInput {
    id: string;
    name: GraphQLString;
    boundedContextId: string;
    roleIds?: Nullable<string[]>;
}

export interface IamUpdatePermissionByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
    boundedContextId?: Nullable<string>;
    roleIds?: Nullable<string[]>;
}

export interface IamUpdatePermissionsInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    boundedContextId?: Nullable<string>;
    roleIds?: Nullable<string[]>;
}

export interface IamCreateRoleAccountInput {
    roleId: string;
    accountId: string;
}

export interface IamUpdateRoleAccountByIdInput {
    roleId: string;
    accountId: string;
}

export interface IamUpdateRolesAccountsInput {
    roleId?: Nullable<string>;
    accountId?: Nullable<string>;
}

export interface IamCreateRoleInput {
    id: string;
    name: GraphQLString;
    code?: Nullable<GraphQLString>;
    defaultRedirection?: Nullable<GraphQLString>;
    hasHiddenVerticalNavigation?: Nullable<GraphQLBoolean>;
    isMaster: GraphQLBoolean;
    permissionIds?: Nullable<string[]>;
    accountIds?: Nullable<string[]>;
}

export interface IamUpdateRoleByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
    code?: Nullable<GraphQLString>;
    defaultRedirection?: Nullable<GraphQLString>;
    hasHiddenVerticalNavigation?: Nullable<GraphQLBoolean>;
    isMaster?: Nullable<GraphQLBoolean>;
    permissionIds?: Nullable<string[]>;
    accountIds?: Nullable<string[]>;
}

export interface IamUpdateRolesInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    code?: Nullable<GraphQLString>;
    defaultRedirection?: Nullable<GraphQLString>;
    hasHiddenVerticalNavigation?: Nullable<GraphQLBoolean>;
    isMaster?: Nullable<GraphQLBoolean>;
    permissionIds?: Nullable<string[]>;
    accountIds?: Nullable<string[]>;
}

export interface IamCreateTagInput {
    id: string;
    name: GraphQLString;
}

export interface IamUpdateTagByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
}

export interface IamUpdateTagsInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
}

export interface IamCreateTenantAccountInput {
    tenantId: string;
    accountId: string;
}

export interface IamUpdateTenantAccountByIdInput {
    tenantId: string;
    accountId: string;
}

export interface IamUpdateTenantsAccountsInput {
    tenantId?: Nullable<string>;
    accountId?: Nullable<string>;
}

export interface IamCreateTenantInput {
    id: string;
    parentId?: Nullable<string>;
    name: GraphQLString;
    code?: Nullable<GraphQLString>;
    logo?: Nullable<JSON>;
    isActive: GraphQLBoolean;
    meta?: Nullable<JSON>;
    accountIds?: Nullable<string[]>;
}

export interface IamUpdateTenantByIdInput {
    id: string;
    parentId?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    code?: Nullable<GraphQLString>;
    logo?: Nullable<JSON>;
    isActive?: Nullable<GraphQLBoolean>;
    meta?: Nullable<JSON>;
    accountIds?: Nullable<string[]>;
}

export interface IamUpdateTenantsInput {
    id?: Nullable<string>;
    parentId?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    code?: Nullable<GraphQLString>;
    logo?: Nullable<JSON>;
    isActive?: Nullable<GraphQLBoolean>;
    meta?: Nullable<JSON>;
    accountIds?: Nullable<string[]>;
}

export interface IamCreateUserInput {
    id: string;
    accountId: string;
    name: GraphQLString;
    surname?: Nullable<GraphQLString>;
    avatar?: Nullable<GraphQLString>;
    mobile?: Nullable<GraphQLString>;
    langId?: Nullable<string>;
    password: GraphQLString;
    isTwoFactorAuthenticationEnabled: GraphQLBoolean;
    twoFactorAuthenticationSecret?: Nullable<GraphQLString>;
    rememberToken?: Nullable<GraphQLString>;
    meta?: Nullable<JSON>;
}

export interface IamUpdateUserByIdInput {
    id: string;
    accountId?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    surname?: Nullable<GraphQLString>;
    avatar?: Nullable<GraphQLString>;
    mobile?: Nullable<GraphQLString>;
    langId?: Nullable<string>;
    password?: Nullable<GraphQLString>;
    isTwoFactorAuthenticationEnabled?: Nullable<GraphQLBoolean>;
    twoFactorAuthenticationSecret?: Nullable<GraphQLString>;
    rememberToken?: Nullable<GraphQLString>;
    meta?: Nullable<JSON>;
}

export interface IamUpdateUsersInput {
    id?: Nullable<string>;
    accountId?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    surname?: Nullable<GraphQLString>;
    avatar?: Nullable<GraphQLString>;
    mobile?: Nullable<GraphQLString>;
    langId?: Nullable<string>;
    password?: Nullable<GraphQLString>;
    isTwoFactorAuthenticationEnabled?: Nullable<GraphQLBoolean>;
    twoFactorAuthenticationSecret?: Nullable<GraphQLString>;
    rememberToken?: Nullable<GraphQLString>;
    meta?: Nullable<JSON>;
}

export interface NorthwindCreateShipmentInput {
    id: string;
    executedAt: GraphQLISODateTime;
    status: NorthwindShipmentStatusEnum;
    attemptNumber: GraphQLInt;
    payload?: Nullable<JSON>;
    response?: Nullable<GraphQLString>;
}

export interface NorthwindUpdateShipmentByIdInput {
    id: string;
    executedAt?: Nullable<GraphQLISODateTime>;
    status?: Nullable<NorthwindShipmentStatusEnum>;
    attemptNumber?: Nullable<GraphQLInt>;
    payload?: Nullable<JSON>;
    response?: Nullable<GraphQLString>;
}

export interface NorthwindUpdateShipmentsInput {
    id?: Nullable<string>;
    executedAt?: Nullable<GraphQLISODateTime>;
    status?: Nullable<NorthwindShipmentStatusEnum>;
    attemptNumber?: Nullable<GraphQLInt>;
    payload?: Nullable<JSON>;
    response?: Nullable<GraphQLString>;
}

export interface OAuthCreateAccessTokenInput {
    id: string;
    clientId: string;
    accountId?: Nullable<string>;
    token: GraphQLString;
    name?: Nullable<GraphQLString>;
    isRevoked: GraphQLBoolean;
    expiresAt?: Nullable<GraphQLISODateTime>;
    refreshToken?: Nullable<OAuthCreateRefreshTokenInput>;
}

export interface OAuthUpdateAccessTokenByIdInput {
    id: string;
    clientId?: Nullable<string>;
    accountId?: Nullable<string>;
    token?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    isRevoked?: Nullable<GraphQLBoolean>;
    expiresAt?: Nullable<GraphQLISODateTime>;
    refreshToken?: Nullable<OAuthUpdateRefreshTokenByIdInput>;
}

export interface OAuthUpdateAccessTokensInput {
    id?: Nullable<string>;
    clientId?: Nullable<string>;
    accountId?: Nullable<string>;
    token?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    isRevoked?: Nullable<GraphQLBoolean>;
    expiresAt?: Nullable<GraphQLISODateTime>;
    refreshToken?: Nullable<OAuthUpdateRefreshTokensInput>;
}

export interface OAuthCreateApplicationClientInput {
    applicationId: string;
    clientId: string;
}

export interface OAuthUpdateApplicationClientByIdInput {
    applicationId: string;
    clientId: string;
}

export interface OAuthUpdateApplicationsClientsInput {
    applicationId?: Nullable<string>;
    clientId?: Nullable<string>;
}

export interface OAuthCreateApplicationInput {
    id: string;
    code: GraphQLString;
    name: GraphQLString;
    secret: GraphQLString;
    isMaster: GraphQLBoolean;
    clientIds?: Nullable<string[]>;
}

export interface OAuthUpdateApplicationByIdInput {
    id: string;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    secret?: Nullable<GraphQLString>;
    isMaster?: Nullable<GraphQLBoolean>;
    clientIds?: Nullable<string[]>;
}

export interface OAuthUpdateApplicationsInput {
    id?: Nullable<string>;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    secret?: Nullable<GraphQLString>;
    isMaster?: Nullable<GraphQLBoolean>;
    clientIds?: Nullable<string[]>;
}

export interface OAuthCreateAuthorizationCodeInput {
    id: string;
    code: GraphQLString;
    clientId: string;
    accountId: string;
    redirectUri: GraphQLString;
    scopes?: Nullable<JSON>;
    codeChallenge?: Nullable<GraphQLString>;
    codeChallengeMethod?: Nullable<GraphQLString>;
    expiresAt: GraphQLISODateTime;
    isUsed: GraphQLBoolean;
}

export interface OAuthUpdateAuthorizationCodeByIdInput {
    id: string;
    code?: Nullable<GraphQLString>;
    clientId?: Nullable<string>;
    accountId?: Nullable<string>;
    redirectUri?: Nullable<GraphQLString>;
    scopes?: Nullable<JSON>;
    codeChallenge?: Nullable<GraphQLString>;
    codeChallengeMethod?: Nullable<GraphQLString>;
    expiresAt?: Nullable<GraphQLISODateTime>;
    isUsed?: Nullable<GraphQLBoolean>;
}

export interface OAuthUpdateAuthorizationCodesInput {
    id?: Nullable<string>;
    code?: Nullable<GraphQLString>;
    clientId?: Nullable<string>;
    accountId?: Nullable<string>;
    redirectUri?: Nullable<GraphQLString>;
    scopes?: Nullable<JSON>;
    codeChallenge?: Nullable<GraphQLString>;
    codeChallengeMethod?: Nullable<GraphQLString>;
    expiresAt?: Nullable<GraphQLISODateTime>;
    isUsed?: Nullable<GraphQLBoolean>;
}

export interface OAuthCreateClientInput {
    id: string;
    grantType: OAuthClientGrantTypeEnum;
    applicationIds?: Nullable<string[]>;
    scopeOptions?: Nullable<GraphQLString[]>;
    name: GraphQLString;
    isMaster: GraphQLBoolean;
    authUrl?: Nullable<GraphQLString>;
    redirect?: Nullable<GraphQLString>;
    accessTokenLifetimeSeconds?: Nullable<GraphQLInt>;
    refreshTokenLifetimeSeconds?: Nullable<GraphQLInt>;
    isActive: GraphQLBoolean;
}

export interface OAuthUpdateClientByIdInput {
    id: string;
    grantType?: Nullable<OAuthClientGrantTypeEnum>;
    applicationIds?: Nullable<string[]>;
    scopeOptions?: Nullable<GraphQLString[]>;
    name?: Nullable<GraphQLString>;
    isMaster?: Nullable<GraphQLBoolean>;
    authUrl?: Nullable<GraphQLString>;
    redirect?: Nullable<GraphQLString>;
    accessTokenLifetimeSeconds?: Nullable<GraphQLInt>;
    refreshTokenLifetimeSeconds?: Nullable<GraphQLInt>;
    isActive?: Nullable<GraphQLBoolean>;
}

export interface OAuthUpdateClientsInput {
    id?: Nullable<string>;
    grantType?: Nullable<OAuthClientGrantTypeEnum>;
    applicationIds?: Nullable<string[]>;
    scopeOptions?: Nullable<GraphQLString[]>;
    name?: Nullable<GraphQLString>;
    isMaster?: Nullable<GraphQLBoolean>;
    authUrl?: Nullable<GraphQLString>;
    redirect?: Nullable<GraphQLString>;
    accessTokenLifetimeSeconds?: Nullable<GraphQLInt>;
    refreshTokenLifetimeSeconds?: Nullable<GraphQLInt>;
    isActive?: Nullable<GraphQLBoolean>;
}

export interface OAuthCreateTokenInput {
    grantType: OAuthCredentialGrantTypeEnum;
    username?: Nullable<string>;
    password?: Nullable<string>;
    refreshToken?: Nullable<string>;
    code?: Nullable<string>;
    redirectUri?: Nullable<string>;
    codeVerifier?: Nullable<string>;
}

export interface OAuthRevokeTokenInput {
    token: string;
    tokenTypeHint?: Nullable<string>;
}

export interface OAuthCreateRefreshTokenInput {
    id: string;
    accessTokenId: string;
    token: GraphQLString;
    isRevoked: GraphQLBoolean;
    expiresAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthUpdateRefreshTokenByIdInput {
    id: string;
    accessTokenId?: Nullable<string>;
    token?: Nullable<GraphQLString>;
    isRevoked?: Nullable<GraphQLBoolean>;
    expiresAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthUpdateRefreshTokensInput {
    id?: Nullable<string>;
    accessTokenId?: Nullable<string>;
    token?: Nullable<GraphQLString>;
    isRevoked?: Nullable<GraphQLBoolean>;
    expiresAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthCreateScopeInput {
    id: string;
    code: GraphQLString;
    name: GraphQLString;
    roleIds?: Nullable<string[]>;
}

export interface OAuthUpdateScopeByIdInput {
    id: string;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    roleIds?: Nullable<string[]>;
}

export interface OAuthUpdateScopesInput {
    id?: Nullable<string>;
    code?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    roleIds?: Nullable<string[]>;
}

export interface PartnerCreatePartnerReplicaInput {
    id: string;
    businessPartner: GraphQLString;
    name?: Nullable<GraphQLString>;
    active: GraphQLBoolean;
    addressCity?: Nullable<GraphQLString>;
    addressCountry?: Nullable<GraphQLString>;
    syncedAt?: Nullable<GraphQLISODateTime>;
}

export interface PartnerUpdatePartnerReplicaByIdInput {
    id: string;
    businessPartner?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    active?: Nullable<GraphQLBoolean>;
    addressCity?: Nullable<GraphQLString>;
    addressCountry?: Nullable<GraphQLString>;
    syncedAt?: Nullable<GraphQLISODateTime>;
}

export interface PartnerUpdatePartnerReplicasInput {
    id?: Nullable<string>;
    businessPartner?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    active?: Nullable<GraphQLBoolean>;
    addressCity?: Nullable<GraphQLString>;
    addressCountry?: Nullable<GraphQLString>;
    syncedAt?: Nullable<GraphQLISODateTime>;
}

export interface ReportingCreateReportCategoryInput {
    id: string;
    name: GraphQLString;
    color: GraphQLString;
}

export interface ReportingUpdateReportCategoryByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
    color?: Nullable<GraphQLString>;
}

export interface ReportingUpdateReportCategoriesInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    color?: Nullable<GraphQLString>;
}

export interface ReportingCreateReportFavoriteInput {
    reportId: string;
    accountId: string;
    isFavorite: GraphQLBoolean;
}

export interface ReportingUpdateReportFavoriteByIdInput {
    reportId: string;
    accountId: string;
    isFavorite?: Nullable<GraphQLBoolean>;
}

export interface ReportingUpdateReportsFavoritesInput {
    reportId?: Nullable<string>;
    accountId?: Nullable<string>;
    isFavorite?: Nullable<GraphQLBoolean>;
}

export interface ReportingCreateReportInput {
    id: string;
    definitionKey: GraphQLString;
    name: GraphQLString;
    description?: Nullable<GraphQLString>;
    categoryId: string;
    owner?: Nullable<GraphQLString>;
    updateFrequency?: Nullable<GraphQLString>;
    selection: JSON;
    isSystem: GraphQLBoolean;
    accountId?: Nullable<string>;
    visibility: GraphQLString;
    tenantId?: Nullable<string>;
    lastRunAt?: Nullable<GraphQLISODateTime>;
    lastRowCount?: Nullable<GraphQLInt>;
    favoriteIds?: Nullable<string[]>;
}

export interface ReportingUpdateReportByIdInput {
    id: string;
    definitionKey?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    description?: Nullable<GraphQLString>;
    categoryId?: Nullable<string>;
    owner?: Nullable<GraphQLString>;
    updateFrequency?: Nullable<GraphQLString>;
    selection?: Nullable<JSON>;
    isSystem?: Nullable<GraphQLBoolean>;
    accountId?: Nullable<string>;
    visibility?: Nullable<GraphQLString>;
    tenantId?: Nullable<string>;
    lastRunAt?: Nullable<GraphQLISODateTime>;
    lastRowCount?: Nullable<GraphQLInt>;
    favoriteIds?: Nullable<string[]>;
}

export interface ReportingUpdateReportsInput {
    id?: Nullable<string>;
    definitionKey?: Nullable<GraphQLString>;
    name?: Nullable<GraphQLString>;
    description?: Nullable<GraphQLString>;
    categoryId?: Nullable<string>;
    owner?: Nullable<GraphQLString>;
    updateFrequency?: Nullable<GraphQLString>;
    selection?: Nullable<JSON>;
    isSystem?: Nullable<GraphQLBoolean>;
    accountId?: Nullable<string>;
    visibility?: Nullable<GraphQLString>;
    tenantId?: Nullable<string>;
    lastRunAt?: Nullable<GraphQLISODateTime>;
    lastRowCount?: Nullable<GraphQLInt>;
    favoriteIds?: Nullable<string[]>;
}

export interface ReportingExecuteReportInput {
    definitionKey: GraphQLString;
    selection: JSON;
    params?: Nullable<JSON>;
    pagination?: Nullable<JSON>;
    sort?: Nullable<JSON>;
    filters?: Nullable<JSON>;
}

export interface SapIntegrationCreateSapEventLogInput {
    id: string;
    eventId: GraphQLString;
    type: GraphQLString;
    time: GraphQLISODateTime;
    source: GraphQLString;
    payload?: Nullable<JSON>;
    status: SapIntegrationSapEventLogStatusEnum;
    attempts: GraphQLInt;
    lastAttemptAt?: Nullable<GraphQLISODateTime>;
    connectionId?: Nullable<GraphQLString>;
}

export interface SapIntegrationUpdateSapEventLogByIdInput {
    id: string;
    eventId?: Nullable<GraphQLString>;
    type?: Nullable<GraphQLString>;
    time?: Nullable<GraphQLISODateTime>;
    source?: Nullable<GraphQLString>;
    payload?: Nullable<JSON>;
    status?: Nullable<SapIntegrationSapEventLogStatusEnum>;
    attempts?: Nullable<GraphQLInt>;
    lastAttemptAt?: Nullable<GraphQLISODateTime>;
    connectionId?: Nullable<GraphQLString>;
}

export interface SapIntegrationUpdateSapEventLogsInput {
    id?: Nullable<string>;
    eventId?: Nullable<GraphQLString>;
    type?: Nullable<GraphQLString>;
    time?: Nullable<GraphQLISODateTime>;
    source?: Nullable<GraphQLString>;
    payload?: Nullable<JSON>;
    status?: Nullable<SapIntegrationSapEventLogStatusEnum>;
    attempts?: Nullable<GraphQLInt>;
    lastAttemptAt?: Nullable<GraphQLISODateTime>;
    connectionId?: Nullable<GraphQLString>;
}

export interface SapIntegrationCreateSapSyncErrorInput {
    id: string;
    source: SapIntegrationSapSyncErrorSourceEnum;
    entityType: GraphQLString;
    entityKey?: Nullable<GraphQLString>;
    stage: SapIntegrationSapSyncErrorStageEnum;
    errorMessage: GraphQLString;
    payload?: Nullable<JSON>;
    eventId?: Nullable<GraphQLString>;
    connectionId?: Nullable<GraphQLString>;
    occurredAt: GraphQLISODateTime;
}

export interface SapIntegrationUpdateSapSyncErrorByIdInput {
    id: string;
    source?: Nullable<SapIntegrationSapSyncErrorSourceEnum>;
    entityType?: Nullable<GraphQLString>;
    entityKey?: Nullable<GraphQLString>;
    stage?: Nullable<SapIntegrationSapSyncErrorStageEnum>;
    errorMessage?: Nullable<GraphQLString>;
    payload?: Nullable<JSON>;
    eventId?: Nullable<GraphQLString>;
    connectionId?: Nullable<GraphQLString>;
    occurredAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationUpdateSapSyncErrorsInput {
    id?: Nullable<string>;
    source?: Nullable<SapIntegrationSapSyncErrorSourceEnum>;
    entityType?: Nullable<GraphQLString>;
    entityKey?: Nullable<GraphQLString>;
    stage?: Nullable<SapIntegrationSapSyncErrorStageEnum>;
    errorMessage?: Nullable<GraphQLString>;
    payload?: Nullable<JSON>;
    eventId?: Nullable<GraphQLString>;
    connectionId?: Nullable<GraphQLString>;
    occurredAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationCreateSapSyncStateInput {
    id: string;
    connectionId?: Nullable<GraphQLString>;
    entityType: GraphQLString;
    lastSyncAt?: Nullable<GraphQLISODateTime>;
    processedCount: GraphQLInt;
    failedCount: GraphQLInt;
}

export interface SapIntegrationUpdateSapSyncStateByIdInput {
    id: string;
    connectionId?: Nullable<GraphQLString>;
    entityType?: Nullable<GraphQLString>;
    lastSyncAt?: Nullable<GraphQLISODateTime>;
    processedCount?: Nullable<GraphQLInt>;
    failedCount?: Nullable<GraphQLInt>;
}

export interface SapIntegrationUpdateSapSyncStatesInput {
    id?: Nullable<string>;
    connectionId?: Nullable<GraphQLString>;
    entityType?: Nullable<GraphQLString>;
    lastSyncAt?: Nullable<GraphQLISODateTime>;
    processedCount?: Nullable<GraphQLInt>;
    failedCount?: Nullable<GraphQLInt>;
}

export interface ToolsCreateKeyValueInput {
    id: string;
    key: GraphQLString;
    type: ToolsKeyValueTypeEnum;
    value?: Nullable<GraphQLString>;
    isCached: GraphQLBoolean;
    isActive: GraphQLBoolean;
    description?: Nullable<GraphQLString>;
}

export interface ToolsUpdateKeyValueByIdInput {
    id: string;
    key?: Nullable<GraphQLString>;
    type?: Nullable<ToolsKeyValueTypeEnum>;
    value?: Nullable<GraphQLString>;
    isCached?: Nullable<GraphQLBoolean>;
    isActive?: Nullable<GraphQLBoolean>;
    description?: Nullable<GraphQLString>;
}

export interface ToolsUpdateKeyValuesInput {
    id?: Nullable<string>;
    key?: Nullable<GraphQLString>;
    type?: Nullable<ToolsKeyValueTypeEnum>;
    value?: Nullable<GraphQLString>;
    isCached?: Nullable<GraphQLBoolean>;
    isActive?: Nullable<GraphQLBoolean>;
    description?: Nullable<GraphQLString>;
}

export interface ToolsCreateMigrationInput {
    id: string;
    name: GraphQLString;
    isActive: GraphQLBoolean;
    isExecuted: GraphQLBoolean;
    executionOrder?: Nullable<GraphQLInt>;
    executedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsUpdateMigrationByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
    isActive?: Nullable<GraphQLBoolean>;
    isExecuted?: Nullable<GraphQLBoolean>;
    executionOrder?: Nullable<GraphQLInt>;
    executedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsUpdateMigrationsInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    isActive?: Nullable<GraphQLBoolean>;
    isExecuted?: Nullable<GraphQLBoolean>;
    executionOrder?: Nullable<GraphQLInt>;
    executedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsCreateProcedureInput {
    id: string;
    name: GraphQLString;
    type: ToolsProcedureTypeEnum;
    version: GraphQLInt;
    isActive: GraphQLBoolean;
    isExecuted: GraphQLBoolean;
    isUpdated: GraphQLBoolean;
    sort?: Nullable<GraphQLInt>;
    hash?: Nullable<GraphQLString>;
    executedAt?: Nullable<GraphQLISODateTime>;
    checkedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsUpdateProcedureByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
    type?: Nullable<ToolsProcedureTypeEnum>;
    version?: Nullable<GraphQLInt>;
    isActive?: Nullable<GraphQLBoolean>;
    isExecuted?: Nullable<GraphQLBoolean>;
    isUpdated?: Nullable<GraphQLBoolean>;
    sort?: Nullable<GraphQLInt>;
    hash?: Nullable<GraphQLString>;
    executedAt?: Nullable<GraphQLISODateTime>;
    checkedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsUpdateProceduresInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
    type?: Nullable<ToolsProcedureTypeEnum>;
    version?: Nullable<GraphQLInt>;
    isActive?: Nullable<GraphQLBoolean>;
    isExecuted?: Nullable<GraphQLBoolean>;
    isUpdated?: Nullable<GraphQLBoolean>;
    sort?: Nullable<GraphQLInt>;
    hash?: Nullable<GraphQLString>;
    executedAt?: Nullable<GraphQLISODateTime>;
    checkedAt?: Nullable<GraphQLISODateTime>;
}

export interface QueryStatementInput {
    where?: Nullable<JSON>;
    relations?: Nullable<JSON>;
    order?: Nullable<JSON>;
    aggregation?: Nullable<JSON>;
    limit?: Nullable<GraphQLInt>;
    offset?: Nullable<GraphQLInt>;
}

export interface DashboardLayoutItem {
    id: string;
    rowId: GraphQLInt;
    layoutId: string;
    layout?: Nullable<DashboardLayout>;
    widgetId: GraphQLString;
    x: GraphQLInt;
    y: GraphQLInt;
    cols: GraphQLInt;
    rows: GraphQLInt;
    sort?: Nullable<GraphQLInt>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface DashboardLayout {
    id: string;
    rowId: GraphQLInt;
    accountId?: Nullable<string>;
    account?: Nullable<IamAccount>;
    roleId?: Nullable<string>;
    role?: Nullable<IamRole>;
    name?: Nullable<GraphQLString>;
    items?: Nullable<Nullable<DashboardLayoutItem>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IQuery {
    dashboardMyLayoutLayout(): Nullable<DashboardLayout> | Promise<Nullable<DashboardLayout>>;
    hubFindAppAccount(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<HubAppAccount> | Promise<Nullable<HubAppAccount>>;
    hubFindAppAccountById(appId?: Nullable<string>, accountId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<HubAppAccount> | Promise<Nullable<HubAppAccount>>;
    hubGetAppsAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<HubAppAccount>[] | Promise<Nullable<HubAppAccount>[]>;
    hubPaginateAppsAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    hubFindApp(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<HubApp> | Promise<Nullable<HubApp>>;
    hubFindAppById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<HubApp> | Promise<Nullable<HubApp>>;
    hubGetApps(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<HubApp>[] | Promise<Nullable<HubApp>[]>;
    hubPaginateApps(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    hubMyPreferencesApp(): HubAppPreference[] | Promise<HubAppPreference[]>;
    iamFindAccount(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
    iamFindAccountById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
    iamGetAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount>[] | Promise<Nullable<IamAccount>[]>;
    iamPaginateAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamCountAccount(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<number> | Promise<Nullable<number>>;
    iamMeAccount(): IamAccount | Promise<IamAccount>;
    iamCheckPasswordMeAccount(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount>[] | Promise<Nullable<IamAccount>[]>;
    iamCheckUniqueUsernameAccount(username: string, avoidUsernames?: Nullable<string[]>): boolean | Promise<boolean>;
    iamCheckUniqueEmailAccount(email: string, avoidEmails?: Nullable<string[]>): boolean | Promise<boolean>;
    iamPaginateWithTenantConstraintAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount>[] | Promise<Nullable<IamAccount>[]>;
    iamFindBoundedContext(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
    iamFindBoundedContextById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
    iamGetBoundedContexts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext>[] | Promise<Nullable<IamBoundedContext>[]>;
    iamPaginateBoundedContexts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindPermissionRole(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole> | Promise<Nullable<IamPermissionRole>>;
    iamFindPermissionRoleById(permissionId?: Nullable<string>, roleId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole> | Promise<Nullable<IamPermissionRole>>;
    iamGetPermissionsRoles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole>[] | Promise<Nullable<IamPermissionRole>[]>;
    iamPaginatePermissionsRoles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindPermission(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
    iamFindPermissionById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
    iamGetPermissions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission>[] | Promise<Nullable<IamPermission>[]>;
    iamPaginatePermissions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindRoleAccount(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount> | Promise<Nullable<IamRoleAccount>>;
    iamFindRoleAccountById(roleId?: Nullable<string>, accountId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount> | Promise<Nullable<IamRoleAccount>>;
    iamGetRolesAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount>[] | Promise<Nullable<IamRoleAccount>[]>;
    iamPaginateRolesAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindRole(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole> | Promise<Nullable<IamRole>>;
    iamFindRoleById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole> | Promise<Nullable<IamRole>>;
    iamGetRoles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole>[] | Promise<Nullable<IamRole>[]>;
    iamPaginateRoles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindTag(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamFindTagById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamGetTags(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTag>[] | Promise<Nullable<IamTag>[]>;
    iamPaginateTags(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindTenantAccount(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount> | Promise<Nullable<IamTenantAccount>>;
    iamFindTenantAccountById(tenantId?: Nullable<string>, accountId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount> | Promise<Nullable<IamTenantAccount>>;
    iamGetTenantsAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount>[] | Promise<Nullable<IamTenantAccount>[]>;
    iamPaginateTenantsAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamFindTenant(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
    iamFindTenantById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
    iamGetTenants(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant>[] | Promise<Nullable<IamTenant>[]>;
    iamPaginateTenants(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamGetWithTenantConstraintTenants(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant>[] | Promise<Nullable<IamTenant>[]>;
    iamPaginateWithTenantConstraintTenants(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant>[] | Promise<Nullable<IamTenant>[]>;
    iamFindUser(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser> | Promise<Nullable<IamUser>>;
    iamFindUserById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser> | Promise<Nullable<IamUser>>;
    iamGetUsers(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser>[] | Promise<Nullable<IamUser>[]>;
    iamPaginateUsers(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    iamCountUser(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<number> | Promise<Nullable<number>>;
    northwindFindShipment(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<NorthwindShipment> | Promise<Nullable<NorthwindShipment>>;
    northwindFindShipmentById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<NorthwindShipment> | Promise<Nullable<NorthwindShipment>>;
    northwindGetShipments(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<NorthwindShipment>[] | Promise<Nullable<NorthwindShipment>[]>;
    northwindPaginateShipments(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindAccessToken(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAccessToken> | Promise<Nullable<OAuthAccessToken>>;
    oAuthFindAccessTokenById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAccessToken> | Promise<Nullable<OAuthAccessToken>>;
    oAuthGetAccessTokens(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAccessToken>[] | Promise<Nullable<OAuthAccessToken>[]>;
    oAuthPaginateAccessTokens(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthCountAccessToken(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<number> | Promise<Nullable<number>>;
    oAuthFindApplicationClient(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplicationClient> | Promise<Nullable<OAuthApplicationClient>>;
    oAuthFindApplicationClientById(applicationId?: Nullable<string>, clientId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplicationClient> | Promise<Nullable<OAuthApplicationClient>>;
    oAuthGetApplicationsClients(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplicationClient>[] | Promise<Nullable<OAuthApplicationClient>[]>;
    oAuthPaginateApplicationsClients(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindApplication(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
    oAuthFindApplicationById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
    oAuthGetApplications(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplication>[] | Promise<Nullable<OAuthApplication>[]>;
    oAuthPaginateApplications(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindAuthorizationCode(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAuthorizationCode> | Promise<Nullable<OAuthAuthorizationCode>>;
    oAuthFindAuthorizationCodeById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAuthorizationCode> | Promise<Nullable<OAuthAuthorizationCode>>;
    oAuthGetAuthorizationCodes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAuthorizationCode>[] | Promise<Nullable<OAuthAuthorizationCode>[]>;
    oAuthPaginateAuthorizationCodes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindClient(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
    oAuthFindClientById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
    oAuthGetClients(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthClient>[] | Promise<Nullable<OAuthClient>[]>;
    oAuthPaginateClients(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindCredential(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthCredential> | Promise<Nullable<OAuthCredential>>;
    oAuthFindCredentialById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthCredential> | Promise<Nullable<OAuthCredential>>;
    oAuthGetCredentials(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthCredential>[] | Promise<Nullable<OAuthCredential>[]>;
    oAuthPaginateCredentials(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindRefreshToken(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthRefreshToken> | Promise<Nullable<OAuthRefreshToken>>;
    oAuthFindRefreshTokenById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthRefreshToken> | Promise<Nullable<OAuthRefreshToken>>;
    oAuthGetRefreshTokens(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthRefreshToken>[] | Promise<Nullable<OAuthRefreshToken>[]>;
    oAuthPaginateRefreshTokens(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    oAuthFindScope(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
    oAuthFindScopeById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
    oAuthGetScopes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthScope>[] | Promise<Nullable<OAuthScope>[]>;
    oAuthPaginateScopes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    partnerFindPartnerReplica(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica> | Promise<Nullable<PartnerPartnerReplica>>;
    partnerFindPartnerReplicaById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica> | Promise<Nullable<PartnerPartnerReplica>>;
    partnerGetPartnerReplicas(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica>[] | Promise<Nullable<PartnerPartnerReplica>[]>;
    partnerPaginatePartnerReplicas(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    queueManagerGetQueues(): QueueManagerQueueSummary[] | Promise<QueueManagerQueueSummary[]>;
    queueManagerFindQueue(name: string): Nullable<QueueManagerQueueSummary> | Promise<Nullable<QueueManagerQueueSummary>>;
    queueManagerPaginateJobs(queueName: string, status: string, page: number, pageSize: number): QueueManagerPaginatedJobs | Promise<QueueManagerPaginatedJobs>;
    queueManagerFindJob(queueName: string, jobId: string): Nullable<QueueManagerJob> | Promise<Nullable<QueueManagerJob>>;
    queueManagerGetRedisStats(): QueueManagerRedisStats | Promise<QueueManagerRedisStats>;
    queueManagerGetMetrics(queueName: string, type: string, start?: Nullable<number>, end?: Nullable<number>): QueueManagerMetrics | Promise<QueueManagerMetrics>;
    reportingFindReportCategory(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
    reportingFindReportCategoryById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
    reportingGetReportCategories(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory>[] | Promise<Nullable<ReportingReportCategory>[]>;
    reportingPaginateReportCategories(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    reportingFindReportFavorite(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportFavorite> | Promise<Nullable<ReportingReportFavorite>>;
    reportingFindReportFavoriteById(reportId?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportFavorite> | Promise<Nullable<ReportingReportFavorite>>;
    reportingGetReportsFavorites(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportFavorite>[] | Promise<Nullable<ReportingReportFavorite>[]>;
    reportingPaginateReportsFavorites(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    reportingFindReport(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
    reportingFindReportById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
    reportingGetReports(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport>[] | Promise<Nullable<ReportingReport>[]>;
    reportingPaginateReports(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    reportingGetReportingCatalogReport(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport>[] | Promise<Nullable<ReportingReport>[]>;
    sapIntegrationFindSapEventLog(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
    sapIntegrationFindSapEventLogById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
    sapIntegrationGetSapEventLogs(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog>[] | Promise<Nullable<SapIntegrationSapEventLog>[]>;
    sapIntegrationPaginateSapEventLogs(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    sapIntegrationFindSapSyncError(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
    sapIntegrationFindSapSyncErrorById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
    sapIntegrationGetSapSyncErrors(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError>[] | Promise<Nullable<SapIntegrationSapSyncError>[]>;
    sapIntegrationPaginateSapSyncErrors(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    sapIntegrationFindSapSyncState(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
    sapIntegrationFindSapSyncStateById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
    sapIntegrationGetSapSyncStates(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState>[] | Promise<Nullable<SapIntegrationSapSyncState>[]>;
    sapIntegrationPaginateSapSyncStates(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    toolsFindKeyValue(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
    toolsFindKeyValueById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
    toolsGetKeyValues(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsKeyValue>[] | Promise<Nullable<ToolsKeyValue>[]>;
    toolsPaginateKeyValues(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    toolsFindMigration(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration> | Promise<Nullable<ToolsMigration>>;
    toolsFindMigrationById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration> | Promise<Nullable<ToolsMigration>>;
    toolsGetMigrations(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration>[] | Promise<Nullable<ToolsMigration>[]>;
    toolsPaginateMigrations(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    toolsFindProcedure(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure> | Promise<Nullable<ToolsProcedure>>;
    toolsFindProcedureById(id?: Nullable<string>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure> | Promise<Nullable<ToolsProcedure>>;
    toolsGetProcedures(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure>[] | Promise<Nullable<ToolsProcedure>[]>;
    toolsPaginateProcedures(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Pagination | Promise<Pagination>;
    coreGetLangs(): Nullable<CoreLang>[] | Promise<Nullable<CoreLang>[]>;
    coreGetFallbackLang(): Nullable<CoreLang> | Promise<Nullable<CoreLang>>;
    coreGetSearchKeyLang(): Nullable<CoreSearchKeyLang> | Promise<Nullable<CoreSearchKeyLang>>;
    coreGetBase64FromFile(relativePathSegments: GraphQLString[], filename: GraphQLString): Nullable<GraphQLString> | Promise<Nullable<GraphQLString>>;
    hello(): Nullable<string> | Promise<Nullable<string>>;
}

export interface IMutation {
    dashboardSaveMyLayoutLayout(payload: DashboardSaveMyLayoutInput): boolean | Promise<boolean>;
    hubCreateAppAccount(payload: HubCreateAppAccountInput): Nullable<HubAppAccount> | Promise<Nullable<HubAppAccount>>;
    hubCreateAppsAccounts(payload: Nullable<HubCreateAppAccountInput>[]): boolean | Promise<boolean>;
    hubUpdateAppAccountById(payload: HubUpdateAppAccountByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<HubAppAccount> | Promise<Nullable<HubAppAccount>>;
    hubDeleteAppAccountById(appId: string, accountId: string, constraint?: Nullable<QueryStatementInput>): Nullable<HubAppAccount> | Promise<Nullable<HubAppAccount>>;
    hubDeleteAppsAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<HubAppAccount>[] | Promise<Nullable<HubAppAccount>[]>;
    hubCreateApp(payload: HubCreateAppInput): Nullable<HubApp> | Promise<Nullable<HubApp>>;
    hubUpdateAppById(payload: HubUpdateAppByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<HubApp> | Promise<Nullable<HubApp>>;
    hubDeleteAppById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<HubApp> | Promise<Nullable<HubApp>>;
    hubToggleFavoriteApp(payload: HubToggleFavoriteAppInput): HubToggleFavoriteResult | Promise<HubToggleFavoriteResult>;
    hubSaveMyLaunchpadLayoutApp(payload: HubSaveMyLaunchpadLayoutInput): GraphQLBoolean | Promise<GraphQLBoolean>;
    iamCreateAccount(payload: IamCreateAccountInput): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
    iamUpdateAccountById(payload: IamUpdateAccountByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
    iamUpdateAccounts(payload: IamUpdateAccountsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount>[] | Promise<Nullable<IamAccount>[]>;
    iamDeleteAccountById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount> | Promise<Nullable<IamAccount>>;
    iamDeleteAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamAccount>[] | Promise<Nullable<IamAccount>[]>;
    iamUpdateMeAccount(payload: IamUpdateAccountByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    iamCreateBoundedContext(payload: IamCreateBoundedContextInput): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
    iamCreateBoundedContexts(payload: Nullable<IamCreateBoundedContextInput>[]): boolean | Promise<boolean>;
    iamUpdateBoundedContextById(payload: IamUpdateBoundedContextByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
    iamUpdateBoundedContexts(payload: IamUpdateBoundedContextsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext>[] | Promise<Nullable<IamBoundedContext>[]>;
    iamDeleteBoundedContextById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext> | Promise<Nullable<IamBoundedContext>>;
    iamDeleteBoundedContexts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamBoundedContext>[] | Promise<Nullable<IamBoundedContext>[]>;
    iamCreatePermissionRole(payload: IamCreatePermissionRoleInput): Nullable<IamPermissionRole> | Promise<Nullable<IamPermissionRole>>;
    iamCreatePermissionsRoles(payload: Nullable<IamCreatePermissionRoleInput>[]): boolean | Promise<boolean>;
    iamUpdatePermissionRoleById(payload: IamUpdatePermissionRoleByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole> | Promise<Nullable<IamPermissionRole>>;
    iamUpdatePermissionsRoles(payload: IamUpdatePermissionsRolesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole>[] | Promise<Nullable<IamPermissionRole>[]>;
    iamDeletePermissionRoleById(permissionId: string, roleId: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole> | Promise<Nullable<IamPermissionRole>>;
    iamDeletePermissionsRoles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermissionRole>[] | Promise<Nullable<IamPermissionRole>[]>;
    iamCreatePermission(payload: IamCreatePermissionInput): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
    iamCreatePermissions(payload: Nullable<IamCreatePermissionInput>[]): boolean | Promise<boolean>;
    iamUpdatePermissionById(payload: IamUpdatePermissionByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
    iamUpdatePermissions(payload: IamUpdatePermissionsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission>[] | Promise<Nullable<IamPermission>[]>;
    iamDeletePermissionById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission> | Promise<Nullable<IamPermission>>;
    iamDeletePermissions(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamPermission>[] | Promise<Nullable<IamPermission>[]>;
    iamCreateRoleAccount(payload: IamCreateRoleAccountInput): Nullable<IamRoleAccount> | Promise<Nullable<IamRoleAccount>>;
    iamCreateRolesAccounts(payload: Nullable<IamCreateRoleAccountInput>[]): boolean | Promise<boolean>;
    iamUpdateRoleAccountById(payload: IamUpdateRoleAccountByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount> | Promise<Nullable<IamRoleAccount>>;
    iamUpdateRolesAccounts(payload: IamUpdateRolesAccountsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount>[] | Promise<Nullable<IamRoleAccount>[]>;
    iamDeleteRoleAccountById(roleId: string, accountId: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount> | Promise<Nullable<IamRoleAccount>>;
    iamDeleteRolesAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRoleAccount>[] | Promise<Nullable<IamRoleAccount>[]>;
    iamCreateRole(payload: IamCreateRoleInput): Nullable<IamRole> | Promise<Nullable<IamRole>>;
    iamCreateRoles(payload: Nullable<IamCreateRoleInput>[]): boolean | Promise<boolean>;
    iamUpdateRoleById(payload: IamUpdateRoleByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole> | Promise<Nullable<IamRole>>;
    iamUpdateRoles(payload: IamUpdateRolesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole>[] | Promise<Nullable<IamRole>[]>;
    iamDeleteRoleById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole> | Promise<Nullable<IamRole>>;
    iamDeleteRoles(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamRole>[] | Promise<Nullable<IamRole>[]>;
    iamInheritPermissionsRoleRole(payload: IamUpdateRoleByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    iamCreateTag(payload: IamCreateTagInput): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamUpdateTagById(payload: IamUpdateTagByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamDeleteTagById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamCreateTenantAccount(payload: IamCreateTenantAccountInput): Nullable<IamTenantAccount> | Promise<Nullable<IamTenantAccount>>;
    iamCreateTenantsAccounts(payload: Nullable<IamCreateTenantAccountInput>[]): boolean | Promise<boolean>;
    iamUpdateTenantAccountById(payload: IamUpdateTenantAccountByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount> | Promise<Nullable<IamTenantAccount>>;
    iamUpdateTenantsAccounts(payload: IamUpdateTenantsAccountsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount>[] | Promise<Nullable<IamTenantAccount>[]>;
    iamDeleteTenantAccountById(tenantId: string, accountId: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount> | Promise<Nullable<IamTenantAccount>>;
    iamDeleteTenantsAccounts(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenantAccount>[] | Promise<Nullable<IamTenantAccount>[]>;
    iamCreateTenant(payload: IamCreateTenantInput): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
    iamCreateTenants(payload: Nullable<IamCreateTenantInput>[]): boolean | Promise<boolean>;
    iamUpdateTenantById(payload: IamUpdateTenantByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
    iamUpdateTenants(payload: IamUpdateTenantsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant>[] | Promise<Nullable<IamTenant>[]>;
    iamDeleteTenantById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant> | Promise<Nullable<IamTenant>>;
    iamDeleteTenants(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamTenant>[] | Promise<Nullable<IamTenant>[]>;
    iamUpdateUserById(payload: IamUpdateUserByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser> | Promise<Nullable<IamUser>>;
    iamUpdateUsers(payload: IamUpdateUsersInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser>[] | Promise<Nullable<IamUser>[]>;
    iamDeleteUserById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser> | Promise<Nullable<IamUser>>;
    iamDeleteUsers(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<IamUser>[] | Promise<Nullable<IamUser>[]>;
    iamForgotPasswordUser(payload: IamUpdateUserByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    iamResetPasswordUser(payload: IamUpdateUserByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    northwindCreateShipment(payload: NorthwindCreateShipmentInput): Nullable<NorthwindShipment> | Promise<Nullable<NorthwindShipment>>;
    oAuthDeleteAccessTokenById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAccessToken> | Promise<Nullable<OAuthAccessToken>>;
    oAuthCreateApplicationClient(payload: OAuthCreateApplicationClientInput): Nullable<OAuthApplicationClient> | Promise<Nullable<OAuthApplicationClient>>;
    oAuthCreateApplicationsClients(payload: Nullable<OAuthCreateApplicationClientInput>[]): boolean | Promise<boolean>;
    oAuthUpdateApplicationClientById(payload: OAuthUpdateApplicationClientByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplicationClient> | Promise<Nullable<OAuthApplicationClient>>;
    oAuthDeleteApplicationClientById(applicationId: string, clientId: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplicationClient> | Promise<Nullable<OAuthApplicationClient>>;
    oAuthDeleteApplicationsClients(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplicationClient>[] | Promise<Nullable<OAuthApplicationClient>[]>;
    oAuthCreateApplication(payload: OAuthCreateApplicationInput): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
    oAuthUpdateApplicationById(payload: OAuthUpdateApplicationByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
    oAuthDeleteApplicationById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthApplication> | Promise<Nullable<OAuthApplication>>;
    oAuthCreateAuthorizationCode(payload: OAuthCreateAuthorizationCodeInput): Nullable<OAuthAuthorizationCode> | Promise<Nullable<OAuthAuthorizationCode>>;
    oAuthUpdateAuthorizationCodeById(payload: OAuthUpdateAuthorizationCodeByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAuthorizationCode> | Promise<Nullable<OAuthAuthorizationCode>>;
    oAuthDeleteAuthorizationCodeById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAuthorizationCode> | Promise<Nullable<OAuthAuthorizationCode>>;
    oAuthDeleteAuthorizationCodes(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthAuthorizationCode>[] | Promise<Nullable<OAuthAuthorizationCode>[]>;
    oAuthCreateClient(payload: OAuthCreateClientInput): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
    oAuthUpdateClientById(payload: OAuthUpdateClientByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
    oAuthDeleteClientById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthClient> | Promise<Nullable<OAuthClient>>;
    oAuthCreateToken(payload: OAuthCreateTokenInput): OAuthTokens | Promise<OAuthTokens>;
    oAuthRevokeToken(payload: OAuthRevokeTokenInput): boolean | Promise<boolean>;
    oAuthDeleteRefreshTokenById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthRefreshToken> | Promise<Nullable<OAuthRefreshToken>>;
    oAuthCreateScope(payload: OAuthCreateScopeInput): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
    oAuthUpdateScopeById(payload: OAuthUpdateScopeByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
    oAuthDeleteScopeById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<OAuthScope> | Promise<Nullable<OAuthScope>>;
    partnerCreatePartnerReplica(payload: PartnerCreatePartnerReplicaInput): Nullable<PartnerPartnerReplica> | Promise<Nullable<PartnerPartnerReplica>>;
    partnerUpdatePartnerReplicaById(payload: PartnerUpdatePartnerReplicaByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica> | Promise<Nullable<PartnerPartnerReplica>>;
    partnerUpdatePartnerReplicas(payload: PartnerUpdatePartnerReplicasInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica>[] | Promise<Nullable<PartnerPartnerReplica>[]>;
    partnerUpsertPartnerReplica(payload: PartnerUpdatePartnerReplicaByIdInput): Nullable<PartnerPartnerReplica> | Promise<Nullable<PartnerPartnerReplica>>;
    partnerDeletePartnerReplicaById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica> | Promise<Nullable<PartnerPartnerReplica>>;
    partnerDeletePartnerReplicas(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<PartnerPartnerReplica>[] | Promise<Nullable<PartnerPartnerReplica>[]>;
    queueManagerRetryJob(queueName: string, jobId: string): boolean | Promise<boolean>;
    queueManagerRetryAllJobs(queueName: string): boolean | Promise<boolean>;
    queueManagerPromoteJob(queueName: string, jobId: string): boolean | Promise<boolean>;
    queueManagerPromoteAllJobs(queueName: string): boolean | Promise<boolean>;
    queueManagerPauseQueue(queueName: string): boolean | Promise<boolean>;
    queueManagerResumeQueue(queueName: string): boolean | Promise<boolean>;
    queueManagerAddJob(queueName: string, name: string, data: JSON, opts?: Nullable<JSON>): QueueManagerJobJson | Promise<QueueManagerJobJson>;
    queueManagerDuplicateJob(queueName: string, jobId: string, name: string, data: JSON, opts?: Nullable<JSON>): QueueManagerJobJson | Promise<QueueManagerJobJson>;
    queueManagerUpdateJobData(queueName: string, jobId: string, data: JSON): boolean | Promise<boolean>;
    queueManagerCleanQueue(queueName: string, status: string, graceMs: number): boolean | Promise<boolean>;
    queueManagerEmptyQueue(queueName: string): boolean | Promise<boolean>;
    queueManagerObliterateQueue(queueName: string): boolean | Promise<boolean>;
    reportingCreateReportCategory(payload: ReportingCreateReportCategoryInput): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
    reportingUpdateReportCategoryById(payload: ReportingUpdateReportCategoryByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
    reportingUpdateReportCategories(payload: ReportingUpdateReportCategoriesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory>[] | Promise<Nullable<ReportingReportCategory>[]>;
    reportingDeleteReportCategoryById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory> | Promise<Nullable<ReportingReportCategory>>;
    reportingDeleteReportCategories(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportCategory>[] | Promise<Nullable<ReportingReportCategory>[]>;
    reportingCreateReportFavorite(payload: ReportingCreateReportFavoriteInput): Nullable<ReportingReportFavorite> | Promise<Nullable<ReportingReportFavorite>>;
    reportingCreateReportsFavorites(payload: Nullable<ReportingCreateReportFavoriteInput>[]): boolean | Promise<boolean>;
    reportingUpdateReportFavoriteById(payload: ReportingUpdateReportFavoriteByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportFavorite> | Promise<Nullable<ReportingReportFavorite>>;
    reportingDeleteReportFavoriteById(reportId: string, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportFavorite> | Promise<Nullable<ReportingReportFavorite>>;
    reportingDeleteReportsFavorites(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReportFavorite>[] | Promise<Nullable<ReportingReportFavorite>[]>;
    reportingCreateReport(payload: ReportingCreateReportInput): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
    reportingUpdateReportById(payload: ReportingUpdateReportByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
    reportingUpdateReports(payload: ReportingUpdateReportsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport>[] | Promise<Nullable<ReportingReport>[]>;
    reportingDeleteReportById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport> | Promise<Nullable<ReportingReport>>;
    reportingDeleteReports(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ReportingReport>[] | Promise<Nullable<ReportingReport>[]>;
    reportingExecuteReportReport(payload: ReportingExecuteReportInput): ReportingReportResult | Promise<ReportingReportResult>;
    reportingToggleReportFavoriteReport(payload: ReportingUpdateReportByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    sapIntegrationCreateSapEventLog(payload: SapIntegrationCreateSapEventLogInput): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
    sapIntegrationUpdateSapEventLogById(payload: SapIntegrationUpdateSapEventLogByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
    sapIntegrationUpdateSapEventLogs(payload: SapIntegrationUpdateSapEventLogsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog>[] | Promise<Nullable<SapIntegrationSapEventLog>[]>;
    sapIntegrationUpsertSapEventLog(payload: SapIntegrationUpdateSapEventLogByIdInput): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
    sapIntegrationDeleteSapEventLogById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog> | Promise<Nullable<SapIntegrationSapEventLog>>;
    sapIntegrationDeleteSapEventLogs(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapEventLog>[] | Promise<Nullable<SapIntegrationSapEventLog>[]>;
    sapIntegrationCreateSapSyncError(payload: SapIntegrationCreateSapSyncErrorInput): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
    sapIntegrationUpdateSapSyncErrorById(payload: SapIntegrationUpdateSapSyncErrorByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
    sapIntegrationUpdateSapSyncErrors(payload: SapIntegrationUpdateSapSyncErrorsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError>[] | Promise<Nullable<SapIntegrationSapSyncError>[]>;
    sapIntegrationUpsertSapSyncError(payload: SapIntegrationUpdateSapSyncErrorByIdInput): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
    sapIntegrationDeleteSapSyncErrorById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError> | Promise<Nullable<SapIntegrationSapSyncError>>;
    sapIntegrationDeleteSapSyncErrors(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncError>[] | Promise<Nullable<SapIntegrationSapSyncError>[]>;
    sapIntegrationCreateSapSyncState(payload: SapIntegrationCreateSapSyncStateInput): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
    sapIntegrationUpdateSapSyncStateById(payload: SapIntegrationUpdateSapSyncStateByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
    sapIntegrationUpdateSapSyncStates(payload: SapIntegrationUpdateSapSyncStatesInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState>[] | Promise<Nullable<SapIntegrationSapSyncState>[]>;
    sapIntegrationUpsertSapSyncState(payload: SapIntegrationUpdateSapSyncStateByIdInput): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
    sapIntegrationDeleteSapSyncStateById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState> | Promise<Nullable<SapIntegrationSapSyncState>>;
    sapIntegrationDeleteSapSyncStates(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<SapIntegrationSapSyncState>[] | Promise<Nullable<SapIntegrationSapSyncState>[]>;
    toolsCreateKeyValue(payload: ToolsCreateKeyValueInput): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
    toolsCreateKeyValues(payload: Nullable<ToolsCreateKeyValueInput>[]): boolean | Promise<boolean>;
    toolsUpdateKeyValueById(payload: ToolsUpdateKeyValueByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
    toolsDeleteKeyValueById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsKeyValue> | Promise<Nullable<ToolsKeyValue>>;
    toolsDeleteKeyValues(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsKeyValue>[] | Promise<Nullable<ToolsKeyValue>[]>;
    toolsUpdateMigrationById(payload: ToolsUpdateMigrationByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration> | Promise<Nullable<ToolsMigration>>;
    toolsUpdateMigrations(payload: ToolsUpdateMigrationsInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration>[] | Promise<Nullable<ToolsMigration>[]>;
    toolsDeleteMigrationById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration> | Promise<Nullable<ToolsMigration>>;
    toolsDeleteMigrations(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsMigration>[] | Promise<Nullable<ToolsMigration>[]>;
    toolsUpScriptMigration(payload: ToolsUpdateMigrationByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    toolsDownScriptMigration(payload: ToolsUpdateMigrationByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    toolsRunScriptsMigration(payload: ToolsUpdateMigrationByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    toolsUpdateProcedureById(payload: ToolsUpdateProcedureByIdInput, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure> | Promise<Nullable<ToolsProcedure>>;
    toolsUpdateProcedures(payload: ToolsUpdateProceduresInput, query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure>[] | Promise<Nullable<ToolsProcedure>[]>;
    toolsDeleteProcedureById(id: string, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure> | Promise<Nullable<ToolsProcedure>>;
    toolsDeleteProcedures(query?: Nullable<QueryStatementInput>, constraint?: Nullable<QueryStatementInput>): Nullable<ToolsProcedure>[] | Promise<Nullable<ToolsProcedure>[]>;
    toolsUpScriptProcedure(payload: ToolsUpdateProcedureByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    toolsDownScriptProcedure(payload: ToolsUpdateProcedureByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    toolsCheckScriptProcedure(payload: ToolsUpdateProcedureByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
    toolsRunScriptsProcedure(payload: ToolsUpdateProcedureByIdInput, constraint?: Nullable<QueryStatementInput>): boolean | Promise<boolean>;
}

export interface HubAppAccount {
    appId: string;
    app?: Nullable<HubApp>;
    accountId: string;
    account?: Nullable<IamAccount>;
    isFavorite: GraphQLBoolean;
    x?: Nullable<GraphQLInt>;
    y?: Nullable<GraphQLInt>;
}

export interface HubApp {
    id: string;
    rowId: GraphQLInt;
    code: GraphQLString;
    name: GraphQLString;
    description?: Nullable<GraphQLString>;
    url: GraphQLString;
    icon?: Nullable<GraphQLString>;
    color?: Nullable<GraphQLString>;
    sort?: Nullable<GraphQLInt>;
    applicationId: string;
    application?: Nullable<OAuthApplication>;
    isActive: GraphQLBoolean;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
    credentials?: Nullable<HubAppCredentials>;
}

export interface HubAppCredentials {
    hubServerUrl: GraphQLString;
    code: GraphQLString;
    secret: GraphQLString;
    redirectUri: GraphQLString;
}

export interface HubToggleFavoriteResult {
    appId: string;
    isFavorite: GraphQLBoolean;
}

export interface HubAppPreference {
    appId: string;
    isFavorite: GraphQLBoolean;
    x?: Nullable<GraphQLInt>;
    y?: Nullable<GraphQLInt>;
}

export interface IamAccount {
    id: string;
    rowId: GraphQLInt;
    type: IamAccountTypeEnum;
    code?: Nullable<GraphQLString>;
    email?: Nullable<GraphQLString>;
    username: GraphQLString;
    isActive: GraphQLBoolean;
    clientId: string;
    client?: Nullable<OAuthClient>;
    tags?: Nullable<GraphQLString[]>;
    scopes?: Nullable<GraphQLString[]>;
    dApplicationCodes: GraphQLString[];
    dPermissions: JSON;
    dTenants: string[];
    meta?: Nullable<JSON>;
    roles?: Nullable<Nullable<IamRole>[]>;
    tenants?: Nullable<Nullable<IamTenant>[]>;
    user?: Nullable<IamUser>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IamBoundedContext {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    root: GraphQLString;
    sort?: Nullable<GraphQLInt>;
    isActive: GraphQLBoolean;
    permissions?: Nullable<Nullable<IamPermission>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IamPermissionRole {
    permissionId: string;
    permission?: Nullable<IamPermission>;
    roleId: string;
    role?: Nullable<IamRole>;
}

export interface IamPermission {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    boundedContextId: string;
    boundedContext?: Nullable<IamBoundedContext>;
    roles?: Nullable<Nullable<IamRole>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IamRoleAccount {
    roleId: string;
    role?: Nullable<IamRole>;
    accountId: string;
    account?: Nullable<IamAccount>;
}

export interface IamRole {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    code?: Nullable<GraphQLString>;
    defaultRedirection?: Nullable<GraphQLString>;
    hasHiddenVerticalNavigation?: Nullable<GraphQLBoolean>;
    isMaster: GraphQLBoolean;
    permissions?: Nullable<Nullable<IamPermission>[]>;
    accounts?: Nullable<Nullable<IamAccount>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IamTag {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IamTenantAccount {
    tenantId: string;
    tenant?: Nullable<IamTenant>;
    accountId: string;
    account?: Nullable<IamAccount>;
}

export interface IamTenant {
    id: string;
    rowId: GraphQLInt;
    parentId?: Nullable<string>;
    parent?: Nullable<IamTenant>;
    name: GraphQLString;
    code?: Nullable<GraphQLString>;
    logo?: Nullable<JSON>;
    isActive: GraphQLBoolean;
    meta?: Nullable<JSON>;
    accounts?: Nullable<Nullable<IamAccount>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface IamUser {
    id: string;
    rowId: GraphQLInt;
    accountId: string;
    account?: Nullable<IamAccount>;
    name: GraphQLString;
    surname?: Nullable<GraphQLString>;
    avatar?: Nullable<GraphQLString>;
    mobile?: Nullable<GraphQLString>;
    langId?: Nullable<string>;
    password?: Nullable<GraphQLString>;
    isTwoFactorAuthenticationEnabled: GraphQLBoolean;
    twoFactorAuthenticationSecret?: Nullable<GraphQLString>;
    rememberToken?: Nullable<GraphQLString>;
    meta?: Nullable<JSON>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface NorthwindShipment {
    id: string;
    rowId: GraphQLInt;
    executedAt: GraphQLISODateTime;
    status: NorthwindShipmentStatusEnum;
    attemptNumber: GraphQLInt;
    payload?: Nullable<JSON>;
    response?: Nullable<GraphQLString>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthAccessToken {
    id: string;
    rowId: GraphQLInt;
    clientId: string;
    client?: Nullable<OAuthClient>;
    accountId?: Nullable<string>;
    token: GraphQLString;
    name?: Nullable<GraphQLString>;
    isRevoked: GraphQLBoolean;
    expiresAt?: Nullable<GraphQLISODateTime>;
    refreshToken?: Nullable<OAuthRefreshToken>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthApplicationClient {
    applicationId: string;
    application?: Nullable<OAuthApplication>;
    clientId: string;
    client?: Nullable<OAuthClient>;
}

export interface OAuthApplication {
    id: string;
    rowId: GraphQLInt;
    code: GraphQLString;
    name: GraphQLString;
    secret?: Nullable<GraphQLString>;
    isMaster: GraphQLBoolean;
    clients?: Nullable<Nullable<OAuthClient>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthAuthorizationCode {
    id: string;
    rowId: GraphQLInt;
    code: GraphQLString;
    clientId: string;
    client?: Nullable<OAuthClient>;
    accountId: string;
    redirectUri: GraphQLString;
    scopes?: Nullable<JSON>;
    codeChallenge?: Nullable<GraphQLString>;
    codeChallengeMethod?: Nullable<GraphQLString>;
    expiresAt: GraphQLISODateTime;
    isUsed: GraphQLBoolean;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthClient {
    id: string;
    rowId: GraphQLInt;
    grantType: OAuthClientGrantTypeEnum;
    applications?: Nullable<Nullable<OAuthApplication>[]>;
    scopeOptions?: Nullable<GraphQLString[]>;
    name: GraphQLString;
    isMaster: GraphQLBoolean;
    authUrl?: Nullable<GraphQLString>;
    redirect?: Nullable<GraphQLString>;
    accessTokenLifetimeSeconds?: Nullable<GraphQLInt>;
    refreshTokenLifetimeSeconds?: Nullable<GraphQLInt>;
    isActive: GraphQLBoolean;
    accessTokens?: Nullable<Nullable<OAuthAccessToken>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthCredential {
    id: string;
    rowId: GraphQLInt;
    grantType: OAuthCredentialGrantTypeEnum;
    accountId: string;
    account?: Nullable<IamAccount>;
    accessTokenId?: Nullable<string>;
    accessToken?: Nullable<OAuthAccessToken>;
    refreshTokenId?: Nullable<string>;
    refreshToken?: Nullable<OAuthRefreshToken>;
    ipAddress?: Nullable<GraphQLString>;
    userAgent?: Nullable<GraphQLString>;
    createdAt?: Nullable<GraphQLTimestamp>;
    updatedAt?: Nullable<GraphQLTimestamp>;
    deletedAt?: Nullable<GraphQLTimestamp>;
}

export interface OAuthTokens {
    accessToken: string;
    refreshToken: string;
    tokenType: string;
    expiresIn: number;
}

export interface OAuthRefreshToken {
    id: string;
    rowId: GraphQLInt;
    accessTokenId: string;
    accessToken?: Nullable<OAuthAccessToken>;
    token: GraphQLString;
    isRevoked: GraphQLBoolean;
    expiresAt?: Nullable<GraphQLISODateTime>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface OAuthScope {
    id: string;
    rowId: GraphQLInt;
    code: GraphQLString;
    name: GraphQLString;
    roleIds?: Nullable<string[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface PartnerPartnerReplica {
    id: string;
    rowId: GraphQLInt;
    businessPartner: GraphQLString;
    name?: Nullable<GraphQLString>;
    active: GraphQLBoolean;
    addressCity?: Nullable<GraphQLString>;
    addressCountry?: Nullable<GraphQLString>;
    syncedAt?: Nullable<GraphQLISODateTime>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface QueueManagerJobCounts {
    latest: number;
    active: number;
    waiting: number;
    waitingChildren: number;
    prioritized: number;
    completed: number;
    failed: number;
    delayed: number;
    paused: number;
}

export interface QueueManagerRetentionWindow {
    count?: Nullable<number>;
    age?: Nullable<number>;
}

export interface QueueManagerRetention {
    completed?: Nullable<QueueManagerRetentionWindow>;
    failed?: Nullable<QueueManagerRetentionWindow>;
}

export interface QueueManagerQueueSummary {
    name: string;
    counts: QueueManagerJobCounts;
    isPaused: boolean;
    retention?: Nullable<QueueManagerRetention>;
}

export interface QueueManagerJobJson {
    id?: Nullable<string>;
    name: string;
    timestamp: number;
    processedOn?: Nullable<number>;
    finishedOn?: Nullable<number>;
    attemptsMade: number;
    failedReason?: Nullable<string>;
    stacktrace: string[];
    data?: Nullable<JSON>;
    returnValue?: Nullable<JSON>;
    opts?: Nullable<JSON>;
    delay?: Nullable<number>;
    progress?: Nullable<JSON>;
}

export interface QueueManagerJob {
    json: QueueManagerJobJson;
    state: string;
    logs: string[];
}

export interface QueueManagerPaginatedJobs {
    jobs: QueueManagerJobJson[];
    totalCount: number;
    page: number;
    pageSize: number;
}

export interface QueueManagerRedisMemory {
    used: number;
    total: number;
    peak: number;
    fragmentationRatio: number;
}

export interface QueueManagerRedisClients {
    connected: number;
    blocked: number;
}

export interface QueueManagerRedisStats {
    version: string;
    mode: string;
    port: number;
    os: string;
    uptime: number;
    memory: QueueManagerRedisMemory;
    clients: QueueManagerRedisClients;
}

export interface QueueManagerMetricsMeta {
    count: number;
    prevTS: number;
    prevCount: number;
}

export interface QueueManagerMetrics {
    meta: QueueManagerMetricsMeta;
    data: number[];
    count: number;
}

export interface ReportingReportCategory {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    color: GraphQLString;
    reports?: Nullable<Nullable<ReportingReport>[]>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ReportingReportFavorite {
    reportId: string;
    report?: Nullable<ReportingReport>;
    accountId: string;
    account?: Nullable<IamAccount>;
    isFavorite: GraphQLBoolean;
}

export interface ReportingReport {
    id: string;
    rowId: GraphQLInt;
    definitionKey: GraphQLString;
    name: GraphQLString;
    description?: Nullable<GraphQLString>;
    categoryId: string;
    category?: Nullable<ReportingReportCategory>;
    owner?: Nullable<GraphQLString>;
    updateFrequency?: Nullable<GraphQLString>;
    selection: JSON;
    isSystem: GraphQLBoolean;
    accountId?: Nullable<string>;
    visibility: GraphQLString;
    tenantId?: Nullable<string>;
    lastRunAt?: Nullable<GraphQLISODateTime>;
    lastRowCount?: Nullable<GraphQLInt>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
    favorites?: Nullable<Nullable<IamAccount>[]>;
}

export interface ReportingColumnMeta {
    key: GraphQLString;
    type: GraphQLString;
    label?: Nullable<GraphQLString>;
    unit?: Nullable<GraphQLString>;
    display?: Nullable<JSON>;
}

export interface ReportingResultMeta {
    total?: Nullable<GraphQLInt>;
    mode: GraphQLString;
}

export interface ReportingReportResult {
    columns: ReportingColumnMeta[];
    rows: JSON;
    meta: ReportingResultMeta;
    tooLarge?: Nullable<GraphQLBoolean>;
}

export interface SapIntegrationSapEventLog {
    id: string;
    rowId: GraphQLInt;
    eventId: GraphQLString;
    type: GraphQLString;
    time: GraphQLISODateTime;
    source: GraphQLString;
    payload?: Nullable<JSON>;
    status: SapIntegrationSapEventLogStatusEnum;
    attempts: GraphQLInt;
    lastAttemptAt?: Nullable<GraphQLISODateTime>;
    connectionId?: Nullable<GraphQLString>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationSapSyncError {
    id: string;
    rowId: GraphQLInt;
    source: SapIntegrationSapSyncErrorSourceEnum;
    entityType: GraphQLString;
    entityKey?: Nullable<GraphQLString>;
    stage: SapIntegrationSapSyncErrorStageEnum;
    errorMessage: GraphQLString;
    payload?: Nullable<JSON>;
    eventId?: Nullable<GraphQLString>;
    connectionId?: Nullable<GraphQLString>;
    occurredAt: GraphQLISODateTime;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface SapIntegrationSapSyncState {
    id: string;
    rowId: GraphQLInt;
    connectionId?: Nullable<GraphQLString>;
    entityType: GraphQLString;
    lastSyncAt?: Nullable<GraphQLISODateTime>;
    processedCount: GraphQLInt;
    failedCount: GraphQLInt;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsKeyValue {
    id: string;
    rowId: GraphQLInt;
    key: GraphQLString;
    type: ToolsKeyValueTypeEnum;
    value?: Nullable<GraphQLString>;
    isCached: GraphQLBoolean;
    isActive: GraphQLBoolean;
    description?: Nullable<GraphQLString>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsMigration {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    isActive: GraphQLBoolean;
    isExecuted: GraphQLBoolean;
    upScript?: Nullable<GraphQLString>;
    downScript?: Nullable<GraphQLString>;
    executionOrder?: Nullable<GraphQLInt>;
    executedAt?: Nullable<GraphQLISODateTime>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface ToolsProcedure {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    type: ToolsProcedureTypeEnum;
    version: GraphQLInt;
    isActive: GraphQLBoolean;
    isExecuted: GraphQLBoolean;
    isUpdated: GraphQLBoolean;
    upScript?: Nullable<GraphQLString>;
    downScript?: Nullable<GraphQLString>;
    sort?: Nullable<GraphQLInt>;
    hash?: Nullable<GraphQLString>;
    executedAt?: Nullable<GraphQLISODateTime>;
    checkedAt?: Nullable<GraphQLISODateTime>;
    createdAt?: Nullable<GraphQLISODateTime>;
    updatedAt?: Nullable<GraphQLISODateTime>;
    deletedAt?: Nullable<GraphQLISODateTime>;
}

export interface CoreLang {
    id: GraphQLString;
    name: GraphQLString;
    image?: Nullable<GraphQLString>;
    iso6392: GraphQLString;
    iso6393: GraphQLString;
    ietf: GraphQLString;
    customCode?: Nullable<GraphQLString>;
    dir: CoreLangDir;
    sort?: Nullable<GraphQLInt>;
    isActive: GraphQLBoolean;
    createdAt?: Nullable<GraphQLString>;
    updatedAt?: Nullable<GraphQLString>;
    deletedAt?: Nullable<GraphQLString>;
}

export interface Pagination {
    total: GraphQLInt;
    count: GraphQLInt;
    rows: Nullable<JSON>[];
}

export type JSON = any;
export type Any = any;
export type Upload = any;
export type GraphQLString = any;
export type GraphQLInt = any;
export type GraphQLFloat = any;
export type GraphQLBoolean = any;
export type GraphQLISODateTime = any;
export type GraphQLTimestamp = any;
type Nullable<T> = T | null;
