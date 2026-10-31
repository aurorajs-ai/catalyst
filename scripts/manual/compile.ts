/**
 * Compiles the Markdown manual into the JSON outputs the backend serves.
 *
 * Inputs: bounded-context chapters (`cliter/<bc>/manual/<lang>/<module>.md`, with a `route`
 * frontmatter), general chapters (`docs/manual/<lang>/*.md`) and the navigation tree, read
 * statically with ts-morph: importing the frontend barrels would pull Angular providers.
 *
 * Run: pnpm manual:compile
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import rehypeRaw from 'rehype-raw';
import rehypeSanitize, { defaultSchema, type Options as SanitizeSchema } from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkFrontmatter from 'remark-frontmatter';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { Node, Project, ts, type Expression, type ObjectLiteralExpression } from 'ts-morph';
import { unified } from 'unified';
import { parse as parseYaml } from 'yaml';

export interface ManualCompileRoots {
  /** Directory holding `<bc>/manual/<lang>/*.md`. */
  boundedContextsDir: string;
  /** Directory holding `<lang>/*.md` general chapters. */
  generalDir: string;
  /** The `navigation-data.ts` whose arrays define order and permissions. */
  navigationFile: string;
  /** Directory the frontend publishes as `/manual`; video MP4 files are copied to `<bc>/<slug>.mp4`. */
  publicManualDir: string;
}

export type ManualActionKind = 'open' | 'create';

/** A guided action of a screen, resolved for one language. */
export interface ManualAction {
  id: string;
  route: string;
  kind: ManualActionKind;
  tourId?: string;
  label: string;
  /** Permission of the route in the navigation tree; null when the item declares none. */
  permission: string | null;
}

export interface ManualSection {
  id: string;
  chapterId: string;
  route: string | null;
  permission: string | null;
  /** The declarations of `actions.yaml` whose route is the chapter's route. */
  actions: ManualAction[];
  title: string;
  html: string;
  text: string;
}

export interface ManualTourStep {
  /** Full value of a `data-tour` attribute on the screen. */
  target: string;
  title: string;
  text: string;
}

export interface ManualTour {
  /** The id of the chapter that documents the screen. */
  id: string;
  steps: ManualTourStep[];
}

export interface ManualIndexEntry {
  id: string;
  title: string;
  route: string | null;
  permission: string | null;
  sectionIds: string[];
  /** Guided tour of the screen; null when the chapter has no tour file. */
  tour: ManualTour | null;
}

export interface CompiledLanguage {
  sections: ManualSection[];
  index: ManualIndexEntry[];
}

export type CompiledManual = Record<string, CompiledLanguage>;

interface NavigationEntry {
  url: string;
  permission: string | null;
}

interface MdastNode {
  type: string;
  depth?: number;
  value?: string;
  children?: MdastNode[];
}

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  children?: HastNode[];
}

// Section order of the navigation tree: dashboard and domains, platform, secondary, packages.
const NAVIGATION_GROUPS = ['projects', 'navMain', 'navSecondary', 'packages'];

const BLOCK_TAGS = new Set([
  'p', 'li', 'ul', 'ol', 'tr', 'table', 'pre', 'blockquote', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'br', 'div', 'video',
]);

// hast uses camelCase property names, so `autoplay` is `autoPlay` and `playsinline` is `playsInline`.
const SANITIZE_SCHEMA: SanitizeSchema = {
  ...defaultSchema,
  tagNames: [...(defaultSchema.tagNames ?? []), 'video', 'source'],
  attributes: {
    ...defaultSchema.attributes,
    video: ['autoPlay', 'muted', 'loop', 'playsInline', 'src'],
    source: ['src', 'type'],
  },
};

const markdownParser = unified().use(remarkParse).use(remarkGfm).use(remarkFrontmatter, ['yaml']);

const htmlPipeline = unified()
  .use(remarkRehype, { allowDangerousHtml: true })
  .use(rehypeRaw)
  .use(rehypeSanitize, SANITIZE_SCHEMA)
  .use(rehypeStringify);

