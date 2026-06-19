#!/usr/bin/env tsx
/**
 * TweakCN → Spartan adapter.
 *
 * Converts a raw tweakcn.com CSS export into a self-contained scoped theme
 * block following the aurora-catalyst convention:
 *   :root .theme-<name> { color-scheme: light; …tokens… }
 *   :root.dark .theme-<name> { color-scheme: dark; …tokens… }
 *
 * Strips TweakCN boilerplate: @import, @custom-variant, @layer base, @theme inline.
 * The transform is PURE (no side-effects) — all I/O happens in the CLI entrypoint.
 *
 * Usage (CLI):
 *   pnpm theme:adapt <export.css> <theme-name>
 *   pnpm theme:adapt <export.css> <theme-name> --append   # appends to styles.css
 */

// ─── Types ────────────────────────────────────────────────────────────────────

/** Result of the transform. */
export interface AdaptResult {
  /** The transformed CSS string (one or two scoped blocks). */
  css: string;
  /** True when the export contained a `.dark {}` block. */
  darkFound: boolean;
}

// ─── Pure transform ───────────────────────────────────────────────────────────

/**
 * Converts a raw TweakCN CSS export into self-contained scoped theme blocks.
 *
 * @param css  - Raw CSS text from tweakcn.com
 * @param name - Target theme name (e.g. `'theme-amber-minimal'`)
 * @returns    AdaptResult with the emitted CSS and a flag indicating whether a
 *             dark block was found in the export.
 */
export function adaptTweakcnExport(css: string, name: string): AdaptResult {
  const stripped = stripBoilerplate(css);
  const lightTokens = extractBlock(stripped, ':root');
  const darkTokens = extractDarkBlock(stripped);

  const lightBlock = buildBlock(`:root .${name}`, 'light', lightTokens ?? '');
  const darkFound = darkTokens !== null;
  const darkBlock = darkFound ? buildBlock(`:root.dark .${name}`, 'dark', darkTokens!) : null;

  const parts = [lightBlock];
  if (darkBlock !== null) {
    parts.push(darkBlock);
  }

  return {
    css: parts.join('\n\n'),
    darkFound,
  };
}

// ─── Private helpers ──────────────────────────────────────────────────────────

/**
 * Strips TweakCN boilerplate that the project already handles globally:
 *   @import "tailwindcss"
 *   @custom-variant dark (…)
 *   @layer base { … }
 *   @theme inline { … }
 */
function stripBoilerplate(css: string): string {
  // Remove single-line @import and @custom-variant declarations.
  let result = css.replace(/^[ \t]*@import[^\n]*\n?/gm, '');
  result = result.replace(/^[ \t]*@custom-variant[^\n]*\n?/gm, '');

  // Remove @layer base { … } — unwrap tokens inside it, discard the wrapper.
  result = removeAtBlock(result, '@layer base');

  // Remove @theme inline { … } entirely.
  result = removeAtBlockFully(result, '@theme inline');

  return result;
}

/**
 * Extracts the raw body (without surrounding braces) of `:root { … }`.
 * Returns null if the selector is not found.
 */
function extractBlock(css: string, selector: string): string | null {
  // Match :root exactly (not :root.dark or :root .foo)
  const pattern = buildSelectorRegex(selector);
  const match = pattern.exec(css);
  if (match === null) return null;

  const openBrace = css.indexOf('{', match.index + match[0].length - 1);
  if (openBrace === -1) return null;

  const body = extractBraceBody(css, openBrace);
  return body;
}

/**
 * Extracts the body of the `.dark { … }` block (not `:root.dark`).
 * Returns null if not found.
 */
