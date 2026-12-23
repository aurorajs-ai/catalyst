/**
 * Records the video examples of a bounded context's manual, or of the general chapters, from
 * declared steps files.
 *
 * A steps file (`blueprint/<bc>/manual/<lang>/videos/<slug>.yaml`, or `docs/manual/<lang>/videos/<slug>.yaml`
 * for the general chapters) holds a `route`, a `setup` that
 * runs outside the video and the recorded `steps`. For each file the recorder creates an empty
 * database, starts the BUILT backend against it, signs in as the bootstrap administrator, runs
 * `setup` without video, then records `steps` and converts the WebM to MP4 (H.264) at
 * `blueprint/<bc>/manual/media/<slug>.mp4` (`docs/manual/media/<slug>.mp4` for the general chapters). It never touches the shared database: the backend and
 * the frontend listen on their own ports and the queues use their own Redis database. It rebuilds
 * `backend/dist`, so a `pnpm dev` of the same checkout must be stopped first.
 *
 * The frontend takes its backend URL at build time (`AURORA_BACKEND_PORT`), so it is built once
 * for a fixed recorder backend port and the backends of the videos run on it one after another.
 *
 * Run: pnpm manual:record <bc> [<lang>]  |  pnpm manual:record --general [<lang>]
 */
import { type ChildProcess, execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Locator, type Page } from 'playwright';
import { parse } from 'yaml';
import { collectTourIds, GENERAL_MEDIA_DIR, GENERAL_VIDEO_FOLDER } from './compile';

export type Target = { role: string; name: string } | { label: string };

export type Step =
  | { kind: 'click'; target: Target }
  | { kind: 'fill'; target: Target; value: string }
  | { kind: 'select'; target: Target; option: string }
  | { kind: 'expect'; target: Target };

export interface VideoSteps {
  route: string;
  setup: Step[];
  steps: Step[];
}

export interface VideoSource {
  bc: string;
  lang: string;
  slug: string;
  file: string;
}

export type StepPhase = 'setup' | 'steps';