const unwrapExpression = (node: Node): Node => {
  let current = node;
  while (
    Node.isAsExpression(current) ||
    Node.isSatisfiesExpression(current) ||
    Node.isParenthesizedExpression(current)
  ) {
    current = current.getExpression();
  }
  return current;
};

const stringProperty = (object: ObjectLiteralExpression, name: string): string | null => {
  const initializer = object.getProperty(name)?.asKind(ts.SyntaxKind.PropertyAssignment)?.getInitializer();
  if (!initializer) return null;
  const literal = unwrapExpression(initializer);
  return Node.isStringLiteral(literal) || Node.isNoSubstitutionTemplateLiteral(literal)
    ? literal.getLiteralValue()
    : null;
};

const collectFromArray = (expression: Expression, into: NavigationEntry[]): void => {
  const array = unwrapExpression(expression);
  if (!Node.isArrayLiteralExpression(array)) {
    throw new Error(`Navigation: expected an array literal at ${array.getSourceFile().getFilePath()}:${array.getStartLineNumber()}`);
  }

  for (const element of array.getElements()) {
    if (Node.isSpreadElement(element)) {
      const [definition] = element.getExpression().asKindOrThrow(ts.SyntaxKind.Identifier).getDefinitionNodes();
      const initializer = definition?.asKind(ts.SyntaxKind.VariableDeclaration)?.getInitializer();
      if (!initializer) {
        throw new Error(`Navigation: cannot resolve spread "${element.getText()}" in ${element.getSourceFile().getFilePath()}`);
      }
      collectFromArray(initializer, into);
      continue;
    }

    const item = unwrapExpression(element);
    if (!Node.isObjectLiteralExpression(item)) continue;
    const url = stringProperty(item, 'url');
    if (url) into.push({ url, permission: stringProperty(item, 'permission') });
    const children = item.getProperty('items')?.asKind(ts.SyntaxKind.PropertyAssignment)?.getInitializer();
    if (children) collectFromArray(children, into);
  }
};

/** Depth-first flattening of the navigation tree, in the order the sidebar shows it. */
export const readNavigationTree = (navigationFile: string): NavigationEntry[] => {
  const project = new Project({ skipAddingFilesFromTsConfig: true, compilerOptions: { allowJs: false } });
  const source = project.addSourceFileAtPath(navigationFile);
  project.resolveSourceFileDependencies();

  const returned = source
    .getDescendantsOfKind(ts.SyntaxKind.ObjectLiteralExpression)
    .find((candidate) => NAVIGATION_GROUPS.every((group) => candidate.getProperty(group)));
  if (!returned) {
    throw new Error(`Navigation: no object literal with ${NAVIGATION_GROUPS.join(', ')} in ${navigationFile}`);
  }

  const entries: NavigationEntry[] = [];
  for (const group of NAVIGATION_GROUPS) {
    const initializer = returned.getProperty(group)?.asKindOrThrow(ts.SyntaxKind.PropertyAssignment).getInitializer();
    if (initializer) collectFromArray(initializer, entries);
  }
  return entries;
};

const INTRO_SLUG = 'intro';

const VIDEO_MARKER = /^<!--\s*video:\s*([a-z0-9-]+)\s*-->$/;

const slugify = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const mdastText = (node: MdastNode): string =>
  node.value ?? (node.children ?? []).map(mdastText).join('');

const hastText = (node: HastNode): string => {
  if (node.type === 'text') return node.value ?? '';
  const inner = (node.children ?? []).map(hastText).join('');
  return node.type === 'element' && BLOCK_TAGS.has(node.tagName ?? '') ? `\n${inner}\n` : inner;
};

const toPlainText = (hast: HastNode): string => hastText(hast).replace(/\s+/g, ' ').trim();

const renderSection = async (
  nodes: MdastNode[],
): Promise<{ html: string; text: string }> => {
  const hast = (await htmlPipeline.run({ type: 'root', children: nodes } as never)) as unknown as HastNode;
  return { html: htmlPipeline.stringify(hast as never), text: toPlainText(hast) };
};

