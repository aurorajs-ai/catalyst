import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  discoverGeneralVideos,
  discoverVideos,
  findLangId,
  generalMediaFile,
  labelPattern,
  mediaFile,
  parseRecordArgs,
  pageGraphql,
  parseVideoSteps,
  recorderBackendEnv,
  stepFailureMessage,
} from './record';

const FILE = 'blueprint/alpha/manual/es/videos/create-widget.yaml';

describe('parseVideoSteps', () => {
  it('reads route, setup and steps with every step kind', () => {
    const source = `
route: /alpha/widget
setup:
  - click: { role: button, name: Create }
  - fill: { label: Name, value: First widget }
steps:
  - click: { role: button, name: Create }
  - fill: { label: Name, value: Second widget }
  - select: { label: Kind, option: Large }
  - expect: { role: heading, name: Widgets }
`;

    const video = parseVideoSteps(source, FILE);

    assert.equal(video.route, '/alpha/widget');
    assert.deepEqual(video.setup, [
      { kind: 'click', target: { role: 'button', name: 'Create' } },
      { kind: 'fill', target: { label: 'Name' }, value: 'First widget' },
    ]);
    assert.deepEqual(video.steps, [
      { kind: 'click', target: { role: 'button', name: 'Create' } },
      { kind: 'fill', target: { label: 'Name' }, value: 'Second widget' },
      { kind: 'select', target: { label: 'Kind' }, option: 'Large' },
      { kind: 'expect', target: { role: 'heading', name: 'Widgets' } },
    ]);
  });

  it('treats a missing setup as empty', () => {
    const video = parseVideoSteps('route: /a\nsteps:\n  - click: { role: button, name: Go }\n', FILE);

    assert.deepEqual(video.setup, []);
  });

  it('fails naming the file when a step kind is unknown', () => {
    const source = 'route: /a\nsteps:\n  - hover: { role: button, name: Go }\n';

    assert.throws(
      () => parseVideoSteps(source, FILE),
      (error: Error) => {
        return error.message.includes(FILE) && error.message.includes('hover');
      },
    );
  });

  it('fails naming the file when the route is missing', () => {
    assert.throws(
      () => parseVideoSteps('steps:\n  - click: { role: button, name: Go }\n', FILE),
      (error: Error) => error.message.includes(FILE) && error.message.includes('route'),
    );
  });

  it('fails naming the file when there are no steps', () => {
    assert.throws(
      () => parseVideoSteps('route: /a\nsteps: []\n', FILE),
      (error: Error) => error.message.includes(FILE) && error.message.includes('steps'),
    );
  });

  it('fails when a target has neither role and name nor label', () => {
    assert.throws(
      () => parseVideoSteps('route: /a\nsteps:\n  - click: { name: Go }\n', FILE),
      (error: Error) => error.message.includes(FILE) && error.message.includes('steps[0]'),
    );
  });

  it('fails when a target mixes role and label', () => {
    assert.throws(
      () => parseVideoSteps('route: /a\nsteps:\n  - click: { role: button, name: Go, label: Go }\n', FILE),
      (error: Error) => error.message.includes(FILE) && error.message.includes('steps[0]'),
    );
  });

  it('fails when fill has no value or select has no option', () => {
    assert.throws(
      () => parseVideoSteps('route: /a\nsteps:\n  - fill: { label: Name }\n', FILE),
      (error: Error) => error.message.includes('value'),
    );
    assert.throws(
      () => parseVideoSteps('route: /a\nsteps:\n  - select: { label: Kind }\n', FILE),
      (error: Error) => error.message.includes('option'),
    );
  });

  it('fails on a property the step kind does not know', () => {
    assert.throws(
      () => parseVideoSteps('route: /a\nsteps:\n  - click: { role: button, name: Go, force: true }\n', FILE),
      (error: Error) => error.message.includes('force'),
    );
  });

  it('fails when a step has two kinds at once', () => {
    const source = 'route: /a\nsteps:\n  - click: { role: button, name: Go }\n    expect: { label: X }\n';

    assert.throws(
      () => parseVideoSteps(source, FILE),
      (error: Error) => error.message.includes('steps[0]'),
    );
  });
});

