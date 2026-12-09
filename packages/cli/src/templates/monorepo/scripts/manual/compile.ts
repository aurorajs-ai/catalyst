/**
 * Compiles the Markdown manual into the JSON outputs the backend serves.
 *
 * Inputs: bounded-context chapters (`blueprint/<bc>/manual/<lang>/<module>.md`, with a `route`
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
import { parseProcesses } from '../processes/catalog';

export interface ManualCompileRoots {
  /** Directory holding `<bc>/manual/<lang>/*.md`. */
  boundedContextsDir: string;
  /** Directory holding `<lang>/*.md` general chapters, `<lang>/tours/`, `<lang>/videos/` and `media/`. */
  generalDir: string;
  /** The `navigation-data.ts` whose arrays define order and permissions. */
  navigationFile: string;
  /** The frontend translation files, `<scope>/<lang>.json`; navigation names and marker keys resolve through them. */
  i18nDir: string;
  /** Directory the frontend publishes as `/manual`; video MP4 files are copied to `<bc>/<slug>.mp4` (`general/<slug>.mp4` for general chapters). */
  publicManualDir: string;
  /** Receives non-fatal findings (e.g. a bounded context with active processes and no manual); defaults to `console.warn`. */
  warn?: (message: string) => void;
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
  /** Fields the assistant may fill in the creation form, with the values each accepts, computed from the module YAML; empty when nothing is fillable. */
  prefill: ManualPrefillField[];
  /**
   * How the creation form opens, read from `front.detailMode` of the module YAML (`view` when it
   * declares none, the generator's default): `view` is its own page at `<route>/new`, `dialog` a
   * dialog over the list. Only on a `create` action whose route has a module YAML.
   */
  detailMode?: ManualDetailMode;
}

/** Values of `front.detailMode` in the module YAML. */
export type ManualDetailMode = 'view' | 'dialog';

/** A fillable field and its options as wire strings (`'true'`/`'false'` for a boolean). */
export interface ManualPrefillField {
  field: string;
  options: string[];
}

/**
 * Target of a `/manual/...` link, resolved within its language: `sectionId` for an anchored link
 * (`/manual/<chapterId>#<sectionId>`), `chapterId` for a link without anchor (`/manual/<chapterId>`).
 */
export type ManualLink = { sectionId: string } | { chapterId: string };

export interface ManualSection {
  id: string;
  chapterId: string;
  route: string | null;
  permission: string | null;
  /** The declarations of `actions.yaml` whose route is the chapter's route. */
  actions: ManualAction[];
  /** The manual links of the section, in document order and without repeats. */
  links: ManualLink[];
  /** Names the user follows to reach the section, in the language of the output; empty when none. */
  navPath: string[];
  title: string;
  html: string;
  text: string;
}

export const TOUR_SCREENS = ['list', 'form'] as const;

export type ManualTourScreen = (typeof TOUR_SCREENS)[number];

/** The `data-tour` roles the generated templates mark; a general tour targets one of them. */
export const TOUR_ROLES = ['header', 'help', 'main-action', 'filter', 'table', 'save'] as const;

export interface ManualTourStep {
  /** Full value of a `data-tour` attribute (bounded-context tour) or a bare role (general tour). */
  target: string;
  title: string;
  text: string;
}

export interface ManualTour {
  /** The id of the chapter that documents the screen; `general.<screen>` for a general tour. */
  id: string;
  /** Title of the chapter that holds the tour. */
  title: string;
  /** Screen kind of a general tour; null for a bounded-context tour. */
  screen: ManualTourScreen | null;
  steps: ManualTourStep[];
}

type ManualTourDraft = Omit<ManualTour, 'title'>;

export interface ManualIndexEntry {
  id: string;
  title: string;
  route: string | null;
  permission: string | null;
  sectionIds: string[];
  /** Guided tour of the screen; null when the chapter has no tour file. */
  tour: ManualTour | null;
  /** The guided actions of the chapter's route; empty for a general chapter or an undeclared screen. */
  actions: ManualAction[];
}