interface ChapterSource {
  id: string;
  file: string;
  route: string | null;
  baseName: string;
  /** Null for general chapters, which have no recorded videos. */
  boundedContext: string | null;
  lang: string;
  tour?: ManualTour;
  actions?: ManualAction[];
}

interface VideoLocations {
  /** Holds `<bc>/manual/media/<slug>.mp4`, where `manual:record` writes the MP4 files. */
  boundedContextsDir: string;
  publicManualDir: string;
}

const compileChapter = async (
  source: ChapterSource,
  permission: string | null,
  displayPath: string,
  locations: VideoLocations,
): Promise<{ sections: ManualSection[]; entry: ManualIndexEntry; videoSlugs: string[] }> => {
  const { content } = matter(readFileSync(source.file, 'utf8'));
  const tree = markdownParser.parse(content) as unknown as MdastNode;
  const videoSlugs: string[] = [];
  const body = (tree.children?.filter((node) => node.type !== 'yaml') ?? []).map((node) => {
    const slug = source.boundedContext && node.type === 'html' ? VIDEO_MARKER.exec(node.value ?? '')?.[1] : undefined;
    if (!slug || !source.boundedContext) return node;

    const mp4 = join(locations.boundedContextsDir, source.boundedContext, 'manual', 'media', `${slug}.mp4`);
    if (!existsSync(mp4)) {
      throw new Error(`Manual chapter ${displayPath} declares video "${slug}" but ${source.boundedContext}/manual/media/${slug}.mp4 does not exist; run pnpm manual:record ${source.boundedContext}`);
    }
    const publicDir = join(locations.publicManualDir, source.boundedContext);
    mkdirSync(publicDir, { recursive: true });
    copyFileSync(mp4, join(publicDir, `${slug}.mp4`));
    videoSlugs.push(slug);
    const src = `/manual/${source.boundedContext}/${slug}.mp4`;
    return { type: 'html', value: `<video src="${src}" autoplay muted loop playsinline></video>` };
  });

  const h1 = body.find((node) => node.type === 'heading' && node.depth === 1);
  if (!h1) throw new Error(`Manual chapter has no H1 title: ${displayPath}`);
  const chapterTitle = mdastText(h1).trim();

  const groups: { title: string; slug: string; nodes: MdastNode[] }[] = [];
  const intro: MdastNode[] = [];
  let current: MdastNode[] = intro;
  // The text before the first H2 owns the `intro` slug: the reader renders that section without a
  // heading, so an H2 that slugifies to it takes a suffix instead.
  const usedSlugs = new Set<string>([INTRO_SLUG]);

  for (const node of body) {
    if (node === h1) continue;
    if (node.type === 'heading' && node.depth === 2) {
      const title = mdastText(node).trim();
      const baseSlug = slugify(title) || 'section';
      let slug = baseSlug;
      for (let suffix = 2; usedSlugs.has(slug); suffix += 1) slug = `${baseSlug}-${suffix}`;
      usedSlugs.add(slug);
      current = [];
      groups.push({ title, slug, nodes: current });
      continue;
    }
    current.push(node);
  }
  if (intro.length > 0) groups.unshift({ title: chapterTitle, slug: INTRO_SLUG, nodes: intro });

  const sections: ManualSection[] = [];
  for (const group of groups) {
    const { html, text } = await renderSection(group.nodes);
    sections.push({
      id: `${source.id}.${group.slug}`,
      chapterId: source.id,
      route: source.route,
      permission,
      actions: (source.actions ?? []).filter((action) => action.route === source.route),
      title: group.title,
      html,
      text,
    });
  }

  return {
    sections,
    entry: {
      id: source.id,
      title: chapterTitle,
      route: source.route,
      permission,
      sectionIds: sections.map((section) => section.id),
      tour: source.tour ?? null,
    },
    videoSlugs,
  };
};

const listDirectories = (directory: string): string[] =>
  existsSync(directory)
    ? readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()
    : [];

