/**
 * Picks the language the application starts in: the primary subtag of the device language when
 * the installation serves it, the configured fallback otherwise. The language of the account
 * replaces it once the session exists.
 */
export function resolveInitialLang(
  deviceLanguage: string,
  availableLangs: readonly string[],
  fallbackLang: string,
): string {
  const primarySubtag = deviceLanguage.split('-')[0].toLowerCase();
  return availableLangs.includes(primarySubtag) ? primarySubtag : fallbackLang;
}
