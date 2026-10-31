import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { compileManual, writeManual, type ManualCompileRoots } from './compile';

const NAVIGATION_DATA = `
import { alphaNavigation } from './apps/alpha';
import { betaNavigation } from './apps/beta';

export const navigationData = () => ({
  projects: [
    { title: 'Dashboard', url: '/dashboard', permission: 'dashboard.layout.access' },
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
    url: '/alpha',
    permission: 'alpha.access',
    items: [
      { title: 'Widgets', url: '/alpha/widget', permission: 'alpha.widget.access' },
      { title: 'Gadgets', url: '/alpha/gadget', permission: 'alpha.gadget.access' },
    ],
  },
];
`;

const BETA_NAVIGATION = `
export const betaNavigation = [
  { title: 'Beta', url: '/beta/thing', permission: 'beta.thing.access' },
];
`;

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
    roots = {
      boundedContextsDir: join(root, 'cliter'),
      generalDir: join(root, 'docs/manual'),
      navigationFile: join(root, 'frontend/navigation-data.ts'),
      publicManualDir: join(root, 'frontend/public/manual'),
    };
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('creates one section per H2 with stable ids across two runs', async () => {
    write(
      'cliter/alpha/manual/es/widget.md',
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
    write('cliter/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Intro\n\nA\n'));

    const { sections } = (await compileManual(roots)).es;

    assert.deepEqual(sections.map((section) => section.id), ['alpha.widget.intro-2']);
  });

  it('carries the route and reads the permission from the navigation tree', async () => {
    write('cliter/alpha/manual/es/gadget.md', chapter('/alpha/gadget', '# Gadgets\n\n## Use\n\nText\n'));
    write('cliter/beta/manual/es/thing.md', chapter('/beta/thing', '# Thing\n\n## Use\n\nText\n'));

    const { sections } = (await compileManual(roots)).es;

    const gadget = sections.find((section) => section.chapterId === 'alpha.gadget');
    const thing = sections.find((section) => section.chapterId === 'beta.thing');
    assert.equal(gadget?.route, '/alpha/gadget');
    assert.equal(gadget?.permission, 'alpha.gadget.access');
    assert.equal(thing?.route, '/beta/thing');
    assert.equal(thing?.permission, 'beta.thing.access');
  });

  it('fails naming the file when a bounded-context chapter has no route', async () => {
    write('cliter/alpha/manual/es/widget.md', chapter(null, '# Widgets\n\n## Use\n\nText\n'));

    await assert.rejects(compileManual(roots), /alpha[/\\]manual[/\\]es[/\\]widget\.md/);
  });

  it('fails naming file and route when the route is outside the navigation tree', async () => {
    write('cliter/alpha/manual/es/ghost.md', chapter('/alpha/ghost', '# Ghost\n\n## Use\n\nText\n'));

    await assert.rejects(
      compileManual(roots),
      (error: Error) => /ghost\.md/.test(error.message) && error.message.includes('/alpha/ghost'),
    );
  });

  it('removes script elements and on* attributes', async () => {
    write(
      'cliter/alpha/manual/es/widget.md',
      chapter(
        '/alpha/widget',
        '# W\n\n## Unsafe\n\n<script>alert(1)</script>\n\n<p onclick="alert(2)">Click</p>\n\n<img src="x.png" onerror="alert(3)">\n',
      ),
    );

    const html = (await compileManual(roots)).es.sections[0].html;

    assert.doesNotMatch(html, /<script/i);
    assert.doesNotMatch(html, /alert\(1\)/);
    assert.doesNotMatch(html, /onclick/i);
    assert.doesNotMatch(html, /onerror/i);
    assert.match(html, /Click/);
  });

  it('keeps video with autoplay, muted, loop, playsinline and src', async () => {
    write(
      'cliter/alpha/manual/es/widget.md',
      chapter(
        '/alpha/widget',
        '# W\n\n## Demo\n\n<video autoplay muted loop playsinline src="/media/demo.mp4"><source src="/media/demo.webm" type="video/webm"></video>\n',
      ),
    );

    const html = (await compileManual(roots)).es.sections[0].html;

    for (const attribute of ['autoplay', 'muted', 'loop', 'playsinline', 'src="/media/demo.mp4"']) {
      assert.ok(html.includes(attribute), `missing ${attribute} in ${html}`);
    }
    assert.match(html, /<source[^>]*src="\/media\/demo\.webm"[^>]*type="video\/webm"/);
  });

  it('lists general chapters first, then bounded-context chapters in navigation-tree order', async () => {
    // Tree order is beta (projects) before alpha (navMain); file names would give the opposite.
    write('cliter/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## A\n\nx\n'));
    write('cliter/alpha/manual/es/gadget.md', chapter('/alpha/gadget', '# Gadgets\n\n## A\n\nx\n'));
    write('cliter/beta/manual/es/thing.md', chapter('/beta/thing', '# Thing\n\n## A\n\nx\n'));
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
    write('cliter/alpha/manual/es/widget.md', chapter('/alpha/widget', '# W\n\n## A\n\nhola\n'));
    write('cliter/alpha/manual/en/widget.md', chapter('/alpha/widget', '# W\n\n## A\n\nhello\n'));
    const outDir = join(root, 'out');

    writeManual(await compileManual(roots), outDir);

    const es = JSON.parse(readFileSync(join(outDir, 'manual.es.json'), 'utf8'));
    const en = JSON.parse(readFileSync(join(outDir, 'manual.en.json'), 'utf8'));
    const enIndex = JSON.parse(readFileSync(join(outDir, 'manual-index.en.json'), 'utf8'));
    assert.equal(es[0].text, 'hola');
    assert.equal(en[0].text, 'hello');
    assert.equal(enIndex[0].id, 'alpha.widget');
  });

  describe('video markers', () => {
    const chapterWithMarker = (slug: string): string =>
      chapter('/alpha/widget', `# Widgets\n\n## Create\n\nText\n\n<!-- video: ${slug} -->\n`);

    it('replaces the marker with a silent looping video and copies the MP4 to the public folder', async () => {
      write('cliter/alpha/manual/es/widget.md', chapterWithMarker('create-widget'));
      write('cliter/alpha/manual/media/create-widget.mp4', 'mp4-bytes');

      const html = (await compileManual(roots)).es.sections[0].html;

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
      write('cliter/alpha/manual/es/widget.md', chapterWithMarker('create-widget'));

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /alpha[/\\]manual[/\\]es[/\\]widget\.md/.test(error.message) && error.message.includes('create-widget'),
      );
    });

    it('fails naming the steps file when no chapter of its language has the marker', async () => {
      write('cliter/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
      write('cliter/alpha/manual/es/videos/orphan.yaml', 'route: /alpha/widget\n');

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /videos[/\\]orphan\.yaml/.test(error.message) && error.message.includes('orphan'),
      );
    });

    it('accepts a steps file whose marker sits in another chapter of the same language', async () => {
      write('cliter/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
      write('cliter/alpha/manual/es/gadget.md', chapter('/alpha/gadget', '# Gadgets\n\n## Use\n\n<!-- video: demo -->\n'));
      write('cliter/alpha/manual/es/videos/demo.yaml', 'route: /alpha/gadget\n');
      write('cliter/alpha/manual/media/demo.mp4', 'x');

      await compileManual(roots);

      assert.ok(existsSync(join(root, 'frontend/public/manual/alpha/demo.mp4')));
    });
  });

  describe('guided tours', () => {
    const TOUR = [
      'steps:',
      '  - { target: alpha.widget.header, title: Header, text: The page header }',
      '  - { target: alpha.widget.new, title: New, text: Creates a widget }',
      '',
    ].join('\n');
    const tourPath = 'cliter/alpha/manual/es/tours/widget.yaml';

    beforeEach(() => {
      write('cliter/alpha/manual/es/widget.md', chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
      write('cliter/alpha/manual/es/gadget.md', chapter('/alpha/gadget', '# Gadgets\n\n## Use\n\nText\n'));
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
      write('cliter/alpha/manual/es/tours/unknown.yaml', TOUR);

      await assert.rejects(
        compileManual(roots),
        (error: Error) => /tours[/\\]unknown\.yaml/.test(error.message),
      );
    });

    it('fails when the chapter exists only in another language', async () => {
      write('cliter/alpha/manual/en/tours/widget.yaml', TOUR);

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
    const actionsPath = 'cliter/alpha/manual/actions.yaml';
    const TOUR = 'steps:\n  - { target: alpha.widget.header, title: Header, text: The page header }\n';

    beforeEach(() => {
      for (const lang of ['es', 'en']) {
        write(`cliter/alpha/manual/${lang}/widget.md`, chapter('/alpha/widget', '# Widgets\n\n## Create\n\nText\n'));
        write(`cliter/alpha/manual/${lang}/gadget.md`, chapter('/alpha/gadget', '# Gadgets\n\n## Use\n\nText\n'));
        write(`cliter/alpha/manual/${lang}/tours/widget.yaml`, TOUR);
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
        { id: 'open-widgets', route: '/alpha/widget', kind: 'open', label: 'Abrir widgets', permission: 'alpha.widget.access' },
        {
          id: 'create-widget',
          route: '/alpha/widget',
          kind: 'create',
          tourId: 'alpha.widget',
          label: 'Crear un widget',
          permission: 'alpha.widget.access',
        },
      ]);
      assert.deepEqual(gadget?.actions, [
        { id: 'open-gadgets', route: '/alpha/gadget', kind: 'open', label: 'Open gadgets', permission: 'alpha.gadget.access' },
      ]);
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
      write('cliter/beta/manual/es/thing.md', chapter('/beta/thing', '# Things\n\n## Use\n\nText\n'));
      write(
        'cliter/beta/manual/actions.yaml',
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
      rmSync(join(root, 'cliter/alpha/manual/en/tours/widget.yaml'));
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
});