const TOUR_STEP_FIELDS = ['target', 'title', 'text'] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Reads and validates one tour file; every failure names the file (and the step, when it is one). */
const readTour = (file: string, chapterId: string, displayName: string): ManualTour => {
  const fail = (detail: string): never => {
    throw new Error(`Tour file ${displayName}: ${detail}`);
  };

  let document: unknown;
  try {
    document = parseYaml(readFileSync(file, 'utf8'));
  } catch (error) {
    return fail(`invalid YAML (${error instanceof Error ? error.message.split('\n')[0] : String(error)})`);
  }
  if (!isRecord(document)) return fail('expected a mapping with a "steps" list');

  const unknownKeys = Object.keys(document).filter((key) => key !== 'steps');
  if (unknownKeys.length > 0) return fail(`unknown top-level key "${unknownKeys[0]}"; only "steps" is allowed`);
  const rawSteps = document.steps;
  if (!Array.isArray(rawSteps) || rawSteps.length === 0) return fail('"steps" must be a non-empty list');

  const steps = rawSteps.map((raw: unknown, position): ManualTourStep => {
    const label = `step ${position + 1}`;
    if (!isRecord(raw)) return fail(`${label} must be a mapping with target, title and text`);
    const unknownField = Object.keys(raw).find((key) => !(TOUR_STEP_FIELDS as readonly string[]).includes(key));
    if (unknownField) return fail(`${label} has unknown field "${unknownField}"`);
    for (const field of TOUR_STEP_FIELDS) {
      const value = raw[field];
      if (typeof value !== 'string' || value.trim() === '') {
        return fail(`${label} needs a non-empty string "${field}"`);
      }
    }
    return { target: String(raw.target).trim(), title: String(raw.title).trim(), text: String(raw.text).trim() };
  });

  return { id: chapterId, steps };
};

const ACTION_FIELDS = ['id', 'route', 'kind', 'tourId', 'label'] as const;
const ACTION_KINDS: readonly string[] = ['open', 'create'];

/**
 * Reads and validates `cliter/<bc>/manual/actions.yaml` and resolves it per language. `toursByLang`
 * holds the tour ids each language of the bounded context compiled; `langs` are the languages the
 * bounded context has a manual in, each of which needs a label.
 */
const readActions = (
  file: string,
  displayName: string,
  navigation: NavigationEntry[],
  langs: string[],
  toursByLang: Map<string, Set<string>>,
): Map<string, ManualAction[]> => {
  const fail = (detail: string): never => {
    throw new Error(`Actions file ${displayName}: ${detail}`);
  };

  let document: unknown;
  try {
    document = parseYaml(readFileSync(file, 'utf8'));
  } catch (error) {
    return fail(`invalid YAML (${error instanceof Error ? error.message.split('\n')[0] : String(error)})`);
  }
  if (!Array.isArray(document)) return fail('expected a list of actions');

  const byLang = new Map<string, ManualAction[]>(langs.map((lang) => [lang, []]));
  const seen = new Set<string>();

  document.forEach((raw: unknown, position) => {
    if (!isRecord(raw)) return fail(`action ${position + 1} must be a mapping`);
    const id = typeof raw.id === 'string' ? raw.id.trim() : '';
    if (!id) return fail(`action ${position + 1} needs a non-empty string "id"`);
    const named = `action "${id}"`;

    const unknownKey = Object.keys(raw).find((key) => !(ACTION_FIELDS as readonly string[]).includes(key));
    if (unknownKey) return fail(`${named} has unknown key "${unknownKey}"`);
    if (seen.has(id)) return fail(`${named} is declared twice`);
    seen.add(id);

    const route = typeof raw.route === 'string' ? raw.route.trim() : '';
    const entry = navigation.find((item) => item.url === route);
    if (!entry) return fail(`${named} declares route "${route}", which no navigation item has`);
    if (typeof raw.kind !== 'string' || !ACTION_KINDS.includes(raw.kind)) {
      return fail(`${named} needs "kind" to be one of ${ACTION_KINDS.join(', ')}`);
    }
    const tourId = raw.tourId;
    if (tourId !== undefined && (typeof tourId !== 'string' || tourId.trim() === '')) {
      return fail(`${named} needs "tourId" to be a non-empty string`);
    }
    if (!isRecord(raw.label)) return fail(`${named} needs "label" to be a mapping of language to text`);

    for (const lang of langs) {
      const label = raw.label[lang];
      if (typeof label !== 'string' || label.trim() === '') {
        return fail(`${named} has no label for language "${lang}"`);
      }
      if (typeof tourId === 'string' && !toursByLang.get(lang)?.has(tourId.trim())) {
        return fail(`${named} references tour "${tourId.trim()}", which does not exist in language "${lang}"`);
      }
      byLang.get(lang)?.push({
        id,
        route,
        kind: raw.kind as ManualActionKind,
        ...(typeof tourId === 'string' ? { tourId: tourId.trim() } : {}),
        label: label.trim(),
        permission: entry.permission,
      });
    }
  });

  return byLang;
};

