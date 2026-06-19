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
 *   pnpm theme:adapt <export.css> <theme-id>
 *   pnpm theme:adapt <export.css> <theme-id> -n "Label"   # override human label
 *   pnpm theme:adapt <export.css> <theme-id> --append     # appends to styles.css + registers in env files
 */

// ─── Types ────────────────────────────────────────────────────────────────────

/** Result of the transform. */
export interface AdaptResult {
  /** The transformed CSS string (one or two scoped blocks). */
  css: string;
  /** True when the export contained a `.dark {}` block. */
  darkFound: boolean;
}

/** Palette entry shape registered into environment files. */
export interface PaletteEntry {
  id: string;
  label: string;
  fontHref?: string;
}

// ─── System / generic font keywords (not loaded from Google Fonts) ────────────

const SYSTEM_FONT_KEYWORDS = new Set([
  'ui-sans-serif',
  'ui-serif',
  'ui-monospace',
  'system-ui',
  '-apple-system',
  'BlinkMacSystemFont',
  'Segoe UI',
  'Roboto',
  'Helvetica Neue',
  'Helvetica',
  'Arial',
  'Noto Sans',
  'Apple Color Emoji',
  'Segoe UI Emoji',
  'Segoe UI Symbol',
  'Noto Color Emoji',
  'Georgia',
  'Cambria',
  'Times New Roman',
  'Times',
  'serif',
  'sans-serif',
  'monospace',
  'SFMono-Regular',
  'Menlo',
  'Monaco',
  'Consolas',
  'Liberation Mono',
  'Courier New',
]);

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

/**
 * Parses `--font-sans`, `--font-serif`, and `--font-mono` from a CSS `:root` block,
 * takes the first family of each, filters out system/generic font names, and builds
 * a single Google Fonts URL for any detected web families.
 *
 * Returns `undefined` when no web fonts are found.
 *
 * @example
 * detectFontHref(':root { --font-sans: Inter, sans-serif; }')
 * // → 'https://fonts.googleapis.com/css2?family=Inter:wght@100..900&display=swap'
 */
export function detectFontHref(css: string): string | undefined {
  const fontVarNames = ['--font-sans', '--font-serif', '--font-mono'];
  const webFamilies: string[] = [];

  for (const varName of fontVarNames) {
    const family = extractFirstFontFamily(css, varName);
    if (family !== null && !isSystemFont(family)) {
      // Avoid duplicates (e.g. same font declared for sans and serif).
      if (!webFamilies.includes(family)) {
        webFamilies.push(family);
      }
    }
  }

  if (webFamilies.length === 0) {
    return undefined;
  }

  const familyParams = webFamilies
    .map((family) => `family=${family.replace(/ /g, '+')}:wght@100..900`)
    .join('&');

  return `https://fonts.googleapis.com/css2?${familyParams}&display=swap`;
}

/**
 * Derives a human-readable label from a palette id.
 *
 * - Strips a leading `theme-` prefix (if present).
 * - Splits remaining segments by `-`.
 * - Title-cases each segment.
 *
 * @example
 * deriveLabelFromId('theme-amber-minimal') // → 'Amber Minimal'
 * deriveLabelFromId('theme-teal')          // → 'Teal'
 * deriveLabelFromId('some-palette')        // → 'Some Palette'
 */
export function deriveLabelFromId(id: string): string {
  const withoutPrefix = id.startsWith('theme-') ? id.slice('theme-'.length) : id;
  return withoutPrefix
    .split('-')
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(' ');
}

/**
 * Returns the source snippet for a single palette entry object literal.
 * Includes `fontHref` only when defined.
 *
 * @example
 * buildPaletteEntry('theme-teal', 'Teal')
 * // → "{ id: 'theme-teal', label: 'Teal' }"
 */
export function buildPaletteEntry(id: string, label: string, fontHref?: string): string {
  if (fontHref !== undefined) {
    return `{ id: '${id}', label: '${label}', fontHref: '${fontHref}' }`;
  }
  return `{ id: '${id}', label: '${label}' }`;
}

/**
 * Inserts a palette entry into the `appearance.palettes` array literal inside a
 * TypeScript environment file source string.
 *
 * IDEMPOTENT: if an entry with the same `id` already exists, the source is returned
 * unchanged. Tolerates both single-line and multi-line array formatting.
 *
 * The entry is inserted just before the closing `]` of the `palettes` array.
 *
 * @param source - Full source of an `environment*.ts` file.
 * @param entry  - Palette entry to register.
 * @returns The updated source, or the original source if the id already exists.
 */
