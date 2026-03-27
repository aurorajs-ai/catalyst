import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { AiContext } from './types.js';

/**
 * Discover all contexts with .ai/CONTEXT.md in the project.
 * Scans root .ai/ + immediate child directories.
 * Optionally filter by target name.
 */
export function discoverContexts(
  rootDir: string,
  targetFilter?: string,
): AiContext[] {
  const contexts: AiContext[] = [];

  // Root context
  const rootAiDir = join(rootDir, '.ai');
  const rootContextFile = join(rootAiDir, 'CONTEXT.md');
  if (existsSync(rootContextFile) && !targetFilter) {
    contexts.push({
      aiDir: rootAiDir,
      contextDir: rootDir,
      contextFile: rootContextFile,
      hasAgents: existsSync(join(rootAiDir, 'agents')),
      hasCommands: existsSync(join(rootAiDir, 'commands')),
      hasSkills: existsSync(join(rootAiDir, 'skills')),
      isRoot: true,
      name: 'root',
    });
  }

  // Child contexts
  const entries = readdirSync(rootDir, { withFileTypes: true });
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;

    if (targetFilter && entry.name !== targetFilter) continue;

    const childDir = join(rootDir, entry.name);
    const childAiDir = join(childDir, '.ai');
    const childContextFile = join(childAiDir, 'CONTEXT.md');

    if (!existsSync(childContextFile)) continue;

    contexts.push({
      aiDir: childAiDir,
      contextDir: childDir,
      contextFile: childContextFile,
      hasAgents: existsSync(join(childAiDir, 'agents')),
      hasCommands: existsSync(join(childAiDir, 'commands')),
      hasSkills: existsSync(join(childAiDir, 'skills')),
      isRoot: false,
      name: entry.name,
    });
  }

  return contexts;
}

/**
 * Read the content of a CONTEXT.md file.
 */
export function readContextFile(context: AiContext): string {
  return readFileSync(context.contextFile, 'utf8');
}