const listMarkdown = (directory: string): string[] =>
  existsSync(directory)
    ? readdirSync(directory).filter((name) => name.endsWith('.md')).sort()
    : [];

export const compileManual = async (roots: ManualCompileRoots): Promise<CompiledManual> => {
  const navigation = readNavigationTree(roots.navigationFile);
  const root = dirname(roots.boundedContextsDir);
  const displayPath = (file: string): string => relative(root, file);

  const generalSources = new Map<string, ChapterSource[]>();
  for (const lang of listDirectories(roots.generalDir)) {
    const langDir = join(roots.generalDir, lang);
    generalSources.set(
      lang,
      listMarkdown(langDir).map((name) => {
        const baseName = basename(name, '.md');
        return { id: `general.${baseName}`, file: join(langDir, name), route: null, baseName, boundedContext: null, lang };
      }),
    );
  }

  const boundedContextSources = new Map<string, ChapterSource[]>();
  // The ask handler keys the offered actions by id across every section it sends.
  const actionOwners = new Map<string, string>();
  for (const bc of listDirectories(roots.boundedContextsDir)) {
    const manualDir = join(roots.boundedContextsDir, bc, 'manual');
    const bcSources: ChapterSource[] = [];
    for (const lang of listDirectories(manualDir)) {
      const langDir = join(manualDir, lang);
      const chapterNames = listMarkdown(langDir);
      const toursDir = join(langDir, 'tours');
      const tours = new Map<string, ManualTour>();
      if (existsSync(toursDir)) {
        for (const name of readdirSync(toursDir).filter((entry) => entry.endsWith('.yaml')).sort()) {
          const baseName = basename(name, '.yaml');
          const file = join(toursDir, name);
          if (!chapterNames.includes(`${baseName}.md`)) {
            throw new Error(`Tour file ${displayPath(file)} has no chapter ${bc}/manual/${lang}/${baseName}.md`);
          }
          tours.set(baseName, readTour(file, `${bc}.${baseName}`, displayPath(file)));
        }
      }
      for (const name of chapterNames) {
        const file = join(langDir, name);
        const { data } = matter(readFileSync(file, 'utf8'));
        const route = typeof data.route === 'string' ? data.route.trim() : '';
        if (!route) throw new Error(`Manual file has no "route" in its frontmatter: ${displayPath(file)}`);
        if (!navigation.some((entry) => entry.url === route)) {
          throw new Error(`Manual file ${displayPath(file)} declares route "${route}", which no navigation item has`);
        }
        const baseName = basename(name, '.md');
        const list = boundedContextSources.get(lang) ?? [];
        const source: ChapterSource = { id: `${bc}.${baseName}`, file, route, baseName, boundedContext: bc, lang, tour: tours.get(baseName) };
        list.push(source);
        bcSources.push(source);
        boundedContextSources.set(lang, list);
      }
    }

    const actionsFile = join(manualDir, 'actions.yaml');
    if (existsSync(actionsFile)) {
      const langs = [...new Set(bcSources.map((source) => source.lang))];
      const toursByLang = new Map(
        langs.map((lang) => [
          lang,
          new Set(bcSources.filter((source) => source.lang === lang && source.tour).map((source) => source.tour!.id)),
        ]),
      );
      const declared = readActions(actionsFile, displayPath(actionsFile), navigation, langs, toursByLang);
      for (const { id } of [...declared.values()].flat()) {
        const owner = actionOwners.get(id);
        if (owner !== undefined && owner !== bc) {
          throw new Error(`Action id "${id}" is declared by two bounded contexts: ${owner} and ${bc}`);
        }
        actionOwners.set(id, bc);
      }
      for (const source of bcSources) source.actions = declared.get(source.lang);
    }
  }

  const treePosition = (route: string | null): number =>
    navigation.findIndex((entry) => entry.url === route);

  // `<bc>/<lang>` -> slugs its chapters declare with a marker.
  const declaredVideos = new Map<string, Set<string>>();

  const languages = [...new Set([...generalSources.keys(), ...boundedContextSources.keys()])].sort();
  const compiled: CompiledManual = {};

  for (const lang of languages) {
    const ordered = [
      ...(generalSources.get(lang) ?? []),
      ...[...(boundedContextSources.get(lang) ?? [])].sort(
        (a, b) => treePosition(a.route) - treePosition(b.route) || a.id.localeCompare(b.id),
      ),
    ];

    const sections: ManualSection[] = [];
    const index: ManualIndexEntry[] = [];
    for (const source of ordered) {
      const permission = source.route
        ? (navigation.find((entry) => entry.url === source.route)?.permission ?? null)
        : null;
      const locations = { boundedContextsDir: roots.boundedContextsDir, publicManualDir: roots.publicManualDir };
      const chapter = await compileChapter(source, permission, displayPath(source.file), locations);
      sections.push(...chapter.sections);
      index.push(chapter.entry);
      if (source.boundedContext) {
        const key = `${source.boundedContext}/${lang}`;
        declaredVideos.set(key, new Set([...(declaredVideos.get(key) ?? []), ...chapter.videoSlugs]));
      }
    }
    compiled[lang] = { sections, index };
  }

  assertEveryStepsFileHasMarker(roots, declaredVideos, displayPath);
  return compiled;
};

