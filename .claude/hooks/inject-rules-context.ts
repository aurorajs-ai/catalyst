#!/usr/bin/env tsx
/**
 * UserPromptSubmit hook — inject business rules context.
 *
 * When the user's prompt mentions a known keyword, bounded context, or
 * aggregate name from the catalog, surface the relevant rule files into
 * Claude's context so it can consult them without explicit instruction.
 *
 * Failsafe behavior:
 *   - If `cliter/business-rules-index.json` does not exist (catalog not yet
 *     bootstrapped on this clone), exit silently with code 0.
 *   - If parsing fails, exit silently with code 0 (never block prompts).
 *
 * Hook contract: reads JSON from stdin (Claude Code provides
 * `{ prompt, cwd, ... }`), writes context text to stdout (anything written
 * gets injected before the user prompt).
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

interface HookInput {
  prompt?: string;
  cwd?: string;
}

interface IndexedRule {
  id: string;
  title: string;
  filePath: string;
  bounded_contexts: string[];
  aggregates: string[];
  paths: string[];
  keywords: string[];
  type: string;
  state: string;
  severity: string;
  last_updated: string;
}

interface CatalogIndex {
  byId: Record<string, IndexedRule>;
}

const MAX_RULES_INJECTED = 3;
const MAX_BODY_CHARS_PER_RULE = 4000;

function readStdinSync(): string {
  try {
    return readFileSync(0, 'utf-8');
  } catch {
    return '';
  }
}

function findRepoRoot(cwd: string): string | null {
  let dir = resolve(cwd);
  while (dir !== '/') {
    const pkg = resolve(dir, 'package.json');
    if (existsSync(pkg)) {
      try {
        const data = JSON.parse(readFileSync(pkg, 'utf-8'));
        if (data.name === 'aurora') return dir;
      } catch {
        // continue
      }
    }
    const parent = resolve(dir, '..');
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

function scoreRule(rule: IndexedRule, promptLower: string): number {
  let score = 0;
  // Aggregate name match (strong signal)
  for (const agg of rule.aggregates) {
    const aggName = agg.split('/').pop() ?? agg;
    if (promptLower.includes(aggName.toLowerCase())) score += 10;
  }
  // Bounded context name match (medium signal)
  for (const bc of rule.bounded_contexts) {
    if (promptLower.includes(bc.toLowerCase())) score += 5;
  }
  // Keyword match (weakest signal — keywords can be common words)
  for (const kw of rule.keywords) {
    const kwLower = kw.toLowerCase();
    if (kwLower.length < 4) continue; // skip noise
    if (promptLower.includes(kwLower)) score += 3;
  }
  // Rule ID explicit mention
  if (promptLower.includes(rule.id.toLowerCase())) score += 50;
  return score;
}

function loadRuleBody(repoRoot: string, filePath: string, ruleId: string): string | null {
  try {
    const abs = resolve(repoRoot, filePath);
    const content = readFileSync(abs, 'utf-8');
    // Locate the section starting at "## <ruleId> —" until the next "## " or EOF
    const headingPattern = new RegExp(`^##\\s+${ruleId}\\s+—`, 'm');
    const match = content.match(headingPattern);
    if (!match || match.index === undefined) return null;
    const start = match.index;
    const rest = content.slice(start + 1);
    const nextHeadingIdx = rest.search(/^##\s/m);
    const end = nextHeadingIdx === -1 ? content.length : start + 1 + nextHeadingIdx;
    let section = content.slice(start, end).trimEnd();
    if (section.length > MAX_BODY_CHARS_PER_RULE) {
      section = section.slice(0, MAX_BODY_CHARS_PER_RULE) + '\n\n... (truncated)';
    }
    return section;
  } catch {
    return null;
  }
}

function main(): void {
  const raw = readStdinSync();
  if (!raw.trim()) return;
  let input: HookInput;
  try {
    input = JSON.parse(raw) as HookInput;
  } catch {
    return;
  }
  const prompt = input.prompt ?? '';
  if (!prompt.trim()) return;

  const cwd = input.cwd ?? process.cwd();
  const repoRoot = findRepoRoot(cwd);
  if (!repoRoot) return;

  const indexPath = resolve(repoRoot, 'cliter/business-rules-index.json');
  if (!existsSync(indexPath)) return;

  let index: CatalogIndex;
  try {
    index = JSON.parse(readFileSync(indexPath, 'utf-8')) as CatalogIndex;
  } catch {
    return;
  }

  const promptLower = prompt.toLowerCase();
  const scored: Array<{ rule: IndexedRule; score: number }> = [];
  for (const rule of Object.values(index.byId)) {
    if (rule.state === 'derogated') continue;
    const score = scoreRule(rule, promptLower);
    if (score > 0) scored.push({ rule, score });
  }
  if (scored.length === 0) return;

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, MAX_RULES_INJECTED);

  const lines: string[] = [];
  lines.push('---');
  lines.push('# Business rules potencialmente relevantes para este prompt');
  lines.push('');
  lines.push(
    `Detectadas ${scored.length} reglas activas/propuestas con relación al prompt; mostrando las ${top.length} más relevantes. El catálogo completo vive en \`cliter/<bc>/business-rules/<aggregate>.md\`.`,
  );
  lines.push('');
  for (const { rule } of top) {
    const body = loadRuleBody(repoRoot, rule.filePath, rule.id);
    if (body) {
      lines.push(body);
      lines.push('');
    } else {
      lines.push(`## ${rule.id} — ${rule.title}`);
      lines.push(
        `(state: ${rule.state}, severity: ${rule.severity}, type: ${rule.type}, file: ${rule.filePath})`,
      );
      lines.push('');
    }
  }
  lines.push('---');
  lines.push(
    'Recordatorio: las reglas anteriores son **memoria + detector**, no enforcement. El código sigue siendo la verdad ejecutable. Si el cambio toca alguna de estas reglas, declara las acciones en `proposal.md` (sección "Business rules affected") y ejecuta `/business-rules:promote` tras `/opsx:archive`.',
  );

  process.stdout.write(lines.join('\n') + '\n');
}

main();