export interface CompiledLanguage {
  sections: ManualSection[];
  index: ManualIndexEntry[];
}

export type CompiledManual = Record<string, CompiledLanguage>;

type NavigationGroup = 'projects' | 'navMain' | 'navSecondary' | 'packages';

interface NavigationEntry {
  url: string;
  permission: string | null;
  /** Translation key of the item; null when the item declares none. */
  translation: string | null;
  /** Translation keys of the enclosing items, outermost first; null for an ancestor with no key. */
  parents: (string | null)[];
  group: NavigationGroup;
}

interface MdastNode {
  type: string;
  depth?: number;
  value?: string;
  children?: MdastNode[];
}

interface MdastLink extends MdastNode {
  url?: string;
}

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  children?: HastNode[];
}

// Section order of the navigation tree: dashboard and domains, platform, secondary, packages.
const NAVIGATION_GROUPS: NavigationGroup[] = ['projects', 'navMain', 'navSecondary', 'packages'];

// Mirrors app-sidebar.ts: projects and navMain show a label, navSecondary shows none and packages is not rendered.
const NAVIGATION_GROUP_LABELS: Record<NavigationGroup, string | null> = {
  projects: 'navigation.Projects',
  navMain: 'navigation.Platform',
  navSecondary: null,
  packages: null,
};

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

const variableInitializer = (identifier: Node): Expression | undefined => {
  const [definition] = identifier.asKindOrThrow(ts.SyntaxKind.Identifier).getDefinitionNodes();
  return definition?.asKind(ts.SyntaxKind.VariableDeclaration)?.getInitializer();
};

/** The array a spread stands for: `...xNavigation`, or `...project.section` of an object literal. */
const resolveSpread = (expression: Node): Expression | undefined => {
  if (!Node.isPropertyAccessExpression(expression)) return variableInitializer(expression);

  const owner = variableInitializer(expression.getExpression());
  const object = owner ? unwrapExpression(owner) : undefined;
  if (!object || !Node.isObjectLiteralExpression(object)) return undefined;

  return object
    .getProperty(expression.getName())
    ?.asKind(ts.SyntaxKind.PropertyAssignment)
    ?.getInitializer();
};

const collectFromArray = (
  expression: Expression,
  into: NavigationEntry[],
  group: NavigationGroup,
  parents: (string | null)[] = [],
): void => {
  const array = unwrapExpression(expression);
  if (!Node.isArrayLiteralExpression(array)) {
    throw new Error(`Navigation: expected an array literal at ${array.getSourceFile().getFilePath()}:${array.getStartLineNumber()}`);
  }

  for (const element of array.getElements()) {
    if (Node.isSpreadElement(element)) {
      const initializer = resolveSpread(element.getExpression());
      if (!initializer) {
        throw new Error(`Navigation: cannot resolve spread "${element.getText()}" in ${element.getSourceFile().getFilePath()}`);
      }
      collectFromArray(initializer, into, group, parents);
      continue;
    }

    const item = unwrapExpression(element);
    if (!Node.isObjectLiteralExpression(item)) continue;
    const url = stringProperty(item, 'url');
    const translation = stringProperty(item, 'translation');
    if (url) into.push({ url, permission: stringProperty(item, 'permission'), translation, parents, group });
    const children = item.getProperty('items')?.asKind(ts.SyntaxKind.PropertyAssignment)?.getInitializer();
    if (children) collectFromArray(children, into, group, [...parents, translation]);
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
    if (initializer) collectFromArray(initializer, entries, group);
  }
  return entries;
};

export interface TranslationResolver {
  (key: string, lang: string): string;
}

/**
 * Resolves a key `<scope>.<nested.path>` against `<i18nDir>/<scope>/<lang>.json`, reading each file
 * once per run. Anything but a string at the end of the path throws.
 */