const assertEveryStepsFileHasMarker = (
  roots: ManualCompileRoots,
  declaredVideos: Map<string, Set<string>>,
  displayPath: (file: string) => string,
): void => {
  for (const bc of listDirectories(roots.boundedContextsDir)) {
    const manualDir = join(roots.boundedContextsDir, bc, 'manual');
    for (const lang of listDirectories(manualDir)) {
      const videosDir = join(manualDir, lang, 'videos');
      if (!existsSync(videosDir)) continue;
      for (const name of readdirSync(videosDir).filter((entry) => entry.endsWith('.yaml')).sort()) {
        const slug = basename(name, '.yaml');
        if (!declaredVideos.get(`${bc}/${lang}`)?.has(slug)) {
          throw new Error(
            `Steps file ${displayPath(join(videosDir, name))} has no marker <!-- video: ${slug} --> in any ${bc} chapter in "${lang}"`,
          );
        }
      }
    }
  }
};

export const writeManual = (compiled: CompiledManual, outDir: string): void => {
  mkdirSync(outDir, { recursive: true });
  for (const [lang, { sections, index }] of Object.entries(compiled)) {
    writeFileSync(join(outDir, `manual.${lang}.json`), `${JSON.stringify(sections, null, 2)}\n`);
    writeFileSync(join(outDir, `manual-index.${lang}.json`), `${JSON.stringify(index, null, 2)}\n`);
  }
};

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMain) {
  const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
  compileManual({
    boundedContextsDir: join(repoRoot, 'cliter'),
    generalDir: join(repoRoot, 'docs/manual'),
    navigationFile: join(repoRoot, 'frontend/src/app/domains/admin/navigation-data.ts'),
    publicManualDir: join(repoRoot, 'frontend/public/manual'),
  })
    .then((compiled) => {
      writeManual(compiled, join(repoRoot, 'backend/src/assets/manual'));
      const total = Object.values(compiled).reduce((sum, language) => sum + language.sections.length, 0);
      console.log(`Manual compiled: ${Object.keys(compiled).length} language(s), ${total} section(s)`);
    })
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : error);
      process.exit(1);
    });
}
