export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
export type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
export type MakeOptional<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]?: Maybe<T[SubKey]> };
export type MakeMaybe<T, K extends keyof T> = Omit<T, K> & { [SubKey in K]: Maybe<T[SubKey]> };
export type MakeEmpty<T extends { [key: string]: unknown }, K extends keyof T> = { [_ in K]?: never };
export type Incremental<T> = T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
  Any: { input: any; output: any; }
  GraphQLBoolean: { input: boolean; output: boolean; }
  GraphQLFloat: { input: number; output: number; }
  GraphQLISODateTime: { input: string; output: string; }
  GraphQLInt: { input: number; output: number; }
  GraphQLString: { input: string; output: string; }
  GraphQLTimestamp: { input: number; output: number; }
  JSON: { input: any; output: any; }
  Upload: { input: File; output: File; }
};

export type CoreLang = {
  __typename?: 'CoreLang';
  createdAt?: Maybe<Scalars['GraphQLString']['output']>;
  customCode?: Maybe<Scalars['GraphQLString']['output']>;
  deletedAt?: Maybe<Scalars['GraphQLString']['output']>;
  dir: CoreLangDir;
  id: Scalars['GraphQLString']['output'];
  ietf: Scalars['GraphQLString']['output'];
  image?: Maybe<Scalars['GraphQLString']['output']>;
  isActive: Scalars['GraphQLBoolean']['output'];
  iso6392: Scalars['GraphQLString']['output'];
  iso6393: Scalars['GraphQLString']['output'];
  name: Scalars['GraphQLString']['output'];
  sort?: Maybe<Scalars['GraphQLInt']['output']>;
  updatedAt?: Maybe<Scalars['GraphQLString']['output']>;
};

export enum CoreLangDir {
  LTR = 'LTR',
  RTL = 'RTL'
}

export enum CoreSearchKeyLang {
  id = 'id',
  ietf = 'ietf',
  iso6392 = 'iso6392',
  iso6393 = 'iso6393'
}