const STEP_KINDS = ['click', 'fill', 'select', 'expect'] as const;
const TARGET_KEYS = ['role', 'name', 'label'];
const EXTRA_KEYS: Record<(typeof STEP_KINDS)[number], string[]> = {
  click: [],
  fill: ['value'],
  select: ['option'],
  expect: [],
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const parseTarget = (properties: Record<string, unknown>, where: string): Target => {
  const text = (key: string): string | undefined => {
    const value = properties[key];
    if (value === undefined) return undefined;
    if (typeof value !== 'string' || value.trim() === '') {
      throw new Error(`${where}: "${key}" must be a non-empty string (quote it in YAML)`);
    }
    return value;
  };
  const role = text('role');
  const name = text('name');
  const label = text('label');

  if (label !== undefined && role === undefined && name === undefined) return { label };
  if (role !== undefined && name !== undefined && label === undefined) return { role, name };
  throw new Error(`${where}: a target is either "role" with "name", or "label", and nothing else`);
};

const parseStep = (raw: unknown, where: string): Step => {
  if (!isRecord(raw)) throw new Error(`${where}: a step is a one-key mapping such as "click: { ... }"`);
  const kinds = Object.keys(raw);
  if (kinds.length !== 1) throw new Error(`${where}: a step has exactly one kind, found ${kinds.length}`);

  const kind = kinds[0] as (typeof STEP_KINDS)[number];
  if (!STEP_KINDS.includes(kind)) {
    throw new Error(`${where}: unknown step kind "${kinds[0]}" (expected ${STEP_KINDS.join(', ')})`);
  }
  const properties = raw[kind];
  if (!isRecord(properties)) throw new Error(`${where}: "${kind}" takes a mapping of properties`);

  const allowed = [...TARGET_KEYS, ...EXTRA_KEYS[kind]];
  const unknown = Object.keys(properties).find((key) => !allowed.includes(key));
  if (unknown) throw new Error(`${where}: "${kind}" does not accept the property "${unknown}"`);

  const target = parseTarget(properties, where);
  const required = (key: string): string => {
    const value = properties[key];
    if (typeof value !== 'string') throw new Error(`${where}: "${kind}" needs a string "${key}" (quote it in YAML)`);
    return value;
  };

  switch (kind) {
    case 'click':
      return { kind, target };
    case 'expect':
      return { kind, target };
    case 'fill':
      return { kind, target, value: required('value') };
    case 'select':
      return { kind, target, option: required('option') };
  }
};

const parseStepList = (raw: unknown, key: StepPhase, file: string, optional: boolean): Step[] => {
  if (raw === undefined && optional) return [];
  if (!Array.isArray(raw) || (raw.length === 0 && !optional)) {
    throw new Error(`${file}: "${key}" must be a list${optional ? '' : ' with at least one step'}`);
  }
  return raw.map((step, index) => parseStep(step, `${file}: ${key}[${index}]`));
};

export const parseVideoSteps = (source: string, file: string): VideoSteps => {
  const document: unknown = parse(source);
  if (!isRecord(document)) throw new Error(`${file}: expected a mapping with "route", "setup" and "steps"`);

  const unknown = Object.keys(document).find((key) => !['route', 'setup', 'steps'].includes(key));
  if (unknown) throw new Error(`${file}: unknown top-level key "${unknown}"`);

  const { route } = document;
  if (typeof route !== 'string' || !route.startsWith('/')) {
    throw new Error(`${file}: "route" must be a string starting with "/"`);
  }

  return {
    route,
    setup: parseStepList(document.setup, 'setup', file, true),
    steps: parseStepList(document.steps, 'steps', file, false),
  };
};

const stepsFilesOf = (languagesDir: string, scope: string, lang?: string): VideoSource[] => {
  const languages = existsSync(languagesDir)
    ? readdirSync(languagesDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory() && entry.name !== 'media')
        .map((entry) => entry.name)
        .filter((name) => lang === undefined || name === lang)
        .sort()
    : [];

  return languages.flatMap((language) => {
    const videosDir = join(languagesDir, language, 'videos');
    if (!existsSync(videosDir)) return [];
    return readdirSync(videosDir)
      .filter((name) => name.endsWith('.yaml'))
      .sort()
      .map((name) => ({ bc: scope, lang: language, slug: name.slice(0, -'.yaml'.length), file: join(videosDir, name) }));
  });
};

const assertFound = (videos: VideoSource[], what: string, lang?: string): VideoSource[] => {
  if (videos.length === 0) throw new Error(`No steps files found for ${what}${lang ? ` in language "${lang}"` : ''}`);
  return videos;
};

export const discoverVideos = (boundedContextsDir: string, bc: string, lang?: string): VideoSource[] =>
  assertFound(stepsFilesOf(join(boundedContextsDir, bc, 'manual'), bc, lang), `bounded context "${bc}"`, lang);

export const discoverGeneralVideos = (generalDir: string, lang?: string): VideoSource[] =>
  assertFound(stepsFilesOf(generalDir, GENERAL_VIDEO_FOLDER, lang), 'the general chapters', lang);

export type RecordArgs = { general: true; lang: string | undefined } | { general: false; bc: string; lang: string | undefined };

const RECORD_USAGE = 'Usage: pnpm manual:record <bc> [<lang>]  |  pnpm manual:record --general [<lang>]';

export const parseRecordArgs = (args: string[]): RecordArgs => {
  const [first, lang] = args;
  if (!first || args.length > 2) throw new Error(RECORD_USAGE);
  if (first === '--general') return { general: true, lang };
  if (lang === '--general') throw new Error(RECORD_USAGE);
  return { general: false, bc: first, lang };
};

/**
 * Whole-label match for `getByLabel`. A required field's label carries an `aria-hidden` "*" in its
 * text content, which `getByLabel(..., { exact: true })` counts, so the pattern allows that marker.
 */
export const labelPattern = (label: string): RegExp =>
  new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s*\\*)?\\s*$`);

export const mediaFile = (boundedContextsDir: string, bc: string, slug: string): string =>
  join(boundedContextsDir, bc, 'manual', 'media', `${slug}.mp4`);

export const generalMediaFile = (generalDir: string, slug: string): string =>
  join(generalDir, GENERAL_MEDIA_DIR, `${slug}.mp4`);

const describeTarget = (target: Target): string =>
  'label' in target ? `label "${target.label}"` : `${target.role} "${target.name}"`;

const describeStep = (step: Step): string => {
  const detail =
    step.kind === 'fill' ? ` with "${step.value}"` : step.kind === 'select' ? ` option "${step.option}"` : '';
  return `${step.kind} ${describeTarget(step.target)}${detail}`;
};

export const stepFailureMessage = (
  video: VideoSource,
  phase: StepPhase,
  index: number,
  step: Step,
  cause: Error,
): string =>
  `Video ${video.bc}/${video.lang}/${video.slug} failed at ${phase}[${index}] (${describeStep(step)}): ${cause.message}`;

// ---------------------------------------------------------------------------------------------
// Process orchestration. Verified by a real recording, not by unit tests.
// ---------------------------------------------------------------------------------------------

const BACKEND_PORT = 9480;
const BACKEND_ORIGIN = `http://localhost:${BACKEND_PORT}`;
const FRONTEND_PORT = 9481;
// Its own Redis database, so its queue workers never take the jobs of a running `pnpm dev`.
const REDIS_DB = 15;
const VIEWPORT = { width: 1280, height: 720 };
const STEP_TIMEOUT_MS = 10_000;
const STEP_PAUSE_MS = 700;
const BACKEND_BOOT_TIMEOUT_MS = 180_000;
const ADMIN_EMAIL = 'admin@aurora.dev';
const ADMIN_PASSWORD = 'admin1234';