describe('discoverVideos', () => {
  let root: string;

  const touch = (relativePath: string): void => {
    const absolute = join(root, relativePath);
    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, 'route: /a\n');
  };

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'manual-record-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('lists the steps files of every language, sorted, with their slug', () => {
    touch('alpha/manual/es/videos/b-video.yaml');
    touch('alpha/manual/es/videos/a-video.yaml');
    touch('alpha/manual/en/videos/c-video.yaml');
    touch('beta/manual/es/videos/other.yaml');

    const videos = discoverVideos(root, 'alpha');

    assert.deepEqual(
      videos.map((video) => [video.lang, video.slug]),
      [
        ['en', 'c-video'],
        ['es', 'a-video'],
        ['es', 'b-video'],
      ],
    );
    assert.equal(videos[1].file, join(root, 'alpha/manual/es/videos/a-video.yaml'));
  });

  it('narrows to one language', () => {
    touch('alpha/manual/es/videos/a.yaml');
    touch('alpha/manual/en/videos/b.yaml');

    assert.deepEqual(
      discoverVideos(root, 'alpha', 'en').map((video) => video.slug),
      ['b'],
    );
  });

  it('fails naming the bounded context when it has no steps files', () => {
    touch('alpha/manual/es/widget.md');

    assert.throws(() => discoverVideos(root, 'alpha'), /alpha/);
    assert.throws(() => discoverVideos(root, 'missing'), /missing/);
  });
});

describe('discoverGeneralVideos', () => {
  let root: string;

  const touch = (relativePath: string): void => {
    const absolute = join(root, relativePath);
    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, 'route: /a\n');
  };

  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'manual-record-general-'));
  });

  afterEach(() => {
    rmSync(root, { recursive: true, force: true });
  });

  it('lists the steps files of every general language, sorted, ignoring the media folder', () => {
    touch('es/videos/b-video.yaml');
    touch('es/videos/a-video.yaml');
    touch('en/videos/c-video.yaml');
    touch('media/not-a-language.yaml');

    const videos = discoverGeneralVideos(root);

    assert.deepEqual(
      videos.map((video) => [video.bc, video.lang, video.slug]),
      [
        ['general', 'en', 'c-video'],
        ['general', 'es', 'a-video'],
        ['general', 'es', 'b-video'],
      ],
    );
    assert.equal(videos[1].file, join(root, 'es/videos/a-video.yaml'));
  });

  it('narrows to one language', () => {
    touch('es/videos/a.yaml');
    touch('en/videos/b.yaml');

    assert.deepEqual(
      discoverGeneralVideos(root, 'en').map((video) => video.slug),
      ['b'],
    );
  });

  it('fails when the general chapters have no steps files', () => {
    touch('es/02-lists.md');

    assert.throws(() => discoverGeneralVideos(root), /general/);
  });
});

describe('generalMediaFile', () => {
  it('places the MP4 in the media folder of the general manual', () => {
    assert.equal(generalMediaFile('/repo/docs/manual', 'create-key'), '/repo/docs/manual/media/create-key.mp4');
  });
});

describe('parseRecordArgs', () => {
  it('reads a bounded context and an optional language', () => {
    assert.deepEqual(parseRecordArgs(['alpha']), { general: false, bc: 'alpha', lang: undefined });
    assert.deepEqual(parseRecordArgs(['alpha', 'es']), { general: false, bc: 'alpha', lang: 'es' });
  });

  it('reads --general with an optional language', () => {
    assert.deepEqual(parseRecordArgs(['--general']), { general: true, lang: undefined });
    assert.deepEqual(parseRecordArgs(['--general', 'es']), { general: true, lang: 'es' });
  });

  it('fails on no arguments, on too many, and on --general after a bounded context', () => {
    assert.throws(() => parseRecordArgs([]), /Usage/);
    assert.throws(() => parseRecordArgs(['alpha', 'es', 'x']), /Usage/);
    assert.throws(() => parseRecordArgs(['alpha', '--general']), /Usage/);
    assert.throws(() => parseRecordArgs(['--general', 'es', 'x']), /Usage/);
  });
});

describe('labelPattern', () => {
  it('matches the label whole, with or without the required marker the screen appends', () => {
    const pattern = labelPattern('Clave');

    assert.ok(pattern.test('Clave'));
    assert.ok(pattern.test('Clave  *'));
    assert.ok(!pattern.test('Clave-valor'));
    assert.ok(!pattern.test('Otra Clave'));
  });

  it('escapes regular-expression characters in the label', () => {
    const pattern = labelPattern('Filtrar por todas las columnas...');

    assert.ok(pattern.test('Filtrar por todas las columnas...'));
    assert.ok(!pattern.test('Filtrar por todas las columnasXXX'));
  });
});

