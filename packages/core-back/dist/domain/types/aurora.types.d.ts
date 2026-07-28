import { AuditingRunner, QueryStatement } from '../persistence';
export type LiteralObject = Record<string, any>;
export interface AuditingAccount {
    id: string;
    email: string;
}
export interface AuditingMeta<T extends AuditingAccount = AuditingAccount> {
    ip?: string;
    auditingRunner?: AuditingRunner;
    userAgent?: string;
    method?: string;
    baseUrl?: string;
    params?: {
        [key: string]: any;
    };
    query?: {
        [key: string]: any;
    };
    body?: {
        [key: string]: any;
    };
    account: T;
    operationId?: string;
    operationSort?: number;
    tags?: string[] | ((oldValue: any, newValue: any, auditingMeta: AuditingMeta) => string[]);
    id?: string;
}
export declare enum AuditingSideEffectEvent {
    CREATED = "CREATED",
    BULK_CREATED = "BULK_CREATED",
    UPDATED = "UPDATED",
    BULK_UPDATED = "BULK_UPDATED",
    DELETED = "DELETED",
    BULK_DELETED = "BULK_DELETED",
    RESTORED = "RESTORED",
    BULK_RESTORED = "BULK_RESTORED",
    UPSERTED = "UPSERTED"
}
export declare enum CoreSearchKeyLang {
    ID = "id",
    IETF = "ietf",
    ISO6392 = "iso6392",
    ISO6393 = "iso6393"
}
export interface CQMetadata {
    timezone?: string;
    repositoryOptions?: LiteralObject;
    meta?: LiteralObject;
    excludeMapModelToAggregate?: boolean;
}
export interface DataValueObject {
    addTimezone?: string;
    currentDate?: boolean;
    currentTimestamp?: boolean;
    haveToEncrypt?: boolean;
    applyTimezone?: string;
}
export interface HandlerMeta {
    timezone?: string;
    repositoryOptions?: RepositoryOptions;
    meta?: Record<string, unknown>;
}
export interface HookResponse {
    queryStatement?: QueryStatement;
    cQMetadata?: CQMetadata;
    handlerMeta?: HandlerMeta;
}
export interface Jwt {
    jit: string;
    aci: string;
    iss: string;
    iat: number;
    nbf: number;
    exp: number | null;
    scopes?: string;
}
export interface MapperOptions {
    eagerLoading: boolean;
}
export declare enum PromiseSettledResultStatus {
    FULFILLED = "fulfilled",
    REJECTED = "rejected"
}
/**
 * Metadata passed to handler methods.
 * Replaces scattered timezone/auditing args with a single object.
 * Always the LAST argument in handler signatures.
 */
export interface RepositoryOptions {
    auditing?: AuditingMeta;
    [key: string]: unknown;
}
export interface SeederBoundedContext {
    id: string;
    name: string;
    root: string;
    sort: number;
    isActive: boolean;
}
export interface SeederPermission {
    id: string;
    name: string;
    boundedContextId: string;
    roleIds?: string[];
}
export interface ValidationRules {
    name?: string;
    nullable?: boolean;
    undefinable?: boolean;
    length?: number;
    minLength?: number;
    maxLength?: number;
    enumOptions?: string[];
    decimals?: number[];
    unsigned?: boolean;
    default?: any;
}
//# sourceMappingURL=aurora.types.d.ts.map