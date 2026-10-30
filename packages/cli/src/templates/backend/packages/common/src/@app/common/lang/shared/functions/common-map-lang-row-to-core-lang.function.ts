import { CommonLang, CommonLangDirEnum, CoreLang, CoreLangDir } from '@api/graphql.js';

// CommonLangDirEnum and CoreLangDir carry the same string values (LTR/RTL) but
// are distinct generated enum types — this map is the explicit narrowing
// between them instead of an `as` cast (HR-ACL-001).
const COMMON_LANG_DIR_TO_CORE_LANG_DIR: Record<CommonLangDirEnum, CoreLangDir> = {
  [CommonLangDirEnum.LTR]: CoreLangDir.LTR,
  [CommonLangDirEnum.RTL]: CoreLangDir.RTL,
};

/**
 * Maps a persisted `CommonLang` row to the framework-level `CoreLang` shape
 * consumed by `CoreGetLangsService` / `CoreGetFallbackLangService` — the same
 * shape the JSON adapter (`@aurora/modules/lang/core-langs.ts`) already
 * serves, so the table and JSON adapters stay interchangeable for consumers.
 */
export function commonMapLangRowToCoreLang(row: CommonLang): CoreLang {
  return {
    id: row.id,
    name: row.name,
    image: row.image,
    iso6392: row.iso6392,
    iso6393: row.iso6393,
    ietf: row.ietf,
    externalId: row.externalId,
    dir: COMMON_LANG_DIR_TO_CORE_LANG_DIR[row.dir],
    sort: row.sort,
    isActive: row.isActive,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}