export type IamCreateTagInput = {
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type IamTag = {
  __typename?: 'IamTag';
  /** Timestamp when the tag was created. Automatically set on record insertion. Part of the audit trail for tracking tag lifecycle and usage patterns. Used for reporting on tag creation and organizational metadata evolution. */
  createdAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  /** Soft delete timestamp. NULL indicates an active tag. When set, the tag is excluded from normal queries but preserved for audit trail and historical data integrity. Soft-deleted tags remain referenced in account.tags arrays until those accounts are updated. Used for maintaining data consistency while allowing tag cleanup. Tags can be recovered by setting this to NULL. */
  deletedAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  /** Unique identifier for the tag. UUID v4 format, generated automatically on creation. Used as primary key and for referencing this tag across the system. */
  id: Scalars['ID']['output'];
  /** The tag name or label (e.g., "VIP", "Beta-Tester", "EMEA-Region", "Finance-Department"). Limited to 64 characters for consistency with account.tags array elements. Should be descriptive and follow organizational naming conventions. Case-sensitive for precise matching. Recommended format: PascalCase or kebab-case for multi-word tags. Cannot be empty. Enforced as unique at database level to prevent duplicate tags and ensure consistent referencing across accounts. */
  name: Scalars['GraphQLString']['output'];
  /** Auto-incrementing sequential identifier for the tag. Used for internal ordering, efficient queries, and legacy system compatibility. Unlike the UUID "id", this provides a human-readable sequential number that maintains insertion order. Useful for pagination and sorting operations. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp of the last modification to this tag. Automatically updated on any field change (typically name changes). Used for tracking tag evolution and cache invalidation. Helps identify recently modified tags for synchronization and audit purposes. */
  updatedAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
};

export type IamUpdateTagByIdInput = {
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type IamUpdateTagsInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type LibraryBook = {
  __typename?: 'LibraryBook';
  /** Timestamp when the permission was created. Automatically set on record creation. Part of the audit trail for tracking permission lifecycle. */
  createdAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  /** Soft delete timestamp. NULL indicates an active permission. When set, the permission is hidden from normal queries but preserved for audit purposes. Permissions with deletedAt set cannot be assigned to new roles. */
  deletedAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
  /** Unique identifier for the permission. UUID v4 format, generated automatically on creation. Used as primary key for referencing this permission across the system. */
  id: Scalars['ID']['output'];
  /** Unique permission name used to evaluate authorization. Format follows convention: [BoundedContext].[Action][Resource] (e.g., 'Iam.CreateUser'). Used by the authorization system to check if a user can access specific resources or perform certain actions. */
  name: Scalars['GraphQLString']['output'];
  /** Unique sequential identifier for internal database operations. Auto-incremented integer used for ordering and optimized queries. Not exposed in the API. */
  rowId: Scalars['GraphQLInt']['output'];
  /** Timestamp of the last modification to this permission. Automatically updated on any change. Used for tracking permission evolution and cache invalidation. */
  updatedAt?: Maybe<Scalars['GraphQLTimestamp']['output']>;
};

export type LibraryCreateBookInput = {
  id: Scalars['ID']['input'];
  name: Scalars['GraphQLString']['input'];
};

export type LibraryUpdateBookByIdInput = {
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type LibraryUpdateBooksInput = {
  id?: InputMaybe<Scalars['ID']['input']>;
  name?: InputMaybe<Scalars['GraphQLString']['input']>;
};

export type Mutation = {
  __typename?: 'Mutation';
  iamCreateTag?: Maybe<IamTag>;
  iamDeleteTagById?: Maybe<IamTag>;
  iamUpdateTagById?: Maybe<IamTag>;
  libraryCreateBook?: Maybe<LibraryBook>;
  libraryCreateBooks: Scalars['Boolean']['output'];
  libraryDeleteBookById?: Maybe<LibraryBook>;
  libraryDeleteBooks: Array<Maybe<LibraryBook>>;
  libraryUpdateBookById?: Maybe<LibraryBook>;
  libraryUpdateBooks: Array<Maybe<LibraryBook>>;
  libraryUpsertBook?: Maybe<LibraryBook>;
};


export type MutationIamCreateTagArgs = {
  payload: IamCreateTagInput;
};


export type MutationIamDeleteTagByIdArgs = {
  constraint?: InputMaybe<QueryStatement>;
  id: Scalars['ID']['input'];
};


export type MutationIamUpdateTagByIdArgs = {
  constraint?: InputMaybe<QueryStatement>;
  payload: IamUpdateTagByIdInput;
};


export type MutationLibraryCreateBookArgs = {
  payload: LibraryCreateBookInput;
};


export type MutationLibraryCreateBooksArgs = {
  payload: Array<InputMaybe<LibraryCreateBookInput>>;
};


export type MutationLibraryDeleteBookByIdArgs = {
  constraint?: InputMaybe<QueryStatement>;
  id: Scalars['ID']['input'];
};


export type MutationLibraryDeleteBooksArgs = {
  constraint?: InputMaybe<QueryStatement>;
  query?: InputMaybe<QueryStatement>;
};


export type MutationLibraryUpdateBookByIdArgs = {
  constraint?: InputMaybe<QueryStatement>;
  payload: LibraryUpdateBookByIdInput;
};


export type MutationLibraryUpdateBooksArgs = {
  constraint?: InputMaybe<QueryStatement>;
  payload: LibraryUpdateBooksInput;
  query?: InputMaybe<QueryStatement>;
};


export type MutationLibraryUpsertBookArgs = {
  payload: LibraryUpdateBookByIdInput;
};

export type Pagination = {
  __typename?: 'Pagination';
  /** Number of items filtered according to query */
  count: Scalars['GraphQLInt']['output'];
  /** Query object data */
  rows: Array<Maybe<Scalars['JSON']['output']>>;
  /** Total possible objects displayed */
  total: Scalars['GraphQLInt']['output'];
};

export type Query = {
  __typename?: 'Query';
  coreGetBase64FromFile?: Maybe<Scalars['GraphQLString']['output']>;
  coreGetFallbackLang?: Maybe<CoreLang>;
  coreGetLangs: Array<Maybe<CoreLang>>;
  coreGetSearchKeyLang?: Maybe<CoreSearchKeyLang>;
  hello?: Maybe<Scalars['String']['output']>;
  iamFindTag?: Maybe<IamTag>;
  iamFindTagById?: Maybe<IamTag>;
  iamGetTags: Array<Maybe<IamTag>>;
  iamPaginateTags: Pagination;
  libraryFindBook?: Maybe<LibraryBook>;
  libraryFindBookById?: Maybe<LibraryBook>;
  libraryGetBooks: Array<Maybe<LibraryBook>>;
  libraryGetRawBooks?: Maybe<Scalars['Any']['output']>;
  libraryPaginateBooks: Pagination;
};


export type QueryCoreGetBase64FromFileArgs = {
  filename: Scalars['GraphQLString']['input'];
  relativePathSegments: Array<Scalars['GraphQLString']['input']>;
};


export type QueryIamFindTagArgs = {
  constraint?: InputMaybe<QueryStatement>;
  query?: InputMaybe<QueryStatement>;
};


export type QueryIamFindTagByIdArgs = {
  constraint?: InputMaybe<QueryStatement>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryIamGetTagsArgs = {
  constraint?: InputMaybe<QueryStatement>;
  query?: InputMaybe<QueryStatement>;
};


export type QueryIamPaginateTagsArgs = {
  constraint?: InputMaybe<QueryStatement>;
  query?: InputMaybe<QueryStatement>;
};


export type QueryLibraryFindBookArgs = {
  constraint?: InputMaybe<QueryStatement>;
  query?: InputMaybe<QueryStatement>;
};


export type QueryLibraryFindBookByIdArgs = {
  constraint?: InputMaybe<QueryStatement>;
  id?: InputMaybe<Scalars['ID']['input']>;
};


export type QueryLibraryGetBooksArgs = {
  constraint?: InputMaybe<QueryStatement>;
  query?: InputMaybe<QueryStatement>;
};


export type QueryLibraryGetRawBooksArgs = {
  constraint?: InputMaybe<QueryStatement>;
  query?: InputMaybe<QueryStatement>;
};


export type QueryLibraryPaginateBooksArgs = {
  constraint?: InputMaybe<QueryStatement>;
  query?: InputMaybe<QueryStatement>;
};

/**
 * -----------------------------------------------------------------------------
 * # QueryStatement → Query Options (How-To)
 * -----------------------------------------------------------------------------
 * It explains how to express Sequelize queries through your GraphQL input:
 *
 * ```graphql
 * input QueryStatement {
 *   where: JSON
 *   attributes: JSON
 *   include: [GraphQLString]
 *   order: JSON
 *   group: JSON
 *   limit: GraphQLInt
 *   offset: GraphQLInt
 *   distinct: GraphQLBoolean
 *   col: GraphQLString
 * }
 * ```
 *
 * ## GENERAL NOTES
 * - **WHERE operators**: Sequelize uses Symbol operators (e.g., `[Op.gte]`) but the API must use _stringified_ keys wrapped in brackets, e.g. `"[gte]"`, `"[or]"`.
 *   ```json
 *   { "where": { "age": { "[gte]": 18 } } }
 *   ```
 * - **INCLUDE**: Prefer association names:
 *   ```json
 *   { "include": [ { "association": "tableToRelate" } ] }
 *   ```
 *   You can nest includes, add `where`/`attributes`/`required` per-include, etc.
 * - **DIALECTS**: Some operators (`iLike`, `regexp`, array containment) are dialect-specific.
 *
 * # WHERE — Filtering
 * Combine field predicates and logical operators.
 *
 * ### Logical combinations
 * ```json
 * {
 *   "where": {
 *     "[and]": [
 *       { "status": "active" },
 *       { "age": { "[gte]": 18 } }
 *     ]
 *   }
 * }
 * ```
 *
 * Other forms:
 * ```json
 * { "where": { "[or]": [ { "role": "admin" }, { "role": "editor" } ] } }
 * { "where": { "[not]": { "deletedAt": { "[ne]": null } } } }
 * ```
 *
 * Supported: `[and]`, `[or]`, `[not]`.
 *
 * ### Filtering on included associations
 * When you use include to join related tables, you can filter on fields of the included association directly from the top-level where using path syntax.
 * This requires wrapping the association and field name in $...$.
 *
 * Example: filter by a field of an included association:
 * ```json
 * {
 *   "include": [ { "association": "tableToRelate" } ],
 *   "where": { "$tableToRelate.name$": "nameToSearch" }
 * }
 * ```
 * This will generate a condition on the name column of the tableToRelate join.
 *
 * ### Disambiguating columns with the same name
 * If both the root table and the included association contain columns with the same name, you must qualify the column with its table (or alias) inside $...$ to avoid ambiguity.
 *
 * Example:
 * ```json
 * {
 *   "include": [ { "association": "tableToRelate" } ],
 *   "where": { "$TableToRelate.name$": "nameToSearch" }
 * }
 * ```
 * This makes sure the condition applies to the name column of the TableToRelate table instead of the root table.
 *
 * Conclusion:
 * When performing queries with include joins, you can target columns of either the root table or the included tables by wrapping the table/association name and column in $...$.
 * Use the association alias defined in the include or the actual table name to fully control filtering across joined tables.
 *
 * ### Equality & nulls
 * ```json
 * { "where": { "id": 123 } }
 * { "where": { "id": { "[eq]": 123 } } }
 * { "where": { "tenantId": { "[ne]": "public" } } }
 * { "where": { "deletedAt": { "[is]": null } } }
 * ```
 *
 * Supported: `[eq]`, `[ne]`, `[is]`.
 *
 * ### Comparisons (numbers/dates)
 * ```json
 * { "where": { "price": { "[gt]": 10 } } }
 * { "where": { "price": { "[gte]": 10, "[lte]": 100 } } }
 * { "where": { "createdAt": { "[lt]": "2025-01-01T00:00:00Z" } } }
 * ```
 *
 * Supported: `[gt]`, `[gte]`, `[lt]`, `[lte]`.
 *
 * ### Ranges
 * ```json
 * { "where": { "score": { "[between]": [70, 90] } } }
 * { "where": { "score": { "[notBetween]": [0, 10] } } }
 * ```
 *
 * Supported: `[between]`, `[notBetween]`.
 *
 * ### Sets (IN / NOT IN)
 * ```json
 * { "where": { "status": { "[in]": ["draft", "published"] } } }
 * { "where": { "status": { "[notIn]": ["archived"] } } }
 * ```
 *
 * Supported: `[in]`, `[notIn]`.
 *
 * ### Pattern matching (strings)
 * ```json
 * { "where": { "name": { "[like]": "%desk%" } } }
 * { "where": { "name": { "[notLike]": "Admin%" } } }
 * { "where": { "name": { "[iLike]": "%madrid%" } } }
 * { "where": { "name": { "[notILike]": "TEST%" } } }
 * { "where": { "name": { "[startsWith]": "Pro" } } }
 * { "where": { "name": { "[endsWith]": "Max" } } }
 * { "where": { "name": { "[substring]": "Air" } } }
 * { "where": { "sku":  { "[regexp]": "^[A-Z]{3}-[0-9]+$" } } }
 * { "where": { "sku":  { "[notRegexp]": "test" } } }
 * { "where": { "sku":  { "[iRegexp]": "abc" } } }
 * { "where": { "sku":  { "[notIRegexp]": "xyz" } } }
 * ```
 *
 * Supported: `[like]`, `[notLike]`, `[iLike]`, `[notILike]`, `[startsWith]`, `[endsWith]`, `[substring]`, `[regexp]`, `[notRegexp]`, `[iRegexp]`, `[notIRegexp]`.
 *
 * ### Column vs column
 * ```json
 * { "where": { "updatedAt": { "[col]": "createdAt" } } }
 * ```
 *
 * ### Arrays
 * ```json
 * { "where": { "tags": { "[overlap]": ["react", "node"] } } }
 * { "where": { "tags": { "[contains]": ["graphql"] } } }
 * { "where": { "roles": { "[any]": ["admin", "editor"] } } }
 * ```
 *
 * # INCLUDE — Eager Loading Associations
 * Recommended shape:
 * ```json
 * { "include": [ { "association": "tableToRelate" } ] }
 * ```
 *
 * Include with filters:
 * ```json
 * {
 *   "include": [
 *     {
 *       "association": "fleetAircraft",
 *       "attributes": ["id", "registration"],
 *       "where": { "status": "active" },
 *       "required": true
 *     }
 *   ]
 * }
 * ```
 *
 * - where inside an include turns the join into a filter on the associated table.
 * - required: true makes it an INNER JOIN (exclude parents without a matching child, default is left join).
 * - attributes inside an include limits columns of the associated model.
 *
 * Nested includes:
 * ```json
 * {
 *   "include": [
 *     {
 *       "association": "fleetAircraft",
 *       "include": [
 *         { "association": "aircraftModel" }
 *       ]
 *     }
 *   ]
 * }
 * ```
 *
 * You can also rely on { "include": { "all": true, "nested": true } }
 * (when building queries in code) to include everything recursively.
 * In your API, prefer explicit association names for control and safety.
 *
 * Many-to-many specifics:
 * ```json
 * {
 *   "include": [
 *     {
 *       "association": "userRoles",
 *       "through": { "attributes": ["assignedAt"] }
 *     }
 *   ]
 * }
 * ```
 *
 * Ordering & limiting with includes
 * - You can order by included fields using top-level `order` with a path
 *   (see ORDER section below).
 * - Limiting rows inside a hasMany include requires `separate: true` on that
 *   include in Sequelize (code-level option). If you need this behavior, mirror
 *   it in your API contract; otherwise limits apply at the root result set.
 *
 * ---
 *
 * # ATTRIBUTES — Projection / computed fields
 * The attributes option defines which columns should be returned in the query result.
 * By default, Sequelize selects all columns from the model. With attributes, you can:
 * - Include only specific columns (whitelist).
 * - Exclude specific columns (blacklist).
 * - Rename (alias) columns.
 * - Add computed or aggregated fields using Sequelize functions (fn, col, literal).
 *
 * Select, alias, and compute:
 * ```json
 * {
 *   "attributes": [
 *     "id",
 *     "name",
 *     ["email", "contactEmail"],  // alias
 *     { "fn": "count", "col": "orders.id", "as": "orderCount" }, // aggregate
 *     { "literal": "NOW()", "as": "now" }  // raw SQL literal (use with care)
 *   ]
 * }
 * ```
 *
 * Exclude shape:
 * ```json
 * { "attributes": { "exclude": ["password", "secretToken"] } }
 * ```
 *
 * Notes
 * - `fn`, `col`, `cast`, and `literal` expressions are supported by Sequelize.
 * - Aggregates typically pair with `group`.
 *
 * ---
 *
 * # ORDER — Sorting
 * The order option defines the sort order of the query result set.
 * It accepts an array of sorting rules. Each rule specifies a column (or expression) and the direction (ASC for ascending, DESC for descending).
 *
 * Simple:
 * ```json
 * { "order": [["createdAt", "DESC"]] }
 * { "order": [["name", "ASC"], ["id", "DESC"]] }
 * ```
 * Order by an included model field (path syntax):
 * ```json
 * { "order": [["$fleetAircraft.registration$", "ASC"]] }
 * ```
 * Order by a function:
 * ```json
 * { "order": [[{ "fn": "lower", "col": "name" }, "ASC"]] }
 * ```
 *
 * ---
 *
 * # GROUP — Aggregation
 * The group option is used to aggregate rows in the result set, similar to the SQL GROUP BY clause.
 * It is typically combined with aggregate functions in the attributes field (e.g., COUNT, SUM, AVG).
 *
 * Group by columns/expressions (use with aggregates in attributes):
 * ```json
 * {
 *   "attributes": [
 *     "status",
 *     { "fn": "count", "col": "*", "as": "cnt" }
 *   ],
 *   "group": ["status"],
 *   "order": [["status", "ASC"]]
 * }
 * ```
 *
 * ---
 *
 * # LIMIT / OFFSET — Pagination
 * The limit and offset options are used to control pagination in query results.
 * They correspond to SQL’s LIMIT and OFFSET clauses.
 * - limit → maximum number of rows to return.
 * - offset → number of rows to skip before starting to return results.
 * ```json
 * { "limit": 20, "offset": 40 }
 * ```
 * Notes
 * - With hasMany includes, root rows can duplicate due to joins; use
 *   `"distinct": true` (and optionally `"col": "id"`) when counting.
 * - Per-include limiting needs `separate: true` on that include (code-level).
 *
 * ---
 *
 * # DISTINCT & COL — Counting
 * The distinct option ensures that query results (and counts) are unique, preventing duplicates that may appear when joining associated tables.
 * It corresponds to SQL DISTINCT keyword.
 * ```json
 * { "distinct": true, "col": "id" }
 * ```
 * Notes
 * - `distinct: true` applies COUNT(DISTINCT ...) on the PK (or on `col`).
 * - Use to avoid inflated counts caused by JOINs when using findAndCountAll.
 *
 * ---
 *
 * # END-TO-END EXAMPLES
 * ### Example 1, Active engines with aircraft ordered by registration
 * ```json
 * {
 *   "where": { "status": "active" },
 *   "include": [
 *     {
 *       "association": "fleetAircraft",
 *       "attributes": ["id", "registration"],
 *       "where": { "registration": { "[notLike]": "TEST%" } },
 *       "required": true
 *     }
 *   ],
 *   "order": [["$fleetAircraft.registration$", "ASC"]],
 *   "limit": 50,
 *   "offset": 0,
 *   "distinct": true
 * }
 * ```
 *
 * ### Example 2, Case-insensitive search + range + nested include
 * ```json
 * {
 *   "where": {
 *     "[and]": [
 *       { "name": { "[iLike]": "%aion%" } },
 *       { "createdAt": { "[between]": ["2025-01-01", "2025-12-31"] } }
 *     ]
 *   },
 *   "include": [
 *     { "association": "engineModel", "attributes": ["id", "name"] },
 *     {
 *       "association": "fleetAircraft",
 *       "include": [
 *         { "association": "aircraftModel", "attributes": ["code", "name"] }
 *       ]
 *     }
 *   ],
 *   "order": [["createdAt", "DESC"]]
 * }
 * ```
 *
 * ### Example 2, Aggregation with group
 * ```json
 * {
 *   "attributes": [
 *     "status",
 *     { "fn": "count", "col": "*", "as": "total" }
 *   ],
 *   "group": ["status"],
 *   "order": [["status", "ASC"]]
 * }
 * ```
 *
 * ---
 *
 * # OPERATOR REFERENCE
 * - **Logical**:      [and], [or], [not]
 * - **Equality**:     [eq], [ne], [is]
 * - **Comparison**:   [gt], [gte], [lt], [lte]
 * - **Ranges**:       [between], [notBetween]
 * - **Sets**:         [in], [notIn]
 * - **Patterns**:     [like], [notLike], [iLike], [notILike],
 *                     [startsWith], [endsWith], [substring],
 *                     [regexp], [notRegexp], [iRegexp], [notIRegexp]
 * - **Column ref**:   [col]
 * - **Arrays**:       [overlap], [contains], [contained], [any]
 */
export type QueryStatement = {
  attributes?: InputMaybe<Scalars['JSON']['input']>;
  col?: InputMaybe<Scalars['GraphQLString']['input']>;
  distinct?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  group?: InputMaybe<Scalars['JSON']['input']>;
  having?: InputMaybe<Scalars['Any']['input']>;
  include?: InputMaybe<Scalars['JSON']['input']>;
  indexHints?: InputMaybe<Scalars['JSON']['input']>;
  limit?: InputMaybe<Scalars['GraphQLInt']['input']>;
  lock?: InputMaybe<Scalars['Any']['input']>;
  offset?: InputMaybe<Scalars['GraphQLInt']['input']>;
  order?: InputMaybe<Scalars['JSON']['input']>;
  raw?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  skipLocked?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  subQuery?: InputMaybe<Scalars['GraphQLBoolean']['input']>;
  where?: InputMaybe<Scalars['JSON']['input']>;
};
