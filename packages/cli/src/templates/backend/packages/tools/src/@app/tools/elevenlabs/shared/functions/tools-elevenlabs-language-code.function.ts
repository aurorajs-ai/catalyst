/**
 * The provider takes an ISO 639 code and rejects anything else, so a regional tag (`es-ES`) is
 * reduced to its primary subtag and a value that is not a code is omitted: the provider then
 * detects the language instead of failing the phrase.
 */
export function toolsElevenLabsLanguageCode(lang: string): string | undefined {
  const primary = lang.split(/[-_]/)[0]?.toLowerCase() ?? '';

  return /^[a-z]{2,3}$/.test(primary) ? primary : undefined;
}
