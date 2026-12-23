/** `catalyst generate back agent`: `.agent` file to the types and the definition of the agent. */
import chalk from 'chalk';
import fs from 'node:fs';
import path from 'node:path';

import type { FileLogger, GenerationResult } from '../engine/file-manager.ts';

import { deriveAgentDefinition } from '../domain/agent-definition.ts';
import { type AgentFile, parseAgentFile } from '../domain/agent-file.ts';
import { inputTypeBody, outputTypeBody } from '../domain/agent-types.ts';
import { BLUEPRINT_FOLDER } from '../domain/config.ts';
import { writeFile } from '../engine/file-writer.ts';
import { isFileContentIgnored } from '../engine/ignored-file.ts';
import { loadLockFiles, saveLockFiles } from '../engine/lock-file.ts';
import { formatCode } from '../engine/prettier-engine.ts';
import { getTemplatesDir } from '../engine/template-engine.ts';
import { toPascalCase } from '../utils/string-utils.ts';

export interface GenerateAgentOptions {
  agentName: string;
  baseDir: string;
  boundedContextName: string;
  force: boolean;
  verbose: boolean;
}

export async function generateBackAgent(
  logger: FileLogger,
  options: GenerateAgentOptions,
): Promise<{ originFiles: string[] }> {
  const { agentName, baseDir, boundedContextName, force, verbose } = options;
  const agent = loadAgentFile(boundedContextName, agentName);

  const targetRelativePath = path.join(
    baseDir,
    'src',
    '@app',
    boundedContextName,
    'agents',
  );
  const fileName = `${agentName}.agent.ts`;
  const result: GenerationResult = {
    declaredSurfaceObligations: [],
    ignoredFiles: [],
    lockFiles: [],
    originFiles: [],
    patchedFiles: [],
  };
  // A module name has no dot, so this lock cannot collide with the lock of a module.
  const lockName = `${agentName}.agent`;
  const lockFiles = loadLockFiles(boundedContextName, lockName, 'back');

  // A skipped file must not reach the lock: it would then read as edited by hand.
  if (!force && fs.existsSync(path.join(targetRelativePath, fileName))) {
    logger.log('%s %s exist', chalk.yellow.bold('[INFO]'), fileName);
  } else {
    await writeFile(
      logger,
      path.join(getTemplatesDir(), 'agent', 'agent.ts.eta'),
      fileName,
      {
        force,
        lockFiles,
        templateData: templateData(boundedContextName, agent),
        verbose,
      },
      { result, targetBasePath: process.cwd(), targetRelativePath },
    );
    saveLockFiles(
      boundedContextName,
      lockName,
      lockFiles,
      result.lockFiles,
      'back',
    );
  }

  await exportFromBarrel(
    logger,
    path.join(targetRelativePath, 'index.ts'),
    agentName,
  );

  return { originFiles: result.originFiles };
}

function loadAgentFile(
  boundedContextName: string,
  agentName: string,
): AgentFile {
  const file = path.join(
    BLUEPRINT_FOLDER,
    boundedContextName,
    'agents',
    `${agentName}.agent`,
  );
  if (!fs.existsSync(file)) throw new Error(`Agent file not found: ${file}`);

  const parsed = parseAgentFile(fs.readFileSync(file, 'utf8'), agentName);
  if (!parsed.ok) {
    throw new Error(
      `${file} is not valid:\n${parsed.problems.map((problem) => `- ${problem}`).join('\n')}`,
    );
  }

  return parsed.agent;
}

function templateData(
  boundedContextName: string,
  agent: AgentFile,
): Record<string, unknown> {
  const prefix = `${toPascalCase(boundedContextName)}${toPascalCase(agent.code)}Agent`;
  const inputBody = inputTypeBody(agent.input);
  const { comparators, descriptions, notStored, outputSchema, shapeHash } =
    deriveAgentDefinition(agent);
  const definition = {
    code: agent.code,
    boundedContext: boundedContextName,
    major: agent.major,
    input: agent.input,
    outputSchema,
    comparators,
    notStored,
    shapeHash,
    content: { ...agent.content, descriptions },
  };

  return {
    agentName: agent.code,
    boundedContextName,
    constantName: `${boundedContextName}_${agent.code}_agent`
      .replaceAll('-', '_')
      .toUpperCase(),
    definition: JSON.stringify(definition, null, 2),
    imports: [
      'ToolsAgentDefinition',
      ...['ToolsAgentDocument', 'ToolsAgentMessage'].filter((name) =>
        inputBody.includes(`: ${name}`),
      ),
    ],
    inputBody,
    inputName: `${prefix}Input`,
    outputBody: outputTypeBody(agent.output),
    outputName: `${prefix}Output`,
  };
}

async function exportFromBarrel(
  logger: FileLogger,
  barrel: string,
  agentName: string,
): Promise<void> {
  const specifier = `'./${agentName}.agent.js'`;
  const current = fs.existsSync(barrel) ? fs.readFileSync(barrel, 'utf8') : '';
  if (current.includes(specifier) || (current && isFileContentIgnored(current)))
    return;

  const separator = current === '' || current.endsWith('\n') ? '' : '\n';
  const contents = `${current}${separator}export * from ${specifier};\n`;
  fs.writeFileSync(barrel, await formatCode(contents, barrel), 'utf8');
  logger.log('%s %s', chalk.green.bold('[FILE PATCHED]'), barrel);
}
