/**
 * Reads the characters a VITS `tokens.txt` can pronounce: one `<token> <id>` per line, the token
 * being a single character (the space included) or a control tag such as `<PAD>`, which is skipped.
 */
export function toolsSherpaParseTokenSet(content: string): Set<string> {
  const tokens = new Set<string>();

  for (const line of content.split('\n')) {
    const token = line.slice(0, line.lastIndexOf(' '));
    if ([...token].length === 1) {
      tokens.add(token);
    }
  }
  return tokens;
}
