import { CoreLang } from '@api/graphql';
import { CoreGetLangsService } from '@aurorajs.dev/core-back';
import { BadRequestException, Injectable } from '@nestjs/common';

/**
 * i18n-of-data convention shared by the four custom-fields metadata aggregates
 * (custom-field-group, custom-field-definition, custom-field-option — design.md D3,
 * spec `custom-fields` — "Convención de i18n de datos").
 *
 * Reuses the existing system-language source of truth (`coreLangs`, served by the
 * upstream `CoreGetLangsService` abstraction, already wired in the @Global SharedModule)
 * instead of introducing a new config surface. Injected directly by the create/update
 * handlers of group/definition/option — the cross-BC port pattern does NOT apply to this
 * upstream framework abstraction.
 */
@Injectable()
export class ToolsCustomFieldI18nService {
  constructor(private readonly getLangsService: CoreGetLangsService) {}

  /**
   * Rejects a `labelI18n` map whose locale keys are not all active system languages.
   * A null/undefined map has nothing to validate.
   */
  async assertActiveLocales(labelI18n?: Record<string, string> | null): Promise<void> {
    if (!labelI18n) return;

    const activeLocales = await this.getActiveLocaleCodes();
    const invalidLocales = Object.keys(labelI18n).filter((locale) => !activeLocales.has(locale));

    if (invalidLocales.length > 0) {
      throw new BadRequestException(
        `labelI18n contains locale(s) not in the active system-language list: ${invalidLocales.join(', ')}`,
      );
    }
  }

  /** Locale codes actually present in labelI18n — persisted as `translatedLocales`. */
  computeTranslatedLocales(labelI18n?: Record<string, string> | null): string[] {
    if (!labelI18n) return [];
    return Object.keys(labelI18n);
  }

  /**
   * Plain-text concatenation of every locale's label present in labelI18n — persisted as
   * `searchText`, used for general search (iLike) across all locales through one column.
   */
  computeSearchText(labelI18n?: Record<string, string> | null): string {
    if (!labelI18n) return '';
    return Object.values(labelI18n).join(' ').trim();
  }

  /**
   * Resolves the label for a requested locale, falling back to an available locale
   * instead of returning an empty string when the requested one is absent.
   */
  resolveLabel(
    labelI18n: Record<string, string> | null | undefined,
    requestedLocale: string,
    translatedLocales?: string[] | null,
  ): string {
    if (!labelI18n) return '';
    if (labelI18n[requestedLocale]) return labelI18n[requestedLocale];

    const fallbackLocale = (translatedLocales ?? Object.keys(labelI18n)).find(
      (locale) => labelI18n[locale],
    );

    return fallbackLocale ? labelI18n[fallbackLocale] : '';
  }

  private async getActiveLocaleCodes(): Promise<Set<string>> {
    const langs = await this.getLangsService.get<CoreLang>();
    return new Set(langs.filter((lang) => lang.isActive).map((lang) => lang.iso6392));
  }
}
