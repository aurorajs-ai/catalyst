import { join, relative } from 'node:path';

import type {
  AiContext,
  AiProviderName,
  GeneratedFile,
} from '../domain/types.js';

import { composeContent, generateHeader } from '../domain/composer.js';
import { readContextFile } from '../domain/reader.js';
import { PROVIDER_CONFIGS } from '../domain/types.js';
import { BaseAdapter } from './base.adapter.js';

/**
 * Copilot adapter: root-only, no per-context files, no symlinks.
 * Generates `.github/copilot-instructions.md` only for root context.
 */
export class CopilotAdapter extends BaseAdapter {
  readonly providerName: AiProviderName = 'copilot';

  override createSymlinks(
    _context: AiContext,
    _rootDir: string,
    _dryRun: boolean,
  ): string[] {
    // Copilot does not use skills directories
    return [];
  }

  override generate(context: AiContext, rootDir: string): GeneratedFile[] {
    // Copilot only supports root context
    if (!context.isRoot) return [];

    const config = PROVIDER_CONFIGS.copilot;
    const template = readContextFile(context);
    const composed = composeContent(template, config);

    const contextRelPath = relative(rootDir, context.contextFile);
    const header = generateHeader(contextRelPath, this.providerName);

    const outputPath = join(context.contextDir, config.instructionFile);
    const content = header + composed.trimEnd() + '\n';

    return [{ content, path: outputPath, type: 'instruction' }];
  }
}