describe('mediaFile', () => {
  it('places the MP4 beside the languages of the bounded context', () => {
    assert.equal(
      mediaFile('/repo/blueprint', 'alpha', 'create-widget'),
      '/repo/blueprint/alpha/manual/media/create-widget.mp4',
    );
  });
});

describe('stepFailureMessage', () => {
  it('names the video, the phase, the position and the step', () => {
    const message = stepFailureMessage(
      { bc: 'alpha', lang: 'es', slug: 'create-widget', file: FILE },
      'steps',
      2,
      { kind: 'click', target: { role: 'button', name: 'Create' } },
      new Error('locator timed out'),
    );

    assert.ok(message.includes('alpha/es/create-widget'), message);
    assert.ok(message.includes('steps[2]'), message);
    assert.ok(message.includes('click'), message);
    assert.ok(message.includes('button'), message);
    assert.ok(message.includes('Create'), message);
    assert.ok(message.includes('locator timed out'), message);
  });
});

describe('findLangId', () => {
  const langs = [
    { id: 'id-es', iso6392: 'es' },
    { id: 'id-en', iso6392: 'en' },
  ];

  it('returns the id of the language whose iso6392 is the video folder name', () => {
    assert.equal(findLangId(langs, 'en'), 'id-en');
  });

  it('fails naming the language when the catalog does not hold it', () => {
    assert.throws(
      () => findLangId(langs, 'de'),
      (error: Error) => error.message.includes("'de'"),
    );
  });
});

describe('pageGraphql', () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  // Runs the function a real page would run, against a stubbed `fetch`
  const page = { evaluate: <A, R>(run: (arg: A) => R, arg: A): R => run(arg) } as unknown as Parameters<typeof pageGraphql>[0];

  it('authenticates with the session cookie and the identity key of the session, never a token', async () => {
    const calls: [string, RequestInit][] = [];
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push([url, init]);
      const body = url.endsWith('/api/auth/session')
        ? { isAuthenticated: true, identityKey: 'the-identity-key' }
        : { data: { ok: true } };
      return new Response(JSON.stringify(body));
    }) as typeof fetch;

    const result = await pageGraphql(page, 'http://localhost:9480', 'query { ok }', { a: 1 });

    assert.deepEqual(result, { data: { ok: true } });
    const [[sessionUrl, session], [graphqlUrl, graphql]] = calls;
    assert.equal(sessionUrl, 'http://localhost:9480/api/auth/session');
    assert.equal(session.credentials, 'include');
    assert.ok((session.headers as Record<string, string>)['X-Aurora-Session']);
    assert.equal(graphqlUrl, 'http://localhost:9480/graphql');
    assert.equal(graphql.credentials, 'include');
    assert.deepEqual(graphql.headers, { 'Content-Type': 'application/json', 'X-Aurora-Session': 'the-identity-key' });
    assert.deepEqual(JSON.parse(graphql.body as string), { query: 'query { ok }', variables: { a: 1 } });
  });
});

describe('recorderBackendEnv', () => {
  const fileEnv = { DATABASE_HOST: 'db', APP_CORS_ORIGIN: 'http://localhost:4200', OAUTH_APPLICATION_SECRET: '' };
  const build = () => recorderBackendEnv(fileEnv, 'aurora_manual_x', 'http://localhost:9481');

  it('keeps the connection of backend/.env and allows the origin of the recorder frontend', () => {
    const env = build();

    assert.equal(env.DATABASE_HOST, 'db');
    assert.equal(env.DATABASE_SCHEMA, 'aurora_manual_x');
    assert.equal(env.APP_CORS_ORIGIN, 'http://localhost:9481');
  });

  it('sends the session cookie over plain HTTP', () => {
    assert.equal(build().OAUTH_BROWSER_SESSION_COOKIE_SECURE, 'false');
  });

  it('gives the empty database a client secret of its own', () => {
    const secret = build().OAUTH_APPLICATION_SECRET ?? '';

    assert.ok(secret.length >= 32);
    assert.notEqual(build().OAUTH_APPLICATION_SECRET, secret);
  });
});
