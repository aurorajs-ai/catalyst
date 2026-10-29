import type { ManualSearchDocument } from '../domain/index.js';
import { ManualOramaSearchEngine } from './manual-orama-search-engine.js';

const documents: ManualSearchDocument[] = [
  {
    id: 'iam.account.blocking',
    title: 'Bloqueo de cuentas',
    text: 'Tras varios intentos fallidos se bloquean las cuentas del usuario durante diez minutos. Un administrador con permisos puede desbloquearlas.',
  },
  {
    id: 'iam.role.permissions',
    title: 'Permisos del rol',
    text: 'Un rol agrupa permisos. Los permisos de un rol se asignan a las cuentas que lo tienen.',
  },
  {
    id: 'general.welcome',
    title: 'Bienvenida',
    text: 'Este manual explica cada pantalla de la aplicación.',
  },
];

describe('ManualOramaSearchEngine', () => {
  let engine: ManualOramaSearchEngine;

  beforeEach(async () => {
    engine = new ManualOramaSearchEngine();
    await engine.index('es', documents);
  });

  it('finds the section that holds an inflected form of the searched word', async () => {
    const hits = await engine.search('es', 'bloquear cuenta');

    expect(hits.map((hit) => hit.id)).toContain('iam.account.blocking');
  });

  it('orders hits by relevance: the section about the term comes before the one that only mentions it', async () => {
    const hits = await engine.search('es', 'permiso');

    expect(hits.map((hit) => hit.id)).toEqual(['iam.role.permissions', 'iam.account.blocking']);
  });

  it('returns an excerpt around the matched word, not the start of the text', async () => {
    const hits = await engine.search('es', 'desbloquear');
    const hit = hits.find((candidate) => candidate.id === 'iam.account.blocking');

    expect(hit?.excerpt).toContain('desbloquearlas');
    expect(hit?.excerpt.length).toBeLessThanOrEqual(200);
  });

  it('returns no hit for a text that matches nothing', async () => {
    expect(await engine.search('es', 'xyzzy')).toEqual([]);
  });

  it('does not match the words of a section id', async () => {
    expect(await engine.search('es', 'welcome')).toEqual([]);
    expect(await engine.search('es', 'iam')).toEqual([]);
  });

  it('returns no hit for a query made only of stop words', async () => {
    expect(await engine.search('es', 'de la')).toEqual([]);
  });

  it('does not match a section only through a stop word of the query', async () => {
    await engine.index('es', [
      ...documents,
      { id: 'tools.edit', title: 'Editar un valor', text: 'Cambia una clave de la configuración.' },
    ]);

    const hits = await engine.search('es', 'cómo bloquear una cuenta');

    expect(hits.map((hit) => hit.id)).toContain('iam.account.blocking');
    expect(hits.map((hit) => hit.id)).not.toContain('tools.edit');
  });

  it('keeps content words that a broad stop-word list would drop', async () => {
    await engine.index('es', [
      ...documents,
      { id: 'tools.value', title: 'Editar', text: 'Cambia el valor de una clave.' },
    ]);

    expect((await engine.search('es', 'valor')).map((hit) => hit.id)).toEqual(['tools.value']);
    expect((await engine.search('es', 'cuenta')).map((hit) => hit.id)).toContain(
      'iam.account.blocking',
    );
  });

  it('returns no hit for a language that was never indexed', async () => {
    expect(await engine.search('en', 'cuentas')).toEqual([]);
  });

  it('keeps the languages apart and stems each with its own rules', async () => {
    await engine.index('en', [
      { id: 'en.locking', title: 'Account locking', text: 'Failed attempts lock the accounts.' },
    ]);

    expect((await engine.search('en', 'locked account')).map((hit) => hit.id)).toEqual([
      'en.locking',
    ]);
    expect(await engine.search('en', 'bloquear')).toEqual([]);
  });

  it('replaces the documents of a language when it is indexed again', async () => {
    await engine.index('es', [{ id: 'only', title: 'Solo', text: 'Una sola sección.' }]);

    expect(await engine.search('es', 'cuentas')).toEqual([]);
  });

  it('refuses to index a language it has no stemmer for', async () => {
    await expect(engine.index('xx', documents)).rejects.toThrow(/xx/);
  });
});
