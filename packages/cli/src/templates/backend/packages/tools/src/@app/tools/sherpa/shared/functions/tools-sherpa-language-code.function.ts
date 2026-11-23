/** The recognizer takes a Whisper language code (`es`), so a regional tag (`es-ES`) is reduced to its primary subtag. */
export function toolsSherpaLanguageCode(lang: string): string {
  return (lang.split(/[-_]/)[0] ?? '').toLowerCase();
}