const MIME_TYPES: Record<string, string> = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.mjs': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
};

/** Same line format the backend scripts accept (`KEY=value`, `#` comments, optional quotes). */
const readEnvFile = (path: string): Record<string, string> => {
  const env: Record<string, string> = {};
  for (const rawLine of readFileSync(path, 'utf8').split('\n')) {
    const line = rawLine.trim();
    const separator = line.indexOf('=');
    if (!line || line.startsWith('#') || separator === -1) continue;
    let value = line.slice(separator + 1).trim();
    if (!/^['"]/.test(value) && value.includes(' #')) value = value.slice(0, value.indexOf(' #')).trim();
    env[line.slice(0, separator).trim()] = value.replace(/^['"]|['"]$/g, '');
  }
  return env;
};

const run = (command: string, args: string[], cwd: string): void => {
  execFileSync(command, args, { cwd, stdio: 'inherit' });
};

const serveStatic = (directory: string, port: number): Promise<Server> =>
  new Promise((resolveServer, reject) => {
    const server = createServer((request, response) => {
      const path = decodeURIComponent((request.url ?? '/').split('?')[0]);
      const candidate = join(directory, path);
      const isFile = candidate.startsWith(directory) && existsSync(candidate) && extname(candidate) !== '';
      const file = isFile ? candidate : join(directory, 'index.html');
      response.setHeader('content-type', MIME_TYPES[extname(file)] ?? 'application/octet-stream');
      response.end(readFileSync(file));
    });
    server.once('error', reject);
    server.listen(port, () => resolveServer(server));
  });

const sleep = (milliseconds: number): Promise<void> => new Promise((done) => setTimeout(done, milliseconds));

interface RunningBackend {
  process: ChildProcess;
  output: string[];
}

const startBackend = async (backendDir: string, env: NodeJS.ProcessEnv): Promise<RunningBackend> => {
  const child = spawn('node', ['dist/src/main.js'], { cwd: backendDir, env, stdio: ['ignore', 'pipe', 'pipe'] });
  const output: string[] = [];
  const keep = (chunk: Buffer): void => {
    output.push(chunk.toString());
    if (output.length > 200) output.shift();
  };
  child.stdout.on('data', keep);
  child.stderr.on('data', keep);
  let exited = false;
  child.once('exit', () => {
    exited = true;
  });

  const deadline = Date.now() + BACKEND_BOOT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (exited) throw new Error(`The recorder backend exited while booting:\n${output.join('')}`);
    try {
      await fetch(`http://localhost:${BACKEND_PORT}/graphql`, { method: 'GET' });
      return { process: child, output };
    } catch {
      await sleep(1000);
    }
  }
  child.kill('SIGTERM');
  throw new Error(`The recorder backend did not answer on port ${BACKEND_PORT}:\n${output.join('')}`);
};

const stopBackend = (backend: RunningBackend): Promise<void> =>
  new Promise((done) => {
    if (backend.process.exitCode !== null) return done();
    backend.process.once('exit', () => done());
    backend.process.kill('SIGTERM');
  });

const locate = (page: Page, target: Target): Locator =>
  'label' in target
    ? page.getByLabel(labelPattern(target.label))
    : page.getByRole(target.role as Parameters<Page['getByRole']>[0], { name: target.name, exact: true });

const execute = async (page: Page, step: Step): Promise<void> => {
  const locator = locate(page, step.target);
  switch (step.kind) {
    case 'click':
      await locator.click();
      return;
    case 'fill':
      await locator.fill(step.value);
      return;
    case 'expect':
      await locator.waitFor({ state: 'visible' });
      return;
    case 'select': {
      // Native <select> takes the option directly; a custom select opens and lists its options.
      const isNative = (await locator.evaluate((element) => element.tagName)) === 'SELECT';
      if (isNative) {
        await locator.selectOption({ label: step.option });
      } else {
        await locator.click();
        await page.getByRole('option', { name: step.option, exact: true }).click();
      }
    }
  }
};

const runSteps = async (
  page: Page,
  video: VideoSource,
  phase: StepPhase,
  steps: Step[],
  pause: boolean,
): Promise<void> => {
  for (const [index, step] of steps.entries()) {
    try {
      await execute(page, step);
    } catch (error) {
      throw new Error(stepFailureMessage(video, phase, index, step, error as Error));
    }
    if (pause) await page.waitForTimeout(STEP_PAUSE_MS);
  }
};

const psql = (env: Record<string, string>, sql: string): void => {
  execFileSync(
    'psql',
    [
      '-h',
      env.DATABASE_HOST ?? 'localhost',
      '-p',
      env.DATABASE_PORT ?? '5432',
      '-U',
      env.DATABASE_USER,
      '-d',
      'postgres',
      '-v',
      'ON_ERROR_STOP=1',
      '-c',
      sql,
    ],
    { env: { ...process.env, PGPASSWORD: env.DATABASE_PASSWORD }, stdio: 'pipe' },
  );
};

interface RecordContext {
  repoRoot: string;
  boundedContextsDir: string;
  generalDir: string;
  backendEnv: Record<string, string>;
  frontendOrigin: string;
  workDir: string;
}

/**
 * A GraphQL call of the signed-in page, authenticated as the application does it: the session
 * cookie and the identity key that `GET /api/auth/session` gives. That read needs the header too,
 * with any value.
 */
export const pageGraphql = (page: Pick<Page, 'evaluate'>, backendOrigin: string, query: string, variables?: object) =>
  page.evaluate(
    async ({ origin, body }) => {
      const session = await fetch(`${origin}/api/auth/session`, {
        credentials: 'include',
        headers: { 'X-Aurora-Session': 'manual-record' },
      });
      const { identityKey } = await session.json();
      const response = await fetch(`${origin}/graphql`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-Aurora-Session': identityKey },
        body,
      });
      return response.json();
    },
    { origin: backendOrigin, body: JSON.stringify({ query, variables }) },
  );

/**
 * Marks every tour of the manual as seen for the signed-in account, through the mutation the tour
 * runner itself calls, so no driver.js overlay covers the screen while recording.
 */
const markToursSeen = async (page: Page, tourIds: string[]): Promise<void> => {
  const { errors } = await pageGraphql(
    page,
    BACKEND_ORIGIN,
    'mutation($payload: IamMeMetaItemsInput!) { iamAddMeMetaItems(payload: $payload) }',
    { payload: { key: 'tours', items: tourIds } },
  );
  if (errors) throw new Error(`Could not mark the manual tours as seen: ${JSON.stringify(errors)}`);
};

/** The catalog id of the language whose `iso6392` is `iso` (the video folder name); fails when absent. */
export const findLangId = (langs: { id: string; iso6392: string }[], iso: string): string => {
  const lang = langs.find((candidate) => candidate.iso6392 === iso);
  if (!lang) throw new Error(`Language '${iso}' is not in the lang catalog (coreGetLangs.iso6392)`);
  return lang.id;
};

/**
 * Sets the signed-in account's profile language to `iso`, through the mutation the profile dialog
 * calls. The app ignores the browser locale and loads in the profile language, so this is what
 * makes a video record the screen in its own language.
 */
const setProfileLang = async (page: Page, iso: string): Promise<void> => {
  const graphql = (query: string, variables?: object) => pageGraphql(page, BACKEND_ORIGIN, query, variables);

  const catalog = await graphql('query { coreGetLangs { id iso6392 } }');
  if (catalog.errors) throw new Error(`Could not read the lang catalog: ${JSON.stringify(catalog.errors)}`);
  const langId = findLangId(catalog.data.coreGetLangs, iso);

  const update = await graphql(
    'mutation($payload: IamUpdateMeAccountInput!) { iamUpdateMeAccount(payload: $payload) { id } }',
    { payload: { user: { langId } } },
  );
  if (update.errors) throw new Error(`Could not set the profile language '${iso}': ${JSON.stringify(update.errors)}`);
};

/** The environment of a recorder backend: `backend/.env` plus what its own database and origin need. */
export const recorderBackendEnv = (
  fileEnv: Record<string, string>,
  database: string,
  frontendOrigin: string,
): Record<string, string> => ({
  ...fileEnv,
  DATABASE_SCHEMA: database,
  DATABASE_MIGRATE_ON_BOOT: 'true',
  BOOTSTRAP_SEED: 'true',
  BOOTSTRAP_ADMIN_EMAIL: ADMIN_EMAIL,
  BOOTSTRAP_ADMIN_PASSWORD: ADMIN_PASSWORD,
  APP_PORT: String(BACKEND_PORT),
  REDIS_DB: String(REDIS_DB),
  APP_CORS_ORIGIN: frontendOrigin,
  APP_FRONTEND_URL: frontendOrigin,
  OAUTH_SIGN_IN_FRONTEND_URL: frontendOrigin,
  OAUTH_REDIRECT_URI: `${frontendOrigin}/callback`,
  // The database is new, so the secret its seeder stores can be new too.
  OAUTH_APPLICATION_SECRET: randomBytes(32).toString('hex'),
  // Both servers are plain HTTP on localhost.
  OAUTH_BROWSER_SESSION_COOKIE_SECURE: 'false',
});

const recordVideo = async (video: VideoSource, context: RecordContext): Promise<string> => {
  const steps = parseVideoSteps(readFileSync(video.file, 'utf8'), video.file);
  const database = `aurora_manual_${video.slug.replace(/[^a-z0-9]+/gi, '_').toLowerCase()}_${process.pid}`;
  const videoDir = join(context.workDir, `${video.lang}-${video.slug}`);
  const output =
    video.bc === GENERAL_VIDEO_FOLDER
      ? generalMediaFile(context.generalDir, video.slug)
      : mediaFile(context.boundedContextsDir, video.bc, video.slug);

  const browser = await chromium.launch();
  psql(context.backendEnv, `CREATE DATABASE "${database}"`);
  let backend: RunningBackend | undefined;
  try {
    backend = await startBackend(join(context.repoRoot, 'backend'), {
      ...process.env,
      ...recorderBackendEnv(context.backendEnv, database, context.frontendOrigin),
    });

    // Sign-in and setup run without video; only the session passes on, through storageState.
    const setupContext = await browser.newContext({ viewport: VIEWPORT, locale: video.lang });
    const setupPage = await setupContext.newPage();
    setupPage.setDefaultTimeout(STEP_TIMEOUT_MS);
    await setupPage.goto(`${context.frontendOrigin}/auth/sign-in`);
    await setupPage.locator('input[type="email"]').fill(ADMIN_EMAIL);
    await setupPage.locator('input[type="password"]').fill(ADMIN_PASSWORD);
    await setupPage.locator('button[type="submit"]').click();
    await setupPage.waitForURL((url) => !url.pathname.startsWith('/auth/'));
    await markToursSeen(setupPage, collectTourIds(context, video.lang));
    await setProfileLang(setupPage, video.lang);
    // Reload so the app boots with the new profile language before setup steps run.
    await setupPage.goto(`${context.frontendOrigin}${steps.route}`);
    await runSteps(setupPage, video, 'setup', steps.setup, false);
    const storageState = await setupContext.storageState();
    await setupContext.close();

    const recordContext = await browser.newContext({
      viewport: VIEWPORT,
      locale: video.lang,
      storageState,
      recordVideo: { dir: videoDir, size: VIEWPORT },
    });
    const page = await recordContext.newPage();
    page.setDefaultTimeout(STEP_TIMEOUT_MS);
    try {
      await page.goto(`${context.frontendOrigin}${steps.route}`);
      await runSteps(page, video, 'steps', steps.steps, true);
    } finally {
      await recordContext.close();
    }

    const webm = await page.video()?.path();
    if (!webm) throw new Error(`Video ${video.bc}/${video.lang}/${video.slug}: Playwright produced no recording`);
    mkdirSync(dirname(output), { recursive: true });
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-i',
        webm,
        '-c:v',
        'libx264',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        '-an',
        output,
      ],
      { stdio: 'inherit' },
    );
    return output;
  } finally {
    await browser.close();
    if (backend) await stopBackend(backend);
    psql(context.backendEnv, `DROP DATABASE IF EXISTS "${database}" WITH (FORCE)`);
  }
};

