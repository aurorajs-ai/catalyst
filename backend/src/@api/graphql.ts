
/*
 * -------------------------------------------------------
 * THIS FILE WAS AUTOMATICALLY GENERATED (DO NOT MODIFY)
 * -------------------------------------------------------
 */

/* tslint:disable */
/* eslint-disable */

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

export interface LibraryCreateBookInput {
    id: string;
    name: GraphQLString;
}

export interface LibraryUpdateBookByIdInput {
    id: string;
    name?: Nullable<GraphQLString>;
}

export interface LibraryUpdateBooksInput {
    id?: Nullable<string>;
    name?: Nullable<GraphQLString>;
}

export interface QueryStatement {
    where?: Nullable<JSON>;
    attributes?: Nullable<JSON>;
    include?: Nullable<JSON>;
    order?: Nullable<JSON>;
    group?: Nullable<JSON>;
    limit?: Nullable<GraphQLInt>;
    offset?: Nullable<GraphQLInt>;
    lock?: Nullable<Any>;
    skipLocked?: Nullable<GraphQLBoolean>;
    raw?: Nullable<GraphQLBoolean>;
    having?: Nullable<Any>;
    subQuery?: Nullable<GraphQLBoolean>;
    indexHints?: Nullable<JSON>;
    distinct?: Nullable<GraphQLBoolean>;
    col?: Nullable<GraphQLString>;
}

export interface IamTag {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    createdAt?: Nullable<GraphQLTimestamp>;
    updatedAt?: Nullable<GraphQLTimestamp>;
    deletedAt?: Nullable<GraphQLTimestamp>;
}

export interface IQuery {
    iamFindTag(query?: Nullable<QueryStatement>, constraint?: Nullable<QueryStatement>): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamFindTagById(id?: Nullable<string>, constraint?: Nullable<QueryStatement>): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamGetTags(query?: Nullable<QueryStatement>, constraint?: Nullable<QueryStatement>): Nullable<IamTag>[] | Promise<Nullable<IamTag>[]>;
    iamPaginateTags(query?: Nullable<QueryStatement>, constraint?: Nullable<QueryStatement>): Pagination | Promise<Pagination>;
    libraryFindBook(query?: Nullable<QueryStatement>, constraint?: Nullable<QueryStatement>): Nullable<LibraryBook> | Promise<Nullable<LibraryBook>>;
    libraryFindBookById(id?: Nullable<string>, constraint?: Nullable<QueryStatement>): Nullable<LibraryBook> | Promise<Nullable<LibraryBook>>;
    libraryGetBooks(query?: Nullable<QueryStatement>, constraint?: Nullable<QueryStatement>): Nullable<LibraryBook>[] | Promise<Nullable<LibraryBook>[]>;
    libraryGetRawBooks(query?: Nullable<QueryStatement>, constraint?: Nullable<QueryStatement>): Nullable<Any> | Promise<Nullable<Any>>;
    libraryPaginateBooks(query?: Nullable<QueryStatement>, constraint?: Nullable<QueryStatement>): Pagination | Promise<Pagination>;
    coreGetLangs(): Nullable<CoreLang>[] | Promise<Nullable<CoreLang>[]>;
    coreGetFallbackLang(): Nullable<CoreLang> | Promise<Nullable<CoreLang>>;
    coreGetSearchKeyLang(): Nullable<CoreSearchKeyLang> | Promise<Nullable<CoreSearchKeyLang>>;
    coreGetBase64FromFile(relativePathSegments: GraphQLString[], filename: GraphQLString): Nullable<GraphQLString> | Promise<Nullable<GraphQLString>>;
    hello(): Nullable<string> | Promise<Nullable<string>>;
}

export interface IMutation {
    iamCreateTag(payload: IamCreateTagInput): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamUpdateTagById(payload: IamUpdateTagByIdInput, constraint?: Nullable<QueryStatement>): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    iamDeleteTagById(id: string, constraint?: Nullable<QueryStatement>): Nullable<IamTag> | Promise<Nullable<IamTag>>;
    libraryCreateBook(payload: LibraryCreateBookInput): Nullable<LibraryBook> | Promise<Nullable<LibraryBook>>;
    libraryCreateBooks(payload: Nullable<LibraryCreateBookInput>[]): boolean | Promise<boolean>;
    libraryUpdateBookById(payload: LibraryUpdateBookByIdInput, constraint?: Nullable<QueryStatement>): Nullable<LibraryBook> | Promise<Nullable<LibraryBook>>;
    libraryUpdateBooks(payload: LibraryUpdateBooksInput, query?: Nullable<QueryStatement>, constraint?: Nullable<QueryStatement>): Nullable<LibraryBook>[] | Promise<Nullable<LibraryBook>[]>;
    libraryUpsertBook(payload: LibraryUpdateBookByIdInput): Nullable<LibraryBook> | Promise<Nullable<LibraryBook>>;
    libraryDeleteBookById(id: string, constraint?: Nullable<QueryStatement>): Nullable<LibraryBook> | Promise<Nullable<LibraryBook>>;
    libraryDeleteBooks(query?: Nullable<QueryStatement>, constraint?: Nullable<QueryStatement>): Nullable<LibraryBook>[] | Promise<Nullable<LibraryBook>[]>;
}

export interface LibraryBook {
    id: string;
    rowId: GraphQLInt;
    name: GraphQLString;
    createdAt?: Nullable<GraphQLTimestamp>;
    updatedAt?: Nullable<GraphQLTimestamp>;
    deletedAt?: Nullable<GraphQLTimestamp>;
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
