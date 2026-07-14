#!/usr/bin/env tsx
/**
 * PostToolUse hook — formatea con Prettier el fichero que Claude acaba de
 * escribir o editar, para que el código nunca llegue al repo sin pasar por
 * Prettier.
 *
 * Por qué un hook y no una instrucción en CLAUDE.md: los comportamientos
 * automáticos ("tras cada edición, formatea") los ejecuta el harness, no la
 * memoria del modelo. Un hook garantiza que ocurra siempre, sin depender de
 * que el agente se acuerde.
 *
 * Alcance deliberado: solo ficheros dentro de `backend/` o `frontend/`.
 *   - Es donde vive el código de la aplicación.
 *   - Es donde Prettier resuelve su binario y sus plugins (organize-imports,
 *     organize-attributes, tailwindcss). La raíz del monorepo NO los tiene, así
 *     que se invoca el Prettier del workspace al que pertenece el fichero.
 *   - El resto del repo (cliter/, docs/, scripts/, .claude/) queda fuera a
 *     propósito: los catálogos tienen su propio validador en el pre-commit y su
 *     markdown no debe reformatearse con `proseWrap: always`.
 *
 * No bloqueante: si Prettier falla (sintaxis inválida a mitad de un refactor,
 * por ejemplo) el hook sale con 0 y no interrumpe el flujo.
 */
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

// Extensiones que Prettier maneja en este proyecto y que SÍ queremos tocar.
// Markdown y YAML se quedan fuera a propósito (catálogos, configs).
const FORMATTABLE_EXTENSIONS = new Set([
  '.cjs',
  '.css',
  '.html',
  '.js',
  '.json',
  '.mjs',
  '.scss',
  '.ts',
  '.tsx',
]);

function readStdin(): Promise<string> {
  return new Promise((resolve) => {
    let data = '';
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (chunk) => {
      data += chunk;
    });
    process.stdin.on('end', () => resolve(data));
    // Ejecutado a mano sin pipe: no colgar esperando stdin inexistente.
    if (process.stdin.isTTY) resolve('');
  });
}

async function main(): Promise<void> {
  const raw = await readStdin();
  if (!raw.trim()) return;

  let payload: { tool_input?: { file_path?: string }; tool_response?: { filePath?: string } };
  try {
    payload = JSON.parse(raw);
  } catch {
    return;
  }

  const filePath = payload.tool_response?.filePath ?? payload.tool_input?.file_path;
  if (!filePath) return;

  const ext = filePath.slice(filePath.lastIndexOf('.')).toLowerCase();
  if (!FORMATTABLE_EXTENSIONS.has(ext)) return;

  const projectDir = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
  const backendRoot = join(projectDir, 'backend');
  const frontendRoot = join(projectDir, 'frontend');

  // Detecta a qué workspace pertenece el fichero (anclado a la raíz del
  // proyecto para no formatear nada fuera de él).
  let workspaceRoot: null | string = null;
  if (filePath.startsWith(`${backendRoot}/`)) workspaceRoot = backendRoot;
  else if (filePath.startsWith(`${frontendRoot}/`)) workspaceRoot = frontendRoot;
  if (!workspaceRoot) return;

  const prettierBin = join(workspaceRoot, 'node_modules', '.bin', 'prettier');
  if (!existsSync(prettierBin)) return;

  try {
    // cwd = workspace (no la raíz): Prettier resuelve los plugins del
    // .prettierrc relativos al cwd, y solo el workspace tiene sus node_modules
    // (organize-imports, organize-attributes, tailwindcss). La ruta del fichero
    // es absoluta, así que se formatea bien independientemente del cwd.
    execFileSync(prettierBin, ['--write', '--ignore-unknown', '--log-level', 'warn', filePath], {
      cwd: workspaceRoot,
      stdio: ['ignore', 'ignore', 'inherit'],
    });
  } catch {
    // Prettier falló (p. ej. sintaxis inválida): no bloquear el flujo del agente.
  }
}

await main();