export function registerPaletteInEnvSource(source: string, entry: PaletteEntry): string {
  // Guard: if the id is already present, return source unchanged.
  if (source.includes(`'${entry.id}'`)) {
    return source;
  }

  // Find the `palettes:` key and then the closing `]` of its array.
  const palettesKeyIdx = source.indexOf('palettes:');
  if (palettesKeyIdx === -1) {
    return source;
  }

  const arrayOpenIdx = source.indexOf('[', palettesKeyIdx);
  if (arrayOpenIdx === -1) {
    return source;
  }

  // Walk forward to find the matching closing `]`.
  let depth = 0;
  let arrayCloseIdx = -1;
  for (let i = arrayOpenIdx; i < source.length; i++) {
    if (source[i] === '[') {
      depth++;
    } else if (source[i] === ']') {
      depth--;
      if (depth === 0) {
        arrayCloseIdx = i;
        break;
      }
    }
  }

  if (arrayCloseIdx === -1) {
    return source;
  }

  const entrySnippet = buildPaletteEntry(entry.id, entry.label, entry.fontHref);

  // Determine whether the array is multi-line (has a newline between [ and ]).
  const arrayBody = source.slice(arrayOpenIdx + 1, arrayCloseIdx);
  const isMultiLine = arrayBody.includes('\n');

  if (isMultiLine) {
    // Detect the indentation used by the existing entries.
    const indentMatch = /\n([ \t]+)\{/.exec(arrayBody);
    const indent = indentMatch !== null ? indentMatch[1] : '      ';

    // Split the body into its content and the trailing whitespace that precedes
    // the closing `]` (e.g. "\n    "). We rebuild the body so the new entry is the
    // last element followed by that same closing whitespace — inserting before the
    // existing whitespace (instead of after the `]`) avoids leaving a blank line.
    const trimmedBody = arrayBody.trimEnd();
    const closingWhitespace = arrayBody.slice(trimmedBody.length);
    const needsTrailingComma = trimmedBody.length > 0 && !trimmedBody.endsWith(',');
    const trailingComma = needsTrailingComma ? ',' : '';

    const newBody = `${trimmedBody}${trailingComma}\n${indent}${entrySnippet},${closingWhitespace}`;
    return source.slice(0, arrayOpenIdx + 1) + newBody + source.slice(arrayCloseIdx);
  } else {
    // Single-line array — insert before the closing `]`.
    const trimmedBody = arrayBody.trim();
    const needsComma = trimmedBody.length > 0 && !trimmedBody.endsWith(',');
    const separator = needsComma ? ', ' : '';
    return (
      source.slice(0, arrayCloseIdx) +
      separator +
      entrySnippet +
      source.slice(arrayCloseIdx)
    );
  }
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

/**
 * Extracts the first font family name from a CSS custom property inside a `:root` block.
 * Returns null if the variable is not found.
 *
 * Example: `--font-sans: Inter, sans-serif;` → `'Inter'`
 */
function extractFirstFontFamily(css: string, varName: string): string | null {
  // Match --var-name: <value>;
  const pattern = new RegExp(`${varName.replace(/[-]/g, '\\-')}\\s*:\\s*([^;]+);`);
  const match = pattern.exec(css);
  if (match === null) return null;

  const value = match[1].trim();
  // The value may be a comma-separated list — take only the first entry.
  const firstFamily = value.split(',')[0].trim();
  // Strip surrounding quotes if present.
  return firstFamily.replace(/^['"]|['"]$/g, '');
}

/**
 * Returns true when the given font family name is a system or generic keyword
 * that should NOT be loaded from Google Fonts.
 */
function isSystemFont(family: string): boolean {
  return SYSTEM_FONT_KEYWORDS.has(family);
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

  // ── Argument parsing ─────────────────────────────────────────────────────
  const args = process.argv.slice(2);

  let exportFile: string | undefined;
  let themeId: string | undefined;
  let labelOverride: string | undefined;
  let shouldAppend = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--append') {
      shouldAppend = true;
    } else if (arg === '-n' || arg === '--name') {
      labelOverride = args[++i];
    } else if (exportFile === undefined) {
      exportFile = arg;
    } else if (themeId === undefined) {
      themeId = arg;
    }
  }

  if (exportFile === undefined || themeId === undefined) {
    console.error('Usage: pnpm theme:adapt <export.css> <theme-id> [-n|--name "<label>"] [--append]');
    console.error('  -n / --name  Human label (default: derived from id)');
    console.error('  --append     Append CSS to frontend/src/styles.css AND register palette in all env files');
    process.exit(1);
  }

  const cssInput = fs.readFileSync(exportFile, 'utf-8');
  const result = adaptTweakcnExport(cssInput, themeId);

  if (!result.darkFound) {
    console.warn(`[theme:adapt] Warning: no .dark block found in "${exportFile}". Only the light block was emitted.`);
  }

  // Detect web font from the raw CSS export (before stripping).
  const fontHref = detectFontHref(cssInput);

  // Derive label (override takes precedence, then derived from id).
  const label = labelOverride ?? deriveLabelFromId(themeId);

  if (shouldAppend) {
    // ── Append CSS to styles.css ──────────────────────────────────────────
    const stylesPath = path.resolve('frontend/src/styles.css');
    fs.appendFileSync(stylesPath, `\n\n${result.css}\n`);
    console.log(`[theme:adapt] Appended ${themeId} to ${stylesPath}`);

    // ── Register palette in all env files ─────────────────────────────────
    const envFiles = [
      'frontend/src/environments/environment.ts',
      'frontend/src/environments/environment.dev.ts',
      'frontend/src/environments/environment.local.ts',
      'frontend/src/environments/environment.prod.ts',
      'frontend/src/environments/environment.qa.ts',
    ];

    const entry: PaletteEntry = { id: themeId, label, fontHref };

    for (const relPath of envFiles) {
      const envPath = path.resolve(relPath);
      if (!fs.existsSync(envPath)) {
        console.warn(`[theme:adapt] Skipping missing file: ${envPath}`);
        continue;
      }
      const original = fs.readFileSync(envPath, 'utf-8');
      const updated = registerPaletteInEnvSource(original, entry);
      if (updated !== original) {
        fs.writeFileSync(envPath, updated, 'utf-8');
        console.log(`[theme:adapt] Registered ${themeId} in ${envPath}`);
      } else {
        console.log(`[theme:adapt] ${themeId} already registered in ${envPath} (skipped)`);
      }
    }

    if (fontHref !== undefined) {
      console.log(`[theme:adapt] Detected web font: ${fontHref}`);
    }
  } else {
    process.stdout.write(result.css + '\n');
  }
}
