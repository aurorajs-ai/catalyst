import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { collectTourIds, compileManual, writeManual, type ManualCompileRoots } from './compile';

const NAVIGATION_DATA = `
import { alphaNavigation } from './apps/alpha';
import { betaNavigation } from './apps/beta';

export const navigationData = () => ({
  projects: [
    { title: 'Dashboard', translation: 'navigation.Dashboard', url: '/dashboard', permission: 'dashboard.layout.access' },
    ...betaNavigation,
  ],
  navMain: [...alphaNavigation],
  navSecondary: [],
  packages: [],
});
`;

const ALPHA_NAVIGATION = `
export const alphaNavigation = [
  {
    title: 'Alpha',
    translation: 'navigation.Alpha',
    url: '/alpha',
    permission: 'alpha.access',
    items: [
      { title: 'Widgets', translation: 'navigation.Widgets', url: '/alpha/widget', permission: 'alpha.widget.access' },
      { title: 'Gadgets', translation: 'navigation.Gadgets', url: '/alpha/gadget', permission: 'alpha.gadget.access' },
    ],
  },
];
`;

const BETA_NAVIGATION = `
export const betaNavigation = [
  { title: 'Beta', translation: 'navigation.Beta', url: '/beta/thing', permission: 'beta.thing.access' },
];
`;

const I18N_NAMES = {
  es: {
    navigation: {
      Projects: 'Proyectos', Platform: 'Plataforma', Dashboard: 'Panel', Alpha: 'Alfa', Widgets: 'Artilugios',
      Gadgets: 'Cacharros', Beta: 'Beta',
    },
    manual: { chapter: { NavigationPath: 'Dónde está' } },
    alpha: { widget: { Settings: 'Ajustes' }, Orphan: 'Huérfano' },
  },
  en: {
    navigation: {
      Projects: 'Projects', Platform: 'Platform', Dashboard: 'Dashboard', Alpha: 'Alpha', Widgets: 'Widgets',
      Gadgets: 'Gadgets', Beta: 'Beta',
    },
    manual: { chapter: { NavigationPath: 'Where to find it' } },
    alpha: { widget: { Settings: 'Settings' }, Orphan: 'Orphan' },
  },
};

