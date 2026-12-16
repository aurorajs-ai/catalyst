/**
 * Picks the language the application starts in: the primary subtag of the device language when
 * the installation serves it, the configured fallback otherwise. `CurrentAccount` replaces it
 * with the language of the account once that loads, and brings it back at sign-out.
 */
export function resolveInitialLang(
  deviceLanguage: string,
  availableLangs: readonly string[],
  fallbackLang: string,
): string {
  const primarySubtag = deviceLanguage.split('-')[0].toLowerCase();
  return availableLangs.includes(primarySubtag) ? primarySubtag : fallbackLang;
}
