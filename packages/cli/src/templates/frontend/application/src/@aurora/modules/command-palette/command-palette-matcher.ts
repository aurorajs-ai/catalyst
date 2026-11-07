/**
 * Splits text into lowercase words with diacritics removed, so "Configuración" and
 * "configuracion" compare equal. `NFD` decomposes an accented letter into base + combining mark,
 * and `\p{Diacritic}` strips the mark.
 */
export function normalizeForMatch(text: string): string[] {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .split(/\s+/)
    .filter((word) => word.length > 0);
}

/** True when the label contains every word of the text. Blank text matches nothing. */
export function matchesAllWords(label: string, text: string): boolean {
  const words = normalizeForMatch(text);
  if (words.length === 0) return false;

  const normalizedLabel = normalizeForMatch(label).join(' ');
  return words.every((word) => normalizedLabel.includes(word));
}