const main = async (args: string[]): Promise<void> => {
  const parsed = parseRecordArgs(args);

  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
  const boundedContextsDir = join(repoRoot, 'blueprint');
  const generalDir = join(repoRoot, 'docs/manual');
  const videos = parsed.general
    ? discoverGeneralVideos(generalDir, parsed.lang)
    : discoverVideos(boundedContextsDir, parsed.bc, parsed.lang);
  for (const video of videos) parseVideoSteps(readFileSync(video.file, 'utf8'), video.file);

  const backendEnv = readEnvFile(join(repoRoot, 'backend/.env'));
  const workDir = mkdtempSync(join(tmpdir(), 'manual-record-'));
  const frontendOrigin = `http://localhost:${FRONTEND_PORT}`;
  let server: Server | undefined;

  try {
    // `exec nest build` skips the `prebuild` hook (manual:compile): a chapter whose marker still has
    // no MP4 would make the compile fail, and this recording is what produces that MP4.
    run('pnpm', ['--filter', 'aurora-back', 'exec', 'nest', 'build'], repoRoot);
    run(
      'pnpm',
      [
        '--filter',
        'aurora-front',
        'exec',
        'ng',
        'build',
        '--configuration',
        'local',
        '--define',
        `AURORA_BACKEND_PORT=${BACKEND_PORT}`,
        '--output-path',
        join(workDir, 'frontend'),
      ],
      repoRoot,
    );
    server = await serveStatic(join(workDir, 'frontend', 'browser'), FRONTEND_PORT);

    for (const video of videos) {
      const output = await recordVideo(video, { repoRoot, boundedContextsDir, generalDir, backendEnv, frontendOrigin, workDir });
      console.log(`Recorded ${video.bc}/${video.lang}/${video.slug} -> ${output}`);
    }
  } finally {
    server?.close();
    rmSync(workDir, { recursive: true, force: true });
  }
};

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