function extractDarkBlock(css: string): string | null {
  // Match a bare `.dark` selector (not preceded by `:root` or other selectors).
  // We look for `.dark` at the start of a line or after whitespace, followed by `{`.
  const pattern = /(?:^|[\n\r])\s*\.dark\s*\{/;
  const match = pattern.exec(css);
  if (match === null) return null;

  // Find the opening brace position.
  const openBrace = css.indexOf('{', match.index);
  if (openBrace === -1) return null;

  return extractBraceBody(css, openBrace);
}

/**
 * Builds the scoped CSS block with color-scheme injected.
 */
function buildBlock(selector: string, colorScheme: 'light' | 'dark', body: string): string {
  // Normalize body indentation: trim each line and re-indent with 2 spaces.
  const lines = body
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const indented = lines.map((line) => `  ${line}`).join('\n');
  const colorSchemeLine = `  color-scheme: ${colorScheme};`;

  return `${selector} {\n${colorSchemeLine}\n\n${indented}\n}`;
}

/**
 * Extracts the content inside matching braces starting at `openBrace`.
 * Returns the body WITHOUT the surrounding braces.
 */
function extractBraceBody(css: string, openBrace: number): string {
  let depth = 0;
  let bodyStart = openBrace + 1;
  let bodyEnd = -1;

  for (let i = openBrace; i < css.length; i++) {
    if (css[i] === '{') {
      depth++;
    } else if (css[i] === '}') {
      depth--;
      if (depth === 0) {
        bodyEnd = i;
        break;
      }
    }
  }

  if (bodyEnd === -1) return '';
  return css.slice(bodyStart, bodyEnd);
}

/**
 * Removes an `@block { … }` wrapper, keeping the tokens inside it.
 * Used for `@layer base { :root { … } }` — we discard the wrapper, keep the inner block.
 */
function removeAtBlock(css: string, atKeyword: string): string {
  const idx = css.indexOf(atKeyword);
  if (idx === -1) return css;

  const openBrace = css.indexOf('{', idx);
  if (openBrace === -1) return css;

  const body = extractBraceBody(css, openBrace);
  return css.slice(0, idx) + body + css.slice(css.indexOf('}', openBrace + body.length) + 1);
}

/**
 * Removes an `@block { … }` entirely (including its body).
 * Used for `@theme inline { … }`.
 */
function removeAtBlockFully(css: string, atKeyword: string): string {
  let result = css;
  // Loop in case the keyword appears multiple times.
  let idx = result.indexOf(atKeyword);
  while (idx !== -1) {
    const openBrace = result.indexOf('{', idx);
    if (openBrace === -1) break;

    let depth = 0;
    let endIdx = -1;
    for (let i = openBrace; i < result.length; i++) {
      if (result[i] === '{') depth++;
      else if (result[i] === '}') {
        depth--;
        if (depth === 0) {
          endIdx = i;
          break;
        }
      }
    }

    if (endIdx === -1) break;
    result = result.slice(0, idx) + result.slice(endIdx + 1);
    idx = result.indexOf(atKeyword);
  }
  return result;
}

/**
 * Builds a regex that matches the exact selector (not a prefix of a longer selector).
 * For `:root`, it must NOT match `:root.dark` or `:root .foo`.
 */
function buildSelectorRegex(selector: string): RegExp {
  // Escape special regex chars in selector.
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // The selector must be followed by whitespace, `{`, or end-of-string (not a `.` or space).
  return new RegExp(`(?:^|[\\n\\r])\\s*${escaped}\\s*\\{`, 'm');
}

// ─── CLI entrypoint (guarded) ─────────────────────────────────────────────────

// Guard: only run CLI logic when this file is the entry point, not when imported as a module.
// Mirrors the pattern used in .claude/hooks/*.ts and scripts/harness-rules/*.ts.
const isMain =
  process.argv[1]?.endsWith('adapt-tweakcn.ts') ||
  process.argv[1]?.endsWith('adapt-tweakcn.js');

if (isMain) {
  runCli();
}

function runCli(): void {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const fs = require('node:fs') as typeof import('node:fs');
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const path = require('node:path') as typeof import('node:path');

  const [,, exportFile, themeName, ...flags] = process.argv;

  if (!exportFile || !themeName) {
    console.error('Usage: pnpm theme:adapt <export.css> <theme-name> [--append]');
    console.error('  --append  Append the result to frontend/src/styles.css');
    process.exit(1);
  }

  const cssInput = fs.readFileSync(exportFile, 'utf-8');
  const result = adaptTweakcnExport(cssInput, themeName);

  if (!result.darkFound) {
    console.warn(`[theme:adapt] Warning: no .dark block found in "${exportFile}". Only the light block was emitted.`);
  }

  const shouldAppend = flags.includes('--append');

  if (shouldAppend) {
    const stylesPath = path.resolve('frontend/src/styles.css');
    fs.appendFileSync(stylesPath, `\n\n${result.css}\n`);
    console.log(`[theme:adapt] Appended ${themeName} to ${stylesPath}`);
  } else {
    process.stdout.write(result.css + '\n');
  }
}