describe('compileManual', () => {
  let root: string;
  let roots: ManualCompileRoots;

  const write = (relativePath: string, content: string): void => {
    const absolute = join(root, relativePath);
    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, content);
  };

  const chapter = (route: string | null, body: string): string =>
    `---\n${route ? `route: ${route}\n` : ''}---\n${body}`;

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'manual-compile-'));
    write('frontend/navigation-data.ts', NAVIGATION_DATA);
    write('frontend/apps/alpha/index.ts', "export * from './alpha.navigation';\n");
    write('frontend/apps/alpha/alpha.navigation.ts', ALPHA_NAVIGATION);
    write('frontend/apps/beta.ts', BETA_NAVIGATION);
    for (const [lang, names] of Object.entries(I18N_NAMES)) {
      write(`frontend/public/i18n/navigation/${lang}.json`, JSON.stringify(names.navigation));
      write(`frontend/public/i18n/manual/${lang}.json`, JSON.stringify(names.manual));
      write(`frontend/public/i18n/alpha/${lang}.json`, JSON.stringify(names.alpha));
    }
    roots = {
      boundedContextsDir: join(root, 'blueprint'),
      generalDir: join(root, 'docs/manual'),
      navigationFile: join(root, 'frontend/navigation-data.ts'),
      i18nDir: join(root, 'frontend/public/i18n'),
      publicManualDir: join(root, 'frontend/public/manual'),
    };
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('creates one section per H2 with stable ids across two runs', async () => {
    write(
      'blueprint/alpha/manual/es/widget.md',
      chapter('/alpha/widget', '# Widgets\n\nIntro text.\n\n## Create a widget\n\nA\n\n## Delete a widget\n\nB\n'),
    );

    const first = (await compileManual(roots)).es.sections;
    const second = (await compileManual(roots)).es.sections;

    const ids = first.map((section) => section.id);
    assert.deepEqual(ids, [
      'alpha.widget.intro',
      'alpha.widget.create-a-widget',
      'alpha.widget.delete-a-widget',
    ]);
    assert.deepEqual(second.map((section) => section.id), ids);
    assert.equal(first[1].chapterId, 'alpha.widget');
    assert.equal(first[1].title, 'Create a widget');
    assert.match(first[1].html, /<p>A<\/p>/);
    assert.equal(first[1].text, 'A');
  });

  it('reserves the intro id for the text before the first H2', async () => {
    write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Intro\n\nA\n'));

    const { sections } = (await compileManual(roots)).es;

    assert.deepEqual(sections.map((section) => section.id), ['alpha.widget.intro', 'alpha.widget.intro-2']);
  });

  it('reads the entries of a spread that names a property of an imported object', async () => {
    write(
      'frontend/navigation-data.ts',
      `import { projectNavigation } from './project.composition';

export const navigationData = () => ({
  projects: [...projectNavigation.projects],
  navMain: [...projectNavigation.navMain] satisfies unknown[],
  navSecondary: [...projectNavigation.navSecondary],
  packages: [...projectNavigation.packages],
});
`,
    );
    write(
      'frontend/project.composition.ts',
      `export const projectNavigation = {
  projects: [],
  navMain: [{ title: 'Gadgets', translation: 'navigation.Gadgets', url: '/alpha/gadget', permission: 'alpha.gadget.access' }],
  navSecondary: [],
  packages: [],
};
`,
    );
    write('blueprint/alpha/manual/es/gadget.md', chapter('/alpha/gadget', '# Gadgets\n\n## Use\n\nText\n'));

    const { sections } = (await compileManual(roots)).es;

    assert.equal(sections.find((section) => section.chapterId === 'alpha.gadget')?.permission, 'alpha.gadget.access');
  });

  it('carries the route and reads the permission from the navigation tree', async () => {
    write('blueprint/alpha/manual/es/gadget.md', chapter('/alpha/gadget', '# Gadgets\n\n## Use\n\nText\n'));
    write('blueprint/beta/manual/es/thing.md', chapter('/beta/thing', '# Thing\n\n## Use\n\nText\n'));

    const { sections } = (await compileManual(roots)).es;

    const gadget = sections.find((section) => section.chapterId === 'alpha.gadget');
    const thing = sections.find((section) => section.chapterId === 'beta.thing');
    assert.equal(gadget?.route, '/alpha/gadget');
    assert.equal(gadget?.permission, 'alpha.gadget.access');
    assert.equal(thing?.route, '/beta/thing');
    assert.equal(thing?.permission, 'beta.thing.access');
  });

  it('fails naming the file when a bounded-context chapter has no route', async () => {
    write('blueprint/alpha/manual/es/widget.md', chapter(null, '# Widgets\n\n## Use\n\nText\n'));

    await assert.rejects(compileManual(roots), /alpha[/\\]manual[/\\]es[/\\]widget\.md/);
  });

  it('fails naming file and route when the route is outside the navigation tree', async () => {
    write('blueprint/alpha/manual/es/ghost.md', chapter('/alpha/ghost', '# Ghost\n\n## Use\n\nText\n'));

    await assert.rejects(
      compileManual(roots),
      (error: Error) => /ghost\.md/.test(error.message) && error.message.includes('/alpha/ghost'),
    );
  });

  it('removes script elements and on* attributes', async () => {
    write(
      'blueprint/alpha/manual/es/widget.md',
      chapter(
        '/alpha/widget',
        '# W\n\n## Unsafe\n\n<script>alert(1)</script>\n\n<p onclick="alert(2)">Click</p>\n\n<img src="x.png" onerror="alert(3)">\n',
      ),
    );

    const html = (await compileManual(roots)).es.sections.at(-1)!.html;

    assert.doesNotMatch(html, /<script/i);
    assert.doesNotMatch(html, /alert\(1\)/);
    assert.doesNotMatch(html, /onclick/i);
    assert.doesNotMatch(html, /onerror/i);
    assert.match(html, /Click/);
  });

  it('keeps video with autoplay, muted, loop, playsinline and src', async () => {
    write(
      'blueprint/alpha/manual/es/widget.md',
      chapter(
        '/alpha/widget',
        '# W\n\n## Demo\n\n<video autoplay muted loop playsinline src="/media/demo.mp4"><source src="/media/demo.webm" type="video/webm"></video>\n',
      ),
    );

    const html = (await compileManual(roots)).es.sections.at(-1)!.html;

    for (const attribute of ['autoplay', 'muted', 'loop', 'playsinline', 'src="/media/demo.mp4"']) {
      assert.ok(html.includes(attribute), `missing ${attribute} in ${html}`);
    }
    assert.match(html, /<source[^>]*src="\/media\/demo\.webm"[^>]*type="video\/webm"/);
  });

  it('lists general chapters first, then bounded-context chapters in navigation-tree order', async () => {
    // Tree order is beta (projects) before alpha (navMain); file names would give the opposite.
    write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## A\n\nx\n'));
    write('blueprint/alpha/manual/es/gadget.md', chapter('/alpha/gadget', '# Gadgets\n\n## A\n\nx\n'));
    write('blueprint/beta/manual/es/thing.md', chapter('/beta/thing', '# Thing\n\n## A\n\nx\n'));
    write('docs/manual/es/02-second.md', chapter(null, '# Second\n\n## A\n\nx\n'));
    write('docs/manual/es/01-first.md', chapter(null, '# First\n\n## A\n\nx\n'));

    const { index, sections } = (await compileManual(roots)).es;

    assert.deepEqual(
      index.map((entry) => entry.id),
      ['general.01-first', 'general.02-second', 'beta.thing', 'alpha.widget', 'alpha.gadget'],
    );
    const general = index[0];
    assert.equal(general.route, null);
    assert.equal(general.permission, null);
    assert.deepEqual(general.sectionIds, ['general.01-first.a']);
    assert.equal(sections[0].route, null);
    assert.equal(sections[0].permission, null);
    assert.equal(index[2].title, 'Thing');
    assert.equal(index[2].permission, 'beta.thing.access');
  });

  it('compiles each language into its own pair of outputs', async () => {
    write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# W\n\n## A\n\nhola\n'));
    write('blueprint/alpha/manual/en/widget.md', chapter('/alpha/widget', '# W\n\n## A\n\nhello\n'));
    const outDir = join(root, 'out');

    writeManual(await compileManual(roots), outDir);

    const es = JSON.parse(readFileSync(join(outDir, 'manual.es.json'), 'utf8'));
    const en = JSON.parse(readFileSync(join(outDir, 'manual.en.json'), 'utf8'));
    const enIndex = JSON.parse(readFileSync(join(outDir, 'manual-index.en.json'), 'utf8'));
    assert.equal(es.find((section: { title: string }) => section.title === 'A').text, 'hola');
    assert.equal(en.find((section: { title: string }) => section.title === 'A').text, 'hello');
    assert.equal(enIndex[0].id, 'alpha.widget');
  });

  describe('links', () => {
    const linked = (): void => {
      write('docs/manual/es/02-forms.md', chapter(null, '# Forms\n\n## Create\n\nx\n\n## Delete\n\ny\n'));
      write('blueprint/alpha/manual/es/gadget.md', chapter('/alpha/gadget', '# Gadgets\n\n## Use\n\nx\n'));
    };

    it('resolves an anchored link to a section id', async () => {
      linked();
      write(
        'blueprint/alpha/manual/es/widget.md',
        chapter('/alpha/widget', '# Widgets\n\n## Make\n\nSee [create](/manual/general.02-forms#general.02-forms.create).\n'),
      );

      const { sections } = (await compileManual(roots)).es;

      assert.deepEqual(sections.find((s) => s.id === 'alpha.widget.make')?.links, [
        { sectionId: 'general.02-forms.create' },
      ]);
    });

    it('resolves a link without anchor to a chapter id', async () => {
      linked();
      write(
        'blueprint/alpha/manual/es/widget.md',
        chapter('/alpha/widget', '# Widgets\n\n## Make\n\nSee [forms](/manual/general.02-forms).\n'),
      );

      const { sections } = (await compileManual(roots)).es;

      assert.deepEqual(sections.find((s) => s.id === 'alpha.widget.make')?.links, [
        { chapterId: 'general.02-forms' },
      ]);
    });

    it('keeps document order, drops repeats and ignores non-manual links', async () => {
      linked();
      write(
        'blueprint/alpha/manual/es/widget.md',
        chapter(
          '/alpha/widget',
          '# Widgets\n\n## Make\n\n[g](/manual/alpha.gadget) [e](https://example.com) [f](/manual/general.02-forms) [g2](/manual/alpha.gadget) [a](/alpha/gadget)\n',
        ),
      );

      const { sections } = (await compileManual(roots)).es;

      assert.deepEqual(sections.find((s) => s.id === 'alpha.widget.make')?.links, [
        { chapterId: 'alpha.gadget' },
        { chapterId: 'general.02-forms' },
      ]);
    });

    it('gives a section with no links an empty list', async () => {
      linked();

      const { sections } = (await compileManual(roots)).es;

      assert.deepEqual(sections.find((s) => s.id === 'alpha.gadget.use')?.links, []);
    });

    it('resolves links against the chapters of the same language', async () => {
      write('docs/manual/es/02-forms.md', chapter(null, '# Forms\n\n## A\n\nx\n'));
      write('docs/manual/en/02-forms.md', chapter(null, '# Forms\n\n## A\n\nx\n'));
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# W\n\n## A\n\n[f](/manual/general.02-forms)\n'));
      write('blueprint/alpha/manual/en/widget.md', chapter('/alpha/widget', '# W\n\n## A\n\n[g](/manual/alpha.gadget)\n'));

      await assert.rejects(compileManual(roots), /widget\.md.*\/manual\/alpha\.gadget/);
    });

    it('fails naming file and link when the chapter does not exist', async () => {
      linked();
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# W\n\n## A\n\n[x](/manual/general.09-nope)\n'));

      await assert.rejects(compileManual(roots), /widget\.md.*\/manual\/general\.09-nope/);
    });

    it('fails naming file and link when the anchored section does not exist', async () => {
      linked();
      write(
        'blueprint/alpha/manual/es/widget.md',
        chapter('/alpha/widget', '# W\n\n## A\n\n[x](/manual/general.02-forms#general.02-forms.nope)\n'),
      );

      await assert.rejects(compileManual(roots), /widget\.md.*general\.02-forms#general\.02-forms\.nope/);
    });

    it('skips a link to a bounded context with no chapter in the language, as a package not installed', async () => {
      linked();
      write(
        'blueprint/alpha/manual/es/widget.md',
        chapter('/alpha/widget', '# W\n\n## A\n\n[d](/manual/beta.board#beta.board.add) [g](/manual/alpha.gadget)\n'),
      );

      const { sections } = (await compileManual(roots)).es;

      assert.deepEqual(sections.find((s) => s.id === 'alpha.widget.a')?.links, [{ chapterId: 'alpha.gadget' }]);
    });

    it('still fails on a missing chapter of a bounded context that has chapters in the language', async () => {
      linked();
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# W\n\n## A\n\n[x](/manual/alpha.nope)\n'));

      await assert.rejects(compileManual(roots), /widget\.md.*\/manual\/alpha\.nope/);
    });
  });

  describe('video markers', () => {
    const chapterWithMarker = (slug: string): string =>
      chapter('/alpha/widget', `# Widgets\n\n## Create\n\nText\n\n<!-- video: ${slug} -->\n`);

    it('replaces the marker with a silent looping video and copies the MP4 to the public folder', async () => {
      write('blueprint/alpha/manual/es/widget.md', chapterWithMarker('create-widget'));
      write('blueprint/alpha/manual/media/create-widget.mp4', 'mp4-bytes');

      const html = (await compileManual(roots)).es.sections.at(-1)!.html;

      assert.match(html, /<video[^>]*src="\/manual\/alpha\/create-widget\.mp4"/);
      for (const attribute of ['autoplay', 'muted', 'loop', 'playsinline']) {
        assert.ok(html.includes(attribute), `missing ${attribute} in ${html}`);
      }
      assert.doesNotMatch(html, /video:/);
      assert.equal(
        readFileSync(join(root, 'frontend/public/manual/alpha/create-widget.mp4'), 'utf8'),
        'mp4-bytes',
      );
    });

    it('fails naming the chapter and the slug when the MP4 does not exist', async () => {
      write('blueprint/alpha/manual/es/widget.md', chapterWithMarker('create-widget'));

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /alpha[/\\]manual[/\\]es[/\\]widget\.md/.test(error.message) && error.message.includes('create-widget'),
      );
    });

    it('fails naming the steps file when no chapter of its language has the marker', async () => {
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
      write('blueprint/alpha/manual/es/videos/orphan.yaml', 'route: /alpha/widget\n');

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /videos[/\\]orphan\.yaml/.test(error.message) && error.message.includes('orphan'),
      );
    });

    it('accepts a steps file whose marker sits in another chapter of the same language', async () => {
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
      write('blueprint/alpha/manual/es/gadget.md', chapter('/alpha/gadget', '# Gadgets\n\n## Use\n\n<!-- video: demo -->\n'));
      write('blueprint/alpha/manual/es/videos/demo.yaml', 'route: /alpha/gadget\n');
      write('blueprint/alpha/manual/media/demo.mp4', 'x');

      await compileManual(roots);

      assert.ok(existsSync(join(root, 'frontend/public/manual/alpha/demo.mp4')));
    });
  });

  describe('process markers', () => {
    const processEntry = (id: string, status: string): string =>
      `  - id: ${id}\n    goal: Goal of ${id}\n    steps:\n      - screen: alpha.widget\n    rules: []\n    status: ${status}\n`;
    const catalog = (...entries: string[]): string => `processes:\n${entries.join('')}`;
    const withMarkers = (...ids: string[]): string =>
      chapter(
        '/alpha/widget',
        `# Widgets\n\n${ids.map((id) => `## Flow ${id}\n\n<!-- process: ${id} -->\n\nText\n`).join('\n')}`,
      );

    it('accepts one marker per active process and per language, and leaves it out of the html', async () => {
      write('blueprint/alpha/processes.yaml', catalog(processEntry('make-widget', 'active')));
      write('blueprint/alpha/manual/es/widget.md', withMarkers('make-widget'));
      write('blueprint/alpha/manual/en/widget.md', withMarkers('make-widget'));

      const compiled = await compileManual(roots);

      assert.doesNotMatch(compiled.es.sections.map((section) => section.html).join(''), /process:/);
    });

    it('does not read the media folder of a bounded context as a language', async () => {
      write('blueprint/alpha/processes.yaml', catalog(processEntry('make-widget', 'active')));
      write('blueprint/alpha/manual/es/widget.md', withMarkers('make-widget'));
      write('blueprint/alpha/manual/en/widget.md', withMarkers('make-widget'));
      write('blueprint/alpha/manual/media/demo.mp4', 'mp4-bytes');

      assert.deepEqual(Object.keys(await compileManual(roots)).sort(), ['en', 'es']);
    });

    it('fails naming the process and the language when an active process has no marker', async () => {
      write('blueprint/alpha/processes.yaml', catalog(processEntry('make-widget', 'active')));
      write('blueprint/alpha/manual/es/widget.md', withMarkers('make-widget'));
      write('blueprint/alpha/manual/en/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Use\n\nText\n'));

      await assert.rejects(
        compileManual(roots),
        (error: Error) => error.message.includes('alpha.make-widget') && /"en"/.test(error.message),
      );
    });

    it('does not require a marker for a planned or retired process', async () => {
      write(
        'blueprint/alpha/processes.yaml',
        catalog(processEntry('later', 'planned'), processEntry('gone', 'retired')),
      );
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Use\n\nText\n'));

      await compileManual(roots);
    });

    it('fails naming the process and the language when the marker appears twice, even across chapters', async () => {
      write('blueprint/alpha/processes.yaml', catalog(processEntry('make-widget', 'active')));
      write('blueprint/alpha/manual/es/widget.md', withMarkers('make-widget'));
      write(
        'blueprint/alpha/manual/es/gadget.md',
        chapter('/alpha/gadget', '# Gadgets\n\n## Flow\n\n<!-- process: make-widget -->\n'),
      );

      await assert.rejects(
        compileManual(roots),
        (error: Error) => error.message.includes('alpha.make-widget') && /"es"/.test(error.message) && /more than once/.test(error.message),
      );
    });

    it('fails naming the chapter and the process when the marker names an unknown id', async () => {
      write('blueprint/alpha/processes.yaml', catalog(processEntry('make-widget', 'active')));
      write('blueprint/alpha/manual/es/widget.md', withMarkers('make-widget', 'ghost'));

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /widget\.md/.test(error.message) && error.message.includes('alpha.ghost'),
      );
    });

    it('fails naming the chapter and the process when the marker names a planned process', async () => {
      write(
        'blueprint/alpha/processes.yaml',
        catalog(processEntry('make-widget', 'active'), processEntry('approve-order', 'planned')),
      );
      write('blueprint/alpha/manual/es/widget.md', withMarkers('make-widget', 'approve-order'));

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /widget\.md/.test(error.message) && error.message.includes('alpha.approve-order'),
      );
    });

    it('reports without failing a bounded context with active processes and no manual folder', async () => {
      write('blueprint/alpha/processes.yaml', catalog(processEntry('make-widget', 'active')));
      const warnings: string[] = [];

      await compileManual({ ...roots, warn: (message) => warnings.push(message) });

      assert.equal(warnings.length, 1);
      assert.ok(warnings[0].includes('alpha.make-widget'));
    });

    it('does not report a bounded context without active processes or with a manual', async () => {
      write('blueprint/alpha/processes.yaml', catalog(processEntry('later', 'planned')));
      write('blueprint/beta/processes.yaml', catalog(processEntry('make-thing', 'active')));
      write(
        'blueprint/beta/manual/es/thing.md',
        chapter('/beta/thing', '# Thing\n\n## Flow\n\n<!-- process: make-thing -->\n'),
      );
      const warnings: string[] = [];

      await compileManual({ ...roots, warn: (message) => warnings.push(message) });

      assert.deepEqual(warnings, []);
    });
  });

  describe('general video markers', () => {
    const generalChapter = (slug: string): string => chapter(null, `# Lists\n\n## Create\n\nText\n\n<!-- video: ${slug} -->\n`);

    it('replaces the marker and publishes the MP4 under the general folder', async () => {
      write('docs/manual/es/02-lists.md', generalChapter('create-key'));
      write('docs/manual/media/create-key.mp4', 'mp4-bytes');

      const html = (await compileManual(roots)).es.sections[0].html;

      assert.match(html, /<video[^>]*src="\/manual\/general\/create-key\.mp4"/);
      assert.doesNotMatch(html, /video:/);
      assert.equal(readFileSync(join(root, 'frontend/public/manual/general/create-key.mp4'), 'utf8'), 'mp4-bytes');
    });

    it('does not read the media folder as a language', async () => {
      write('docs/manual/es/02-lists.md', generalChapter('create-key'));
      write('docs/manual/media/create-key.mp4', 'x');

      assert.deepEqual(Object.keys(await compileManual(roots)), ['es']);
    });

    it('fails naming the chapter and the slug when the MP4 does not exist', async () => {
      write('docs/manual/es/02-lists.md', generalChapter('create-key'));

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /02-lists\.md/.test(error.message) && error.message.includes('create-key'),
      );
    });

    it('fails naming the steps file when no general chapter of its language has the marker', async () => {
      write('docs/manual/es/02-lists.md', chapter(null, '# Lists\n\n## Create\n\nText\n'));
      write('docs/manual/es/videos/orphan.yaml', 'route: /alpha/widget\n');

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /videos[/\\]orphan\.yaml/.test(error.message) && error.message.includes('orphan'),
      );
    });

    it('does not mix the general marker with a bounded-context steps file of the same slug', async () => {
      write('docs/manual/es/02-lists.md', generalChapter('demo'));
      write('docs/manual/media/demo.mp4', 'x');
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
      write('blueprint/alpha/manual/es/videos/demo.yaml', 'route: /alpha/widget\n');

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /alpha[/\\]manual[/\\]es[/\\]videos[/\\]demo\.yaml/.test(error.message),
      );
    });
  });

  describe('guided tours', () => {
    const TOUR = [
      'steps:',
      '  - { target: alpha.widget.header, title: Header, text: The page header }',
      '  - { target: alpha.widget.new, title: New, text: Creates a widget }',
      '',
    ].join('\n');
    const tourPath = 'blueprint/alpha/manual/es/tours/widget.yaml';

    beforeEach(() => {
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
      write('blueprint/alpha/manual/es/gadget.md', chapter('/alpha/gadget', '# Gadgets\n\n## Use\n\nText\n'));
    });

    const failsNaming = async (...fragments: string[]): Promise<void> => {
      await assert.rejects(compileManual(roots), (error: Error) =>
        /tours[/\\]widget\.yaml/.test(error.message) && fragments.every((fragment) => error.message.includes(fragment)),
      );
    };

    it('attaches the tour to its chapter with the chapter id as tour id', async () => {
      write(tourPath, TOUR);

      const widget = (await compileManual(roots)).es.index.find((entry) => entry.id === 'alpha.widget');

      assert.deepEqual(widget?.tour, {
        id: 'alpha.widget',
        title: 'Widgets',
        screen: null,
        steps: [
          { target: 'alpha.widget.header', title: 'Header', text: 'The page header' },
          { target: 'alpha.widget.new', title: 'New', text: 'Creates a widget' },
        ],
      });
    });

    it('leaves tour null on a chapter with no tour file', async () => {
      write(tourPath, TOUR);

      const gadget = (await compileManual(roots)).es.index.find((entry) => entry.id === 'alpha.gadget');

      assert.equal(gadget?.tour, null);
    });

    it('writes the tour into the index output', async () => {
      write(tourPath, TOUR);
      const out = join(root, 'out');

      writeManual(await compileManual(roots), out);

      const index = JSON.parse(readFileSync(join(out, 'manual-index.es.json'), 'utf8'));
      assert.equal(index.find((entry: { id: string }) => entry.id === 'alpha.widget').tour.steps.length, 2);
    });

    it('fails naming the tour file when no chapter of the same name exists', async () => {
      write('blueprint/alpha/manual/es/tours/unknown.yaml', TOUR);

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /tours[/\\]unknown\.yaml/.test(error.message),
      );
    });

    it('fails when the chapter exists only in another language', async () => {
      write('blueprint/alpha/manual/en/tours/widget.yaml', TOUR);

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /en[/\\]tours[/\\]widget\.yaml/.test(error.message),
      );
    });

    it('fails naming file and step when a step has an unknown field', async () => {
      write(tourPath, 'steps:\n  - { target: a.b, title: T, text: X }\n  - { target: a.b, title: T, text: X, placement: top }\n');

      await failsNaming('step 2', 'placement');
    });

    it('fails naming file, step and field when a field is missing', async () => {
      write(tourPath, 'steps:\n  - { target: a.b, title: T }\n');

      await failsNaming('step 1', 'text');
    });

    it('fails naming file, step and field when a field is empty or not a string', async () => {
      write(tourPath, 'steps:\n  - { target: a.b, title: "  ", text: X }\n');
      await failsNaming('step 1', 'title');

      write(tourPath, 'steps:\n  - { target: 5, title: T, text: X }\n');
      await failsNaming('step 1', 'target');
    });

    it('fails when steps is missing, empty or not a list', async () => {
      for (const body of ['steps: []\n', 'steps: nope\n', 'title: x\n']) {
        write(tourPath, body);
        await failsNaming('steps');
      }
    });

    it('fails on a top-level key other than steps', async () => {
      write(tourPath, `${TOUR}route: /alpha/widget\n`);

      await failsNaming('route');
    });
  });

  describe('guided actions', () => {
    const ACTIONS = [
      '- id: open-widgets',
      '  route: /alpha/widget',
      '  kind: open',
      '  label: { es: Abrir widgets, en: Open widgets }',
      '- id: create-widget',
      '  route: /alpha/widget',
      '  kind: create',
      '  tourId: alpha.widget',
      '  label: { es: Crear un widget, en: Create a widget }',
      '- id: open-gadgets',
      '  route: /alpha/gadget',
      '  kind: open',
      '  label: { es: Abrir gadgets, en: Open gadgets }',
      '',
    ].join('\n');
    const actionsPath = 'blueprint/alpha/actions.yaml';
    const TOUR = 'steps:\n  - { target: alpha.widget.header, title: Header, text: The page header }\n';

    beforeEach(() => {
      for (const lang of ['es', 'en']) {
        write(`blueprint/alpha/manual/${lang}/widget.md`, chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
        write(`blueprint/alpha/manual/${lang}/gadget.md`, chapter('/alpha/gadget', '# Gadgets\n\n## Use\n\nText\n'));
        write(`blueprint/alpha/manual/${lang}/tours/widget.yaml`, TOUR);
      }
    });

    const failsNaming = async (...fragments: string[]): Promise<void> => {
      await assert.rejects(compileManual(roots), (error: Error) =>
        /actions\.yaml/.test(error.message) && fragments.every((fragment) => error.message.includes(fragment)),
      );
    };

    it('attaches to each section the declarations of its chapter route, with label and permission', async () => {
      write(actionsPath, ACTIONS);

      const compiled = await compileManual(roots);
      const widget = compiled.es.sections.find((section) => section.chapterId === 'alpha.widget');
      const gadget = compiled.en.sections.find((section) => section.chapterId === 'alpha.gadget');

      assert.deepEqual(widget?.actions, [
        {
          id: 'open-widgets',
          route: '/alpha/widget',
          kind: 'open',
          label: 'Abrir widgets',
          permission: 'alpha.widget.access',
          prefill: [],
        },
        {
          id: 'create-widget',
          route: '/alpha/widget',
          kind: 'create',
          tourId: 'alpha.widget',
          label: 'Crear un widget',
          permission: 'alpha.widget.access',
          prefill: [],
        },
      ]);
      assert.deepEqual(gadget?.actions, [
        {
          id: 'open-gadgets',
          route: '/alpha/gadget',
          kind: 'open',
          label: 'Open gadgets',
          permission: 'alpha.gadget.access',
          prefill: [],
        },
      ]);
    });

    it('carries on each index entry the actions of its route, resolved to the output language', async () => {
      write(actionsPath, ACTIONS);

      const { en } = await compileManual(roots);
      const widget = en.index.find((entry) => entry.id === 'alpha.widget');
      const gadget = en.index.find((entry) => entry.id === 'alpha.gadget');

      assert.deepEqual(
        widget?.actions.map((action) => [action.id, action.label]),
        [
          ['open-widgets', 'Open widgets'],
          ['create-widget', 'Create a widget'],
        ],
      );
      assert.deepEqual(
        gadget?.actions.map((action) => [action.id, action.label]),
        [['open-gadgets', 'Open gadgets']],
      );
    });

    it('gives an empty actions list to an index entry without declaration and to a general chapter', async () => {
      write(actionsPath, '- { id: only-widgets, route: /alpha/widget, kind: open, label: { es: X, en: X } }\n');
      write('docs/manual/es/01-start.md', '# Start\n\nText\n');

      const { es } = await compileManual(roots);

      assert.deepEqual(es.index.find((entry) => entry.id === 'alpha.gadget')?.actions, []);
      const general = es.index.find((entry) => entry.route === null);
      assert.ok(general);
      assert.deepEqual(general.actions, []);
    });

    it('accepts a tourId of a general tour of the same language', async () => {
      for (const lang of ['es', 'en']) {
        write(`docs/manual/${lang}/03-forms.md`, '# Forms\n\n## Open\n\nText\n');
        write(`docs/manual/${lang}/tours/03-forms.yaml`, 'screen: form\nsteps:\n  - { target: header, title: T, text: X }\n');
      }
      write(actionsPath, ACTIONS.replace('tourId: alpha.widget', 'tourId: general.form'));

      const { en } = await compileManual(roots);
      const widget = en.sections.find((section) => section.chapterId === 'alpha.widget');

      assert.equal(widget?.actions.find((action) => action.id === 'create-widget')?.tourId, 'general.form');
    });

    it('gives an empty list to chapters without declarations and to general chapters', async () => {
      write('docs/manual/es/01-start.md', '# Start\n\nText\n');

      const { es } = await compileManual(roots);

      assert.ok(es.sections.length > 0);
      assert.ok(es.sections.every((section) => Array.isArray(section.actions) && section.actions.length === 0));
    });

    it('writes the declarations into the sections output', async () => {
      write(actionsPath, ACTIONS);
      const outDir = join(root, 'out');

      writeManual(await compileManual(roots), outDir);

      const sections = JSON.parse(readFileSync(join(outDir, 'manual.es.json'), 'utf8'));
      assert.equal(
        sections.find((section: { chapterId: string }) => section.chapterId === 'alpha.gadget').actions[0].id,
        'open-gadgets',
      );
    });

    it('fails naming the id and both bounded contexts when two declare the same action id', async () => {
      write(actionsPath, ACTIONS);
      write('blueprint/beta/manual/es/thing.md', chapter('/beta/thing', '# Things\n\n## Use\n\nText\n'));
      write(
        'blueprint/beta/actions.yaml',
        '- { id: open-widgets, route: /beta/thing, kind: open, label: { es: X } }\n',
      );

      await assert.rejects(
        compileManual(roots),
        (error: Error) =>
          ['open-widgets', 'alpha', 'beta'].every((fragment) => error.message.includes(fragment)),
      );
    });

    it('fails naming the action and the key when a declaration has an unknown key', async () => {
      write(actionsPath, `${ACTIONS}- { id: x, route: /alpha/widget, kind: open, label: { es: X, en: X }, prefill: { a: 1 } }\n`);

      await failsNaming('x', 'prefill');
    });

    it('fails naming the action and the route when the route is outside the navigation tree', async () => {
      write(actionsPath, '- { id: ghost, route: /nowhere, kind: open, label: { es: X, en: X } }\n');

      await failsNaming('ghost', '/nowhere');
    });

    it('fails naming the action when the kind is not open or create', async () => {
      write(actionsPath, '- { id: wipe, route: /alpha/widget, kind: delete, label: { es: X, en: X } }\n');

      await failsNaming('wipe', 'kind');
    });

    it('fails naming the action and the tour when the tour id is unknown', async () => {
      write(actionsPath, '- { id: lost, route: /alpha/widget, kind: open, tourId: alpha.nothing, label: { es: X, en: X } }\n');

      await failsNaming('lost', 'alpha.nothing');
    });

    it('fails when the tour exists only in another language', async () => {
      rmSync(join(root, 'blueprint/alpha/manual/en/tours/widget.yaml'));
      write(actionsPath, '- { id: half, route: /alpha/widget, kind: open, tourId: alpha.widget, label: { es: X, en: X } }\n');

      await failsNaming('half', 'alpha.widget', 'en');
    });

    it('fails naming the action and the language when a label is missing', async () => {
      write(actionsPath, '- { id: mute, route: /alpha/widget, kind: open, label: { es: Solo español } }\n');

      await failsNaming('mute', 'en');
    });

    it('fails naming the id when two declarations share it', async () => {
      write(actionsPath, `${ACTIONS}- { id: open-widgets, route: /alpha/gadget, kind: open, label: { es: X, en: X } }\n`);

      await failsNaming('open-widgets');
    });

    it('fails when the file is not a list', async () => {
      write(actionsPath, 'actions: []\n');

      await failsNaming('list');
    });
  });

  describe('guided actions prefill', () => {
    const CREATE_WIDGET = [
      '- id: create-widget',
      '  route: /alpha/widget',
      '  kind: create',
      '  label: { es: Crear un widget, en: Create a widget }',
      '',
    ].join('\n');
    const actionsPath = 'blueprint/alpha/actions.yaml';
    const modulePath = 'blueprint/alpha/widget.module.yaml';

    beforeEach(() => {
      for (const lang of ['es', 'en']) {
        write(`blueprint/alpha/manual/${lang}/widget.md`, chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
      }
      write(actionsPath, CREATE_WIDGET);
    });

    const moduleYaml = (header: string[], properties: string[]): string =>
      ['moduleName: widget', ...header, 'aggregateProperties:', ...properties, ''].join('\n');

    const prefillOf = async (lang: 'en' | 'es' = 'en', id = 'create-widget'): Promise<{ field: string; options: string[] }[] | undefined> => {
      const compiled = await compileManual(roots);
      return compiled[lang].sections.flatMap((section) => section.actions).find((action) => action.id === id)?.prefill;
    };

    it('lists enum and boolean properties in declaration order and skips the other types', async () => {
      write(
        modulePath,
        moduleYaml(
          ['hasAssistant: true'],
          [
            '  - { name: reference, type: varchar }',
            '  - { name: priority, type: enum, enumOptions: [NORMAL, EXPRESS] }',
            '  - { name: quantity, type: int }',
            '  - { name: isUrgent, type: boolean }',
          ],
        ),
      );

      assert.deepEqual(await prefillOf(), [{ field: 'priority', options: ['NORMAL', 'EXPRESS'] }, { field: 'isUrgent', options: ['true', 'false'] }]);
    });

    it('lists the enum options in declaration order and not an enum that declares none', async () => {
      write(
        modulePath,
        moduleYaml(
          ['hasAssistant: true'],
          [
            '  - { name: channel, type: enum, enumOptions: [PHONE, MAIL, CHAT] }',
            '  - { name: bare, type: enum }',
            '  - { name: empty, type: enum, enumOptions: [] }',
          ],
        ),
      );

      assert.deepEqual(await prefillOf(), [{ field: 'channel', options: ['PHONE', 'MAIL', 'CHAT'] }]);
    });

    it('gives a boolean the wire values true and false', async () => {
      write(modulePath, moduleYaml(['hasAssistant: true'], ['  - { name: isUrgent, type: boolean }']));

      assert.deepEqual(await prefillOf(), [{ field: 'isUrgent', options: ['true', 'false'] }]);
    });

    it('excludes a property that declares hasAssistant false and a read-only one', async () => {
      write(
        modulePath,
        moduleYaml(
          ['hasAssistant: true'],
          [
            '  - { name: priority, type: enum, enumOptions: [NORMAL, EXPRESS] }',
            '  - { name: status, type: enum, enumOptions: [OPEN, CLOSED], hasAssistant: false }',
            '  - { name: isLocked, type: boolean, readOnly: true }',
            '  - { name: isUrgent, type: boolean, hasAssistant: true }',
          ],
        ),
      );

      assert.deepEqual(await prefillOf(), [{ field: 'priority', options: ['NORMAL', 'EXPRESS'] }, { field: 'isUrgent', options: ['true', 'false'] }]);
    });

    it('lists nothing for a module that does not declare the flag or declares it false', async () => {
      write(modulePath, moduleYaml([], ['  - { name: priority, type: enum, enumOptions: [NORMAL, EXPRESS] }']));
      assert.deepEqual(await prefillOf(), []);

      write(modulePath, moduleYaml(['hasAssistant: false'], ['  - { name: priority, type: enum, enumOptions: [NORMAL, EXPRESS] }']));
      assert.deepEqual(await prefillOf(), []);
    });

    it('lists nothing for an open action even when the module opts in', async () => {
      write(modulePath, moduleYaml(['hasAssistant: true'], ['  - { name: priority, type: enum, enumOptions: [NORMAL, EXPRESS] }']));
      write(actionsPath, '- { id: open-widgets, route: /alpha/widget, kind: open, label: { es: X, en: X } }\n');

      assert.deepEqual(await prefillOf('en', 'open-widgets'), []);
    });

    it('lists nothing for a create action whose route has no module YAML', async () => {
      assert.deepEqual(await prefillOf(), []);
    });

    it('never lists a password or an encrypted property', async () => {
      write(
        modulePath,
        moduleYaml(
          ['hasAssistant: true'],
          [
            '  - { name: secret, type: password }',
            '  - { name: token, type: encrypted }',
            '  - { name: priority, type: enum, enumOptions: [NORMAL, EXPRESS] }',
          ],
        ),
      );

      assert.deepEqual(await prefillOf(), [{ field: 'priority', options: ['NORMAL', 'EXPRESS'] }]);
    });

    it('lists a new enum without touching the catalog', async () => {
      write(modulePath, moduleYaml(['hasAssistant: true'], ['  - { name: priority, type: enum, enumOptions: [NORMAL, EXPRESS] }']));
      const catalogBefore = readFileSync(join(root, actionsPath), 'utf8');
      assert.deepEqual(await prefillOf(), [{ field: 'priority', options: ['NORMAL', 'EXPRESS'] }]);

      write(
        modulePath,
        moduleYaml(['hasAssistant: true'], ['  - { name: priority, type: enum, enumOptions: [NORMAL, EXPRESS] }', '  - { name: channel, type: enum, enumOptions: [MAIL, PHONE] }']),
      );

      assert.deepEqual(await prefillOf(), [{ field: 'priority', options: ['NORMAL', 'EXPRESS'] }, { field: 'channel', options: ['MAIL', 'PHONE'] }]);
      assert.equal(readFileSync(join(root, actionsPath), 'utf8'), catalogBefore);
    });

    it('carries the same list in every language and writes it to the index output', async () => {
      write(modulePath, moduleYaml(['hasAssistant: true'], ['  - { name: priority, type: enum, enumOptions: [NORMAL, EXPRESS] }']));

      const compiled = await compileManual(roots);

      assert.deepEqual(compiled.es.index.find((entry) => entry.id === 'alpha.widget')?.actions[0].prefill, [{ field: 'priority', options: ['NORMAL', 'EXPRESS'] }]);
      assert.deepEqual(compiled.en.index.find((entry) => entry.id === 'alpha.widget')?.actions[0].prefill, [{ field: 'priority', options: ['NORMAL', 'EXPRESS'] }]);
    });

    it('still fails when the catalog declares a prefill key', async () => {
      write(
        actionsPath,
        '- { id: create-widget, route: /alpha/widget, kind: create, label: { es: X, en: X }, prefill: [priority] }\n',
      );

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /actions\.yaml/.test(error.message) && error.message.includes('prefill'),
      );
    });
  });

  describe('guided actions detail mode', () => {
    const actionsPath = 'blueprint/alpha/actions.yaml';
    const modulePath = 'blueprint/alpha/widget.module.yaml';

    beforeEach(() => {
      for (const lang of ['es', 'en']) {
        write(`blueprint/alpha/manual/${lang}/widget.md`, chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
      }
      write(
        actionsPath,
        [
          '- { id: create-widget, route: /alpha/widget, kind: create, label: { es: Crear, en: Create } }',
          '- { id: open-widgets, route: /alpha/widget, kind: open, label: { es: Abrir, en: Open } }',
          '',
        ].join('\n'),
      );
    });

    const detailModeOf = async (lang: 'en' | 'es' = 'en', id = 'create-widget'): Promise<unknown> => {
      const compiled = await compileManual(roots);
      const action = compiled[lang].sections.flatMap((section) => section.actions).find((candidate) => candidate.id === id);
      return action && 'detailMode' in action ? action.detailMode : undefined;
    };

    it('reads dialog from the module front config', async () => {
      write(modulePath, 'moduleName: widget\nfront:\n  detailMode: dialog\n');

      assert.equal(await detailModeOf(), 'dialog');
    });

    it('reads view when the module declares it', async () => {
      write(modulePath, 'moduleName: widget\nfront:\n  detailMode: view\n');

      assert.equal(await detailModeOf(), 'view');
    });

    it('falls back to view, the generator default, when the module declares no detail mode', async () => {
      write(modulePath, 'moduleName: widget\nfront:\n  gender: M\n');
      assert.equal(await detailModeOf(), 'view');

      write(modulePath, 'moduleName: widget\n');
      assert.equal(await detailModeOf(), 'view');
    });

    it('declares nothing for a create action whose route has no module YAML', async () => {
      assert.equal(await detailModeOf(), undefined);
    });

    it('declares nothing for an open action even when the module declares a mode', async () => {
      write(modulePath, 'moduleName: widget\nfront:\n  detailMode: dialog\n');

      assert.equal(await detailModeOf('en', 'open-widgets'), undefined);
    });

    it('carries the mode in every language and in the index output', async () => {
      write(modulePath, 'moduleName: widget\nfront:\n  detailMode: dialog\n');

      const compiled = await compileManual(roots);

      for (const lang of ['es', 'en'] as const) {
        const created = compiled[lang].index.find((entry) => entry.id === 'alpha.widget')?.actions.find((action) => action.id === 'create-widget');
        assert.equal(created?.detailMode, 'dialog');
      }
    });

    it('still fails when the catalog declares a detailMode key', async () => {
      write(
        actionsPath,
        '- { id: create-widget, route: /alpha/widget, kind: create, label: { es: X, en: X }, detailMode: dialog }\n',
      );

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /actions\.yaml/.test(error.message) && error.message.includes('detailMode'),
      );
    });
  });

  describe('general tours', () => {
    const LIST_TOUR = [
      'screen: list',
      'steps:',
      '  - { target: filter, title: Filter, text: Narrow the rows }',
      '  - { target: table, title: Table, text: The rows }',
      '',
    ].join('\n');
    const FORM_TOUR = 'screen: form\nsteps:\n  - { target: save, title: Save, text: Stores the form }\n';

    beforeEach(() => {
      write('docs/manual/es/02-listados.md', chapter(null, '# Listados\n\n## Buscar\n\nText\n'));
      write('docs/manual/es/03-formularios.md', chapter(null, '# Formularios\n\n## Crear\n\nText\n'));
    });

    const failsNaming = async (file: string, ...fragments: string[]): Promise<void> => {
      await assert.rejects(compileManual(roots), (error: Error) =>
        error.message.replaceAll('\\', '/').includes(file) && fragments.every((fragment) => error.message.includes(fragment)),
      );
    };

    it('compiles a general tour with id general.<screen>, its chapter title and its screen', async () => {
      write('docs/manual/es/tours/02-listados.yaml', LIST_TOUR);

      const entry = (await compileManual(roots)).es.index.find((candidate) => candidate.id === 'general.02-listados');

      assert.deepEqual(entry?.tour, {
        id: 'general.list',
        title: 'Listados',
        screen: 'list',
        steps: [
          { target: 'filter', title: 'Filter', text: 'Narrow the rows' },
          { target: 'table', title: 'Table', text: 'The rows' },
        ],
      });
    });

    it('gives the same tour id in every language', async () => {
      write('docs/manual/en/02-lists.md', chapter(null, '# Lists\n\n## Search\n\nText\n'));
      write('docs/manual/en/tours/02-lists.yaml', LIST_TOUR);
      write('docs/manual/es/tours/02-listados.yaml', LIST_TOUR);

      const compiled = await compileManual(roots);

      assert.equal(compiled.en.index[0].tour?.id, 'general.list');
      assert.equal(compiled.es.index[0].tour?.id, 'general.list');
    });

    it('fails naming the file when a general tour has no chapter of the same name', async () => {
      write('docs/manual/es/tours/unknown.yaml', LIST_TOUR);

      await failsNaming('tours/unknown.yaml');
    });

    it('fails naming the file when a general tour has no screen', async () => {
      write('docs/manual/es/tours/02-listados.yaml', 'steps:\n  - { target: table, title: T, text: X }\n');

      await failsNaming('tours/02-listados.yaml', 'screen');
    });

    it('fails naming the file and the kind when the screen is unknown', async () => {
      write('docs/manual/es/tours/02-listados.yaml', 'screen: dialog\nsteps:\n  - { target: table, title: T, text: X }\n');

      await failsNaming('tours/02-listados.yaml', 'dialog');
    });

    it('fails naming file and step when a step targets a role outside the six', async () => {
      write(
        'docs/manual/es/tours/02-listados.yaml',
        'screen: list\nsteps:\n  - { target: table, title: T, text: X }\n  - { target: toolbar, title: T, text: X }\n',
      );

      await failsNaming('tours/02-listados.yaml', 'step 2', 'toolbar');
    });

    it('accepts each of the six roles', async () => {
      const roles = ['header', 'help', 'main-action', 'filter', 'table', 'save'];
      const steps = roles.map((role) => `  - { target: ${role}, title: T, text: X }`).join('\n');
      write('docs/manual/es/tours/02-listados.yaml', `screen: list\nsteps:\n${steps}\n`);

      const entry = (await compileManual(roots)).es.index.find((candidate) => candidate.id === 'general.02-listados');

      assert.deepEqual(entry?.tour?.steps.map((step) => step.target), roles);
    });

    it('fails naming both files when two general tours of one language share a screen', async () => {
      write('docs/manual/es/tours/02-listados.yaml', LIST_TOUR);
      write('docs/manual/es/tours/03-formularios.yaml', LIST_TOUR);

      await failsNaming('tours/03-formularios.yaml', 'list', '02-listados');
    });

    it('accepts one list tour and one form tour in a language', async () => {
      write('docs/manual/es/tours/02-listados.yaml', LIST_TOUR);
      write('docs/manual/es/tours/03-formularios.yaml', FORM_TOUR);

      const { index } = (await compileManual(roots)).es;

      assert.deepEqual(index.map((entry) => entry.tour?.id), ['general.list', 'general.form']);
    });

    it('fails naming the file when a bounded-context tour declares screen', async () => {
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
      write('blueprint/alpha/manual/es/tours/widget.yaml', 'screen: list\nsteps:\n  - { target: alpha.widget.header, title: T, text: X }\n');

      await failsNaming('tours/widget.yaml', 'screen');
    });

    it('still accepts a full data-tour value in a bounded-context tour', async () => {
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
      write('blueprint/alpha/manual/es/tours/widget.yaml', 'steps:\n  - { target: alpha.widget.new, title: T, text: X }\n');

      const entry = (await compileManual(roots)).es.index.find((candidate) => candidate.id === 'alpha.widget');

      assert.equal(entry?.tour?.screen, null);
    });
  });

  describe('navigation path of a chapter', () => {
    const sectionsOf = async (lang: string, chapterId: string) =>
      (await compileManual(roots))[lang].sections.filter((section) => section.chapterId === chapterId);

    it('resolves group label, parent and item in Spanish for a navMain screen', async () => {
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# W\n\n## Use\n\nText\n'));

      const sections = await sectionsOf('es', 'alpha.widget');

      assert.ok(sections.length > 0);
      for (const section of sections) assert.deepEqual(section.navPath, ['Plataforma', 'Alfa', 'Artilugios']);
    });

    it('resolves the same screen in English', async () => {
      write('blueprint/alpha/manual/en/widget.md', chapter('/alpha/widget', '# W\n\n## Use\n\nText\n'));

      const sections = await sectionsOf('en', 'alpha.widget');

      for (const section of sections) assert.deepEqual(section.navPath, ['Platform', 'Alpha', 'Widgets']);
    });

    it('starts with the projects label for an item of the projects group', async () => {
      write('blueprint/beta/manual/es/thing.md', chapter('/beta/thing', '# T\n\n## Use\n\nText\n'));

      const sections = await sectionsOf('es', 'beta.thing');

      for (const section of sections) assert.deepEqual(section.navPath, ['Proyectos', 'Beta']);
    });

    it('starts with the outermost item for a group that shows no label', async () => {
      write(
        'frontend/navigation-data.ts',
        `export const navigationData = () => ({
  projects: [],
  navMain: [],
  navSecondary: [{ title: 'Gadgets', translation: 'navigation.Gadgets', url: '/alpha/gadget', permission: null }],
  packages: [],
});
`,
      );
      write('blueprint/alpha/manual/es/gadget.md', chapter('/alpha/gadget', '# G\n\n## Use\n\nText\n'));

      const sections = await sectionsOf('es', 'alpha.gadget');

      for (const section of sections) assert.deepEqual(section.navPath, ['Cacharros']);
    });

    it('gives a general section with no marker an empty path', async () => {
      write('docs/manual/es/01-intro.md', chapter(null, '# Intro\n\nHello\n\n## Part\n\nText\n'));

      const sections = await sectionsOf('es', 'general.01-intro');

      assert.ok(sections.length > 0);
      for (const section of sections) assert.deepEqual(section.navPath, []);
    });

    it('fails naming the key and the language when a translation is missing', async () => {
      write('frontend/public/i18n/navigation/es.json', JSON.stringify({ Platform: 'Plataforma', Alpha: 'Alfa' }));
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# W\n\n## Use\n\nText\n'));

      await assert.rejects(
        compileManual(roots),
        (error: Error) => error.message.includes('navigation.Widgets') && error.message.includes('"es"'),
      );
    });

    it('fails naming the url when an item on the path has no translation', async () => {
      write(
        'frontend/navigation-data.ts',
        `export const navigationData = () => ({
  projects: [],
  navMain: [{ title: 'Gadgets', url: '/alpha/gadget', permission: null }],
  navSecondary: [],
  packages: [],
});
`,
      );
      write('blueprint/alpha/manual/es/gadget.md', chapter('/alpha/gadget', '# G\n\n## Use\n\nText\n'));

      await assert.rejects(compileManual(roots), /\/alpha\/gadget/);
    });

    it('does not fail for an item outside every chapter path that lacks its translation', async () => {
      write('frontend/public/i18n/navigation/es.json', JSON.stringify({ Platform: 'Plataforma', Alpha: 'Alfa', Widgets: 'Artilugios' }));
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# W\n\n## Use\n\nText\n'));

      const sections = await sectionsOf('es', 'alpha.widget');

      assert.deepEqual(sections[0].navPath, ['Plataforma', 'Alfa', 'Artilugios']);
    });
  });

  describe('nav marker', () => {
    const sectionById = async (lang: string, id: string) =>
      (await compileManual(roots))[lang].sections.find((section) => section.id === id);

    it('appends to the screen path in a routed chapter and leaves the other sections alone', async () => {
      write(
        'blueprint/alpha/manual/es/widget.md',
        chapter('/alpha/widget', '# W\n\nIntro\n\n## Tune\n\n<!-- nav: alpha.widget.Settings -->\n\nText\n\n## Other\n\nText\n'),
      );

      assert.deepEqual((await sectionById('es', 'alpha.widget.tune'))?.navPath, ['Plataforma', 'Alfa', 'Artilugios', 'Ajustes']);
      assert.deepEqual((await sectionById('es', 'alpha.widget.other'))?.navPath, ['Plataforma', 'Alfa', 'Artilugios']);
    });

    it('is the full path in a general chapter', async () => {
      write('docs/manual/es/01-shell.md', chapter(null, '# Shell\n\n## Panel\n\n<!-- nav: navigation.Dashboard -->\n\nText\n'));

      assert.deepEqual((await sectionById('es', 'general.01-shell.panel'))?.navPath, ['Panel']);
    });

    it('resolves several comma-separated keys in order', async () => {
      write(
        'docs/manual/en/01-shell.md',
        chapter(null, '# Shell\n\n## Where\n\n<!-- nav: navigation.Platform, navigation.Alpha ,alpha.widget.Settings -->\n\nText\n'),
      );

      assert.deepEqual((await sectionById('en', 'general.01-shell.where'))?.navPath, ['Platform', 'Alpha', 'Settings']);
    });

    it('fails naming chapter, key and language when a key is unknown', async () => {
      write('docs/manual/es/01-shell.md', chapter(null, '# Shell\n\n## X\n\n<!-- nav: navigation.DoesNotExist -->\n'));

      await assert.rejects(
        compileManual(roots),
        (error: Error) =>
          error.message.includes('01-shell.md') &&
          error.message.includes('navigation.DoesNotExist') &&
          error.message.includes('"es"'),
      );
    });

    it('fails naming chapter and section when a section carries two markers', async () => {
      write(
        'docs/manual/es/01-shell.md',
        chapter(null, '# Shell\n\n## Twice\n\n<!-- nav: navigation.Alpha -->\n\n<!-- nav: navigation.Beta -->\n'),
      );

      await assert.rejects(
        compileManual(roots),
        (error: Error) => error.message.includes('01-shell.md') && error.message.includes('Twice'),
      );
    });
  });

  describe('rendered navigation path', () => {
    const sectionById = async (lang: string, id: string) =>
      (await compileManual(roots))[lang].sections.find((section) => section.id === id);

    it('starts the introduction of a routed chapter with the labelled path, in html and in text', async () => {
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# W\n\nIntro text.\n\n## Use\n\nText\n'));

      const intro = await sectionById('es', 'alpha.widget.intro');

      assert.ok(intro?.html.startsWith('<p>Dónde está: <strong>Plataforma > Alfa > Artilugios</strong></p>'), intro?.html);
      assert.match(intro.html, /<p>Intro text\.<\/p>/);
      assert.ok(intro.text.startsWith('Dónde está: Plataforma > Alfa > Artilugios'), intro.text);
    });

    it('writes the label in the language of the chapter', async () => {
      write('blueprint/alpha/manual/en/widget.md', chapter('/alpha/widget', '# W\n\nIntro text.\n'));

      const intro = await sectionById('en', 'alpha.widget.intro');

      assert.ok(intro?.text.startsWith('Where to find it: Platform > Alpha > Widgets'), intro?.text);
    });

    it('gives a routed chapter with no introduction text an intro section that holds the path', async () => {
      write('blueprint/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Use\n\nText\n'));

      const { sections, index } = (await compileManual(roots)).es;

      const intro = sections.find((section) => section.id === 'alpha.widget.intro');
      assert.equal(intro?.title, 'Widgets');
      assert.match(intro.html, /<strong>Plataforma > Alfa > Artilugios<\/strong>/);
      assert.deepEqual(index.find((entry) => entry.id === 'alpha.widget')?.sectionIds, ['alpha.widget.intro', 'alpha.widget.use']);
    });

    it('replaces the marker with the full path of its section and never keeps the marker', async () => {
      write(
        'blueprint/alpha/manual/es/widget.md',
        chapter('/alpha/widget', '# W\n\nIntro\n\n## Tune\n\nBefore.\n\n<!-- nav: alpha.widget.Settings -->\n\nAfter.\n'),
      );

      const tune = await sectionById('es', 'alpha.widget.tune');

      assert.match(tune?.html ?? '', /<p>Before\.<\/p>\s*<p>Dónde está: <strong>Plataforma > Alfa > Artilugios > Ajustes<\/strong><\/p>\s*<p>After\.<\/p>/);
      assert.doesNotMatch(tune?.html ?? '', /nav:/);
      assert.doesNotMatch(tune?.text ?? '', /nav:/);
      assert.match(tune?.text ?? '', /Dónde está: Plataforma > Alfa > Artilugios > Ajustes/);
    });

    it('shows the full path of a marker in a general chapter and nothing in one without marker', async () => {
      write('docs/manual/es/01-shell.md', chapter(null, '# Shell\n\nIntro\n\n## Panel\n\n<!-- nav: navigation.Dashboard -->\n'));

      const intro = await sectionById('es', 'general.01-shell.intro');
      const panel = await sectionById('es', 'general.01-shell.panel');

      assert.doesNotMatch(intro?.html ?? '', /Dónde está/);
      assert.match(panel?.html ?? '', /<strong>Panel<\/strong>/);
    });
  });

  describe('collectTourIds', () => {
    const tour = (screen: string | null): string =>
      `${screen ? `screen: ${screen}\n` : ''}steps:\n  - { target: ${screen ? 'save' : 'a.b'}, title: T, text: X }\n`;

    it('lists general.<screen> and <bc>.<chapter> of one language, without compiling', () => {
      write('docs/manual/es/tours/02-listados.yaml', tour('list'));
      write('docs/manual/es/tours/03-formularios.yaml', tour('form'));
      write('docs/manual/en/tours/02-lists.yaml', tour('list'));
      write('blueprint/alpha/manual/es/tours/widget.yaml', tour(null));
      write('blueprint/alpha/manual/en/tours/gadget.yaml', tour(null));

      assert.deepEqual(collectTourIds(roots, 'es'), ['general.list', 'general.form', 'alpha.widget']);
    });

    it('is empty when the language has no tour files', () => {
      assert.deepEqual(collectTourIds(roots, 'fr'), []);
    });
  });
});