const createTranslationResolver = (i18nDir: string): TranslationResolver => {
  const files = new Map<string, unknown>();
  const read = (scope: string, lang: string): unknown => {
    const file = join(i18nDir, scope, `${lang}.json`);
    if (!files.has(file)) files.set(file, existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null);
    return files.get(file);
  };

  return (key, lang) => {
    const [scope, ...path] = key.split('.');
    let value: unknown = read(scope, lang);
    for (const segment of path) value = isRecord(value) ? value[segment] : undefined;
    if (path.length === 0 || typeof value !== 'string') {
      throw new Error(`Translation key "${key}" has no "${lang}" text in ${scope}/${lang}.json`);
    }
    return value;
  };
};

/** The path of a screen: its group label (when shown), its parents and its own name, in `lang`. */
const resolveScreenPath = (entry: NavigationEntry, lang: string, translate: TranslationResolver): string[] => {
  const groupLabel = NAVIGATION_GROUP_LABELS[entry.group];
  const keys = [...entry.parents, entry.translation].map((key) => {
    if (key === null) throw new Error(`Navigation item "${entry.url}" is on a path but declares no translation`);
    return key;
  });
  return [...(groupLabel ? [groupLabel] : []), ...keys].map((key) => translate(key, lang));
};

const INTRO_SLUG = 'intro';

const VIDEO_MARKER = /^<!--\s*video:\s*([a-z0-9-]+)\s*-->$/;

const NAV_MARKER = /^<!--\s*nav:\s*(.+?)\s*-->$/;

const PROCESS_MARKER = /^<!--\s*process:\s*([a-z0-9-]+)\s*-->$/;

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

