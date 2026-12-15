/**
 * Resuelve el valor a mostrar de un mapa embedded-i18n (`<campo>I18n`) por locale.
 * Cadena de fallback: idioma activo -> idioma base del panel -> primer locale
 * traducido de la fila (translatedLocales[0]) -> cadena vacía.
 *
 * @param map               el mapa per-locale de la fila (p. ej. row.labelI18n / row.<rel>?.labelI18n)
 * @param activeLang        el idioma activo, resuelto por el caller como
 *                          `translator?.getActiveLang()`. Puede ser `undefined`
 *                          cuando no hay translator disponible: en ese caso se
 *                          salta directo al fallback del idioma base.
 * @param baseLang          el idioma base del panel (`environment.lang.base` en la
 *                          aplicación web); lo aporta el caller porque este paquete
 *                          no lee la configuración de ninguna aplicación.
 * @param translatedLocales los locales presentes en la fila destino (row.translatedLocales
 *                          o row.<rel>?.translatedLocales)
 */
export function resolveI18nValue(
  map: Record<string, string> | null | undefined,
  activeLang: string | undefined,
  baseLang: string,
  translatedLocales?: string[] | null,
): string {
  const m = map ?? {};
  const fallbackLocale = translatedLocales?.[0];
  return (
    (activeLang ? m[activeLang] : undefined) ??
    m[baseLang] ??
    (fallbackLocale ? m[fallbackLocale] : undefined) ??
    ''
  );
}