const MANUAL_LINK = /^\/manual\/([^#?]+)(?:#(.+))?$/;

/** Targets of the `/manual/...` links under `nodes`, as written (unresolved), in document order. */
const collectManualLinkTargets = (nodes: MdastNode[]): string[] => {
  const urls: string[] = [];
  const visit = (node: MdastLink): void => {
    if (node.type === 'link' && node.url && MANUAL_LINK.test(node.url)) urls.push(node.url);
    node.children?.forEach(visit);
  };
  nodes.forEach(visit);
  return [...new Set(urls)];
};

/** Names of a `nav:` marker, one per comma-separated translation key; a failure names the chapter. */
const resolveMarkerPath = (
  marker: MdastNode,
  lang: string,
  displayPath: string,
  translate: TranslationResolver,
): string[] =>
  NAV_MARKER.exec(marker.value ?? '')![1]
    .split(',')
    .map((key) => key.trim())
    .map((key) => {
      if (key === '') throw new Error(`Manual chapter ${displayPath} has an empty key in a nav marker`);
      try {
        return translate(key, lang);
      } catch (error) {
        throw new Error(`Manual chapter ${displayPath}: ${error instanceof Error ? error.message : String(error)}`);
      }
    });

/** `<label>: **A > B > C**`, an mdast paragraph so it is sanitised and indexed like any other text. */
const pathParagraph = (names: string[], lang: string, translate: TranslationResolver): MdastNode => ({
  type: 'paragraph',
  children: [
    { type: 'text', value: `${translate('manual.chapter.NavigationPath', lang)}: ` },
    { type: 'strong', children: [{ type: 'text', value: names.join(' > ') }] },
  ],
});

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
  /** Null for general chapters. */
  boundedContext: string | null;
  lang: string;
  tour?: ManualTourDraft;
  actions?: ManualAction[];
}

interface VideoLocations {
  /** Holds `<bc>/manual/media/<slug>.mp4`, where `manual:record` writes the MP4 files. */
  boundedContextsDir: string;
  /** Holds `media/<slug>.mp4` of the general chapters. */
  generalDir: string;
  publicManualDir: string;
}

/** The `general` namespace of the videos: their folder in `publicManualDir` and the scope the recorder reports. */
export const GENERAL_VIDEO_FOLDER = 'general';

const compileChapter = async (
  source: ChapterSource,
  permission: string | null,
  displayPath: string,
  locations: VideoLocations,
  screenPath: string[],
  translate: TranslationResolver,
): Promise<{
  sections: ManualSection[];
  entry: ManualIndexEntry;
  videoSlugs: string[];
  processIds: string[];
  /** Section id -> its `/manual/...` link targets as written, resolved once every chapter of the language exists. */
  linkTargets: Map<string, string[]>;
}> => {
  const { content } = matter(readFileSync(source.file, 'utf8'));
  const tree = markdownParser.parse(content) as unknown as MdastNode;
  const videoSlugs: string[] = [];
  const processIds: string[] = [];
  const body = (tree.children?.filter((node) => node.type !== 'yaml') ?? []).map((node) => {
    const processId = node.type === 'html' ? PROCESS_MARKER.exec(node.value ?? '')?.[1] : undefined;
    if (processId) processIds.push(processId);
    const slug = node.type === 'html' ? VIDEO_MARKER.exec(node.value ?? '')?.[1] : undefined;
    if (!slug) return node;

    const mp4 = source.boundedContext
      ? join(locations.boundedContextsDir, source.boundedContext, 'manual', 'media', `${slug}.mp4`)
      : join(locations.generalDir, GENERAL_MEDIA_DIR, `${slug}.mp4`);
    if (!existsSync(mp4)) {
      const missing = source.boundedContext
        ? `${source.boundedContext}/manual/media/${slug}.mp4; run pnpm manual:record ${source.boundedContext}`
        : `docs/manual/media/${slug}.mp4; run pnpm manual:record --general`;
      throw new Error(`Manual chapter ${displayPath} declares video "${slug}" but ${missing} does not exist`);
    }
    const publicFolder = source.boundedContext ?? GENERAL_VIDEO_FOLDER;
    const publicDir = join(locations.publicManualDir, publicFolder);
    mkdirSync(publicDir, { recursive: true });
    copyFileSync(mp4, join(publicDir, `${slug}.mp4`));
    videoSlugs.push(slug);
    const src = `/manual/${publicFolder}/${slug}.mp4`;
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
  // A screen chapter always opens with its path, so it always has an introduction.
  const introNodes = source.route ? [pathParagraph(screenPath, source.lang, translate), ...intro] : intro;
  if (introNodes.length > 0) groups.unshift({ title: chapterTitle, slug: INTRO_SLUG, nodes: introNodes });

  const actions = (source.actions ?? []).filter((action) => action.route === source.route);
  const sections: ManualSection[] = [];
  const linkTargets = new Map<string, string[]>();
  for (const group of groups) {
    const markers = group.nodes.filter((node) => node.type === 'html' && NAV_MARKER.test(node.value ?? ''));
    if (markers.length > 1) {
      throw new Error(`Manual chapter ${displayPath} section "${group.title}" has more than one nav marker`);
    }
    const navPath = markers.length === 0 ? screenPath : [...screenPath, ...resolveMarkerPath(markers[0], source.lang, displayPath, translate)];
    const nodes = group.nodes.map((node) => (node === markers[0] ? pathParagraph(navPath, source.lang, translate) : node));
    const { html, text } = await renderSection(nodes);
    linkTargets.set(`${source.id}.${group.slug}`, collectManualLinkTargets(group.nodes));
    sections.push({
      id: `${source.id}.${group.slug}`,
      chapterId: source.id,
      route: source.route,
      permission,
      actions,
      links: [],
      navPath,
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
      tour: source.tour ? { ...source.tour, title: chapterTitle } : null,
      actions,
    },
    videoSlugs,
    processIds,
    linkTargets,
  };
};

const resolveLinks = (
  sections: ManualSection[],
  chapterIds: Set<string>,
  linkTargets: Map<string, { file: string; urls: string[] }>,
): void => {
  const sectionChapter = new Map(sections.map((section) => [section.id, section.chapterId]));
  const ownerOf = (chapterId: string): string => chapterId.split('.')[0];
  const owners = new Set([...chapterIds].map(ownerOf));
  for (const section of sections) {
    const declared = linkTargets.get(section.id);
    for (const url of declared?.urls ?? []) {
      const [, chapterId, sectionId] = MANUAL_LINK.exec(url)!;
      // A package chapter may link to an optional package this project did not install: its
      // author cannot know the install, so only a link into a present bounded context is checked.
      if (!owners.has(ownerOf(chapterId))) continue;
      const exists = sectionId
        ? sectionChapter.get(sectionId) === chapterId
        : chapterIds.has(chapterId);
      if (!exists) throw new Error(`Manual chapter ${declared!.file} links to ${url}, which does not exist`);
      section.links.push(sectionId ? { sectionId } : { chapterId });
    }
  }
};

/** Folder of a manual root (`generalDir` or `<bc>/manual`) that holds the recorded videos; it is not a language. */
export const GENERAL_MEDIA_DIR = 'media';

const listDirectories = (directory: string): string[] =>
  existsSync(directory)
    ? readdirSync(directory, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort()
    : [];

const listLanguages = (manualDir: string): string[] =>
  listDirectories(manualDir).filter((name) => name !== GENERAL_MEDIA_DIR);

const TOUR_STEP_FIELDS = ['target', 'title', 'text'] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Reads and validates one tour file; every failure names the file (and the step, when it is one).
 * A general tour (`chapterId` null) declares `screen`, targets bare roles and takes the id
 * `general.<screen>`; a bounded-context tour keeps the full `data-tour` value and the chapter id.
 */
const readTour = (file: string, chapterId: string | null, displayName: string): ManualTourDraft => {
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

  const allowedKeys = chapterId === null ? ['screen', 'steps'] : ['steps'];
  const unknownKey = Object.keys(document).find((key) => !allowedKeys.includes(key));
  if (unknownKey === 'screen') return fail('"screen" is only for general tours under docs/manual');
  if (unknownKey) return fail(`unknown top-level key "${unknownKey}"; only ${allowedKeys.map((key) => `"${key}"`).join(' and ')} allowed`);

  let screen: ManualTourScreen | null = null;
  if (chapterId === null) {
    if (!(TOUR_SCREENS as readonly unknown[]).includes(document.screen)) {
      return fail(`"screen" must be one of ${TOUR_SCREENS.join(', ')} (got ${JSON.stringify(document.screen) ?? 'nothing'})`);
    }
    screen = document.screen as ManualTourScreen;
  }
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
    const target = String(raw.target).trim();
    if (chapterId === null && !(TOUR_ROLES as readonly string[]).includes(target)) {
      return fail(`${label} targets "${target}", which is not one of ${TOUR_ROLES.join(', ')}`);
    }
    return { target, title: String(raw.title).trim(), text: String(raw.text).trim() };
  });

  return { id: chapterId ?? `general.${screen}`, screen, steps };
};

const ACTION_FIELDS = ['id', 'route', 'kind', 'tourId', 'label'] as const;
const ACTION_KINDS: readonly string[] = ['open', 'create'];

/** Property types the assistant can fill; `password` and `encrypted` are never among them. */
const PREFILL_TYPES: readonly string[] = ['enum', 'boolean'];

/**
 * The module YAML behind `route` (`/<bc>/<module>` is `blueprint/<bc>/<module>.module.yaml`); `null`
 * for a route with no such file, such as a screen built by hand.
 */
const readModuleDefinition = (boundedContextsDir: string, route: string): Record<string, unknown> | null => {
  const [boundedContext, moduleName] = route.split('/').filter(Boolean);
  if (!boundedContext || !moduleName) return null;
  const moduleFile = join(boundedContextsDir, boundedContext, `${moduleName}.module.yaml`);
  if (!existsSync(moduleFile)) return null;
  const definition: unknown = parseYaml(readFileSync(moduleFile, 'utf8'));
  return isRecord(definition) ? definition : null;
};

/**
 * Where the creation form of the module opens: `dialog` only when `front.detailMode` says so, and
 * `view` otherwise, the default the CLI generates (`DETAIL_MODE.VIEW`); the compile infers nothing
 * from the frontend router.
 */
const computeDetailMode = (definition: Record<string, unknown>): ManualDetailMode =>
  isRecord(definition.front) && definition.front.detailMode === 'dialog' ? 'dialog' : 'view';

/**
 * The fields the assistant may fill in the creation form of `route` (`/<bc>/<module>`), read from
 * `blueprint/<bc>/<module>.module.yaml`: the `enum` and `boolean` properties, in declaration order, of a
 * module that declares `hasAssistant: true`, minus the read-only ones and those that declare
 * `hasAssistant: false`. An enum lists its `enumOptions` and a boolean `['true', 'false']`; an enum
 * with no options is skipped, because there is nothing to choose from. The model gets the options
 * here because no form is open yet when it proposes the action. Empty for a route with no module
 * YAML. The flags are compared strictly: the CLI validates them as literal booleans when it loads
 * the module.
 */
const computePrefill = (definition: Record<string, unknown> | null): ManualPrefillField[] => {
  if (!definition || definition.hasAssistant !== true) return [];
  const properties = Array.isArray(definition.aggregateProperties) ? definition.aggregateProperties : [];

  return properties
    .filter(isRecord)
    .filter(
      (property) =>
        typeof property.type === 'string' &&
        PREFILL_TYPES.includes(property.type) &&
        property.readOnly !== true &&
        property.hasAssistant !== false,
    )
    .flatMap((property): ManualPrefillField[] => {
      if (property.type === 'boolean') return [{ field: String(property.name), options: ['true', 'false'] }];
      const options = Array.isArray(property.enumOptions) ? property.enumOptions.map(String) : [];
      return options.length > 0 ? [{ field: String(property.name), options }] : [];
    });
};

/**
 * Reads and validates `blueprint/<bc>/actions.yaml` and resolves it per language. `toursByLang`
 * holds the tour ids each language of the bounded context compiled; `langs` are the languages the
 * bounded context has a manual in, each of which needs a label.
 */
const readActions = (
  file: string,
  displayName: string,
  boundedContextsDir: string,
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
    const definition = raw.kind === 'create' ? readModuleDefinition(boundedContextsDir, route) : null;
    const prefill = computePrefill(definition);
    const detailMode = definition ? computeDetailMode(definition) : undefined;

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
        prefill: prefill.map((entry) => ({ field: entry.field, options: [...entry.options] })),
        ...(detailMode ? { detailMode } : {}),
      });
    }
  });

  return byLang;
};

const listMarkdown = (directory: string): string[] =>
  existsSync(directory)
    ? readdirSync(directory).filter((name) => name.endsWith('.md')).sort()
    : [];

/**
 * Ids of every tour one language declares, read from the tour files alone (no chapter, no video),
 * with the same id rule the compile applies: `general.<screen>` and `<bc>.<chapter>`.
 */
export const collectTourIds = (roots: Pick<ManualCompileRoots, 'boundedContextsDir' | 'generalDir'>, lang: string): string[] => {
  const tourFiles = (langDir: string): string[] => {
    const toursDir = join(langDir, 'tours');
    return existsSync(toursDir)
      ? readdirSync(toursDir).filter((name) => name.endsWith('.yaml')).sort().map((name) => join(toursDir, name))
      : [];
  };
  const general = tourFiles(join(roots.generalDir, lang)).map((file) => readTour(file, null, file).id);
  const boundedContexts = listDirectories(roots.boundedContextsDir).flatMap((bc) =>
    tourFiles(join(roots.boundedContextsDir, bc, 'manual', lang)).map((file) => `${bc}.${basename(file, '.yaml')}`),
  );
  return [...general, ...boundedContexts];
};

export const compileManual = async (roots: ManualCompileRoots): Promise<CompiledManual> => {
  const navigation = readNavigationTree(roots.navigationFile);
  const translate = createTranslationResolver(roots.i18nDir);
  const root = dirname(roots.boundedContextsDir);
  const displayPath = (file: string): string => relative(root, file);

  const generalSources = new Map<string, ChapterSource[]>();
  for (const lang of listLanguages(roots.generalDir)) {
    const langDir = join(roots.generalDir, lang);
    const chapterNames = listMarkdown(langDir);
    const toursDir = join(langDir, 'tours');
    const tours = new Map<string, ManualTourDraft>();
    const fileByScreen = new Map<string, string>();
    if (existsSync(toursDir)) {
      for (const name of readdirSync(toursDir).filter((entry) => entry.endsWith('.yaml')).sort()) {
        const baseName = basename(name, '.yaml');
        const file = join(toursDir, name);
        if (!chapterNames.includes(`${baseName}.md`)) {
          throw new Error(`Tour file ${displayPath(file)} has no general chapter docs/manual/${lang}/${baseName}.md`);
        }
        const tour = readTour(file, null, displayPath(file));
        const first = fileByScreen.get(tour.id);
        if (first) {
          throw new Error(`Tour file ${displayPath(file)} declares screen "${tour.screen}", already declared by ${first}`);
        }
        fileByScreen.set(tour.id, displayPath(file));
        tours.set(baseName, tour);
      }
    }
    generalSources.set(
      lang,
      chapterNames.map((name) => {
        const baseName = basename(name, '.md');
        return { id: `general.${baseName}`, file: join(langDir, name), route: null, baseName, boundedContext: null, lang, tour: tours.get(baseName) };
      }),
    );
  }

  const boundedContextSources = new Map<string, ChapterSource[]>();
  // The ask handler keys the offered actions by id across every section it sends.
  const actionOwners = new Map<string, string>();
  for (const bc of listDirectories(roots.boundedContextsDir)) {
    const manualDir = join(roots.boundedContextsDir, bc, 'manual');
    const bcSources: ChapterSource[] = [];
    for (const lang of listLanguages(manualDir)) {
      const langDir = join(manualDir, lang);
      const chapterNames = listMarkdown(langDir);
      const toursDir = join(langDir, 'tours');
      const tours = new Map<string, ManualTourDraft>();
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

    const actionsFile = join(roots.boundedContextsDir, bc, 'actions.yaml');
    if (existsSync(actionsFile)) {
      const langs = [...new Set(bcSources.map((source) => source.lang))];
      const toursByLang = new Map(
        langs.map((lang) => [
          lang,
          new Set(
            [...(generalSources.get(lang) ?? []), ...bcSources.filter((source) => source.lang === lang)]
              .filter((source) => source.tour)
              .map((source) => source.tour!.id),
          ),
        ]),
      );
      const declared = readActions(
        actionsFile,
        displayPath(actionsFile),
        roots.boundedContextsDir,
        navigation,
        langs,
        toursByLang,
      );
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

  // `<bc>/<lang>` (`general/<lang>` for general chapters) -> slugs its chapters declare with a marker.
  const declaredVideos = new Map<string, Set<string>>();
  // `<bc>/<lang>` -> process markers found there, each with the chapter that carries it.
  const declaredProcesses = new Map<string, { id: string; chapter: string }[]>();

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
    const linkTargets = new Map<string, { file: string; urls: string[] }>();
    for (const source of ordered) {
      const screen = source.route ? navigation.find((entry) => entry.url === source.route) : undefined;
      const permission = screen?.permission ?? null;
      const screenPath = screen ? resolveScreenPath(screen, lang, translate) : [];
      const locations = {
        boundedContextsDir: roots.boundedContextsDir,
        generalDir: roots.generalDir,
        publicManualDir: roots.publicManualDir,
      };
      const chapter = await compileChapter(source, permission, displayPath(source.file), locations, screenPath, translate);
      sections.push(...chapter.sections);
      index.push(chapter.entry);
      for (const [sectionId, urls] of chapter.linkTargets) {
        linkTargets.set(sectionId, { file: displayPath(source.file), urls });
      }
      const key = `${source.boundedContext ?? GENERAL_VIDEO_FOLDER}/${lang}`;
      declaredVideos.set(key, new Set([...(declaredVideos.get(key) ?? []), ...chapter.videoSlugs]));
      if (source.boundedContext) {
        const chapterName = displayPath(source.file);
        declaredProcesses.set(key, [
          ...(declaredProcesses.get(key) ?? []),
          ...chapter.processIds.map((id) => ({ id, chapter: chapterName })),
        ]);
      }
    }
    resolveLinks(sections, new Set(index.map((entry) => entry.id)), linkTargets);
    compiled[lang] = { sections, index };
  }

  assertEveryStepsFileHasMarker(roots, declaredVideos, displayPath);
  assertProcessCoverage(roots, declaredProcesses);
  return compiled;
};

/** Every `active` process has exactly one marker per language; a marker names an `active` process of its catalog. */
const assertProcessCoverage = (
  roots: ManualCompileRoots,
  declaredProcesses: Map<string, { id: string; chapter: string }[]>,
): void => {
  const warn = roots.warn ?? ((message: string) => console.warn(message));
  for (const bc of listDirectories(roots.boundedContextsDir)) {
    const processesFile = join(roots.boundedContextsDir, bc, 'processes.yaml');
    const processes = existsSync(processesFile) ? parseProcesses(readFileSync(processesFile, 'utf8')) : [];
    const active = processes.filter((process) => process.status === 'active');
    const languages = listLanguages(join(roots.boundedContextsDir, bc, 'manual'));

    if (languages.length === 0) {
      if (active.length > 0) {
        warn(`Bounded context "${bc}" has no manual; processes with no section: ${active.map((process) => `${bc}.${process.id}`).join(', ')}`);
      }
      continue;
    }

    for (const lang of languages) {
      const markers = declaredProcesses.get(`${bc}/${lang}`) ?? [];
      for (const { id, chapter } of markers) {
        const process = processes.find((candidate) => candidate.id === id);
        if (process?.status !== 'active') {
          const reason = process ? `is ${process.status}, not active` : 'is not in the catalog';
          throw new Error(`Manual chapter ${chapter} has a marker <!-- process: ${id} --> for ${bc}.${id}, which ${reason}`);
        }
      }
      for (const process of active) {
        const count = markers.filter((marker) => marker.id === process.id).length;
        if (count === 0) {
          throw new Error(`Process ${bc}.${process.id} is active but has no marker <!-- process: ${process.id} --> in "${lang}"`);
        }
        if (count > 1) {
          throw new Error(`Process ${bc}.${process.id} has its marker more than once in "${lang}"`);
        }
      }
    }
  }
};

const assertEveryStepsFileHasMarker = (
  roots: ManualCompileRoots,
  declaredVideos: Map<string, Set<string>>,
  displayPath: (file: string) => string,
): void => {
  const stepsDirs: { owner: string; lang: string; videosDir: string }[] = [];
  for (const lang of listLanguages(roots.generalDir)) {
    stepsDirs.push({ owner: GENERAL_VIDEO_FOLDER, lang, videosDir: join(roots.generalDir, lang, 'videos') });
  }
  for (const bc of listDirectories(roots.boundedContextsDir)) {
    const manualDir = join(roots.boundedContextsDir, bc, 'manual');
    for (const lang of listLanguages(manualDir)) {
      stepsDirs.push({ owner: bc, lang, videosDir: join(manualDir, lang, 'videos') });
    }
  }

  for (const { owner, lang, videosDir } of stepsDirs) {
    if (!existsSync(videosDir)) continue;
    for (const name of readdirSync(videosDir).filter((entry) => entry.endsWith('.yaml')).sort()) {
      const slug = basename(name, '.yaml');
      if (!declaredVideos.get(`${owner}/${lang}`)?.has(slug)) {
        const scope = owner === GENERAL_VIDEO_FOLDER ? 'general' : owner;
        throw new Error(
          `Steps file ${displayPath(join(videosDir, name))} has no marker <!-- video: ${slug} --> in any ${scope} chapter in "${lang}"`,
        );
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
    boundedContextsDir: join(repoRoot, 'blueprint'),
    generalDir: join(repoRoot, 'docs/manual'),
    navigationFile: join(repoRoot, 'frontend/src/app/domains/admin/navigation-data.ts'),
    i18nDir: join(repoRoot, 'frontend/public/i18n'),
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
