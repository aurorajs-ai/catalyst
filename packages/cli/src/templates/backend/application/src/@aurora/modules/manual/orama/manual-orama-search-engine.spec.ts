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

  describe('accent-insensitive search', () => {
    const configDocuments: ManualSearchDocument[] = [
      {
        id: 'tools.config',
        title: 'Valores de configuración',
        text: 'Cada valor de configuración se edita desde la pantalla de claves.',
      },
      { id: 'general.welcome', title: 'Bienvenida', text: 'Este manual explica cada pantalla.' },
    ];

    beforeEach(async () => {
      await engine.index('es', configDocuments);
    });

    it('finds an accented section when the query has no accent', async () => {
      const hits = await engine.search('es', 'configuracion');

      expect(hits.map((hit) => hit.id)).toEqual(['tools.config']);
    });

    it('returns the same results with and without the accent', async () => {
      const accented = await engine.search('es', 'configuración');
      const plain = await engine.search('es', 'configuracion');

      expect(accented.length).toBeGreaterThan(0);
      expect(plain).toEqual(accented);
    });

    it('finds an unaccented document word when the query has the accent', async () => {
      await engine.index('es', [
        { id: 'plain', title: 'Pantalla', text: 'La configuracion se guarda sola.' },
      ]);

      expect((await engine.search('es', 'configuración')).map((hit) => hit.id)).toEqual(['plain']);
    });

    it('keeps the accents of the stored text in the excerpt', async () => {
      const [hit] = await engine.search('es', 'configuracion');

      expect(hit.excerpt).toContain('configuración');
    });

    it('does not index an accented stop word through its unaccented form', async () => {
      await engine.index('es', [
        { id: 'tools.edit', title: 'Editar', text: 'Cambia una clave según su tipo.' },
      ]);

      expect(await engine.search('es', 'segun')).toEqual([]);
      expect(await engine.search('es', 'según')).toEqual([]);
    });

    it('returns the same sections in the same order for both spellings (inflected sibling)', async () => {
      await engine.index('es', [
        { id: 'A', title: 'Ajustes', text: 'Puedes configurar el idioma.' },
        { id: 'B', title: 'Valores', text: 'La configuración general.' },
      ]);

      const accented = (await engine.search('es', 'configuración')).map((hit) => hit.id);
      const plain = (await engine.search('es', 'configuracion')).map((hit) => hit.id);

      expect(plain).toEqual(accented);
    });

    it('returns the same sections in the same order for both spellings (two-word query)', async () => {
      await engine.index('es', [
        { id: 'A', title: 'Configuración', text: 'La configuración general.' },
        {
          id: 'B',
          title: 'Cuentas',
          text: 'Las cuentas de usuario y su configuración. Las cuentas se bloquean. Cuentas, cuentas.',
        },
        {
          id: 'C',
          title: 'Valores',
          text: 'Valores de configuración de la aplicación y cuentas de la sesión.',
        },
        {
          id: 'D',
          title: 'Configuración de cuentas',
          text: 'Configuración de cuentas y configuración del rol.',
        },
      ]);

      const accented = (await engine.search('es', 'configuración cuentas')).map((hit) => hit.id);
      const plain = (await engine.search('es', 'configuracion cuentas')).map((hit) => hit.id);

      expect(plain).toEqual(accented);
    });

    describe('inflected forms of an accented suffix', () => {
      const inflectionDocuments = [
        { id: 'PLURAL', title: 'Plural', text: 'Las configuraciones guardadas.' },
        { id: 'VERB', title: 'Verbo', text: 'Puedes configurar el idioma.' },
        { id: 'APLIC', title: 'Aplicaciones', text: 'Lista de aplicaciones instaladas.' },
        { id: 'SING', title: 'Singular', text: 'La configuración general.' },
      ];

      beforeEach(async () => {
        await engine.index('es', inflectionDocuments);
      });

      it('finds the plural, the verb and the singular from either spelling, in the same order', async () => {
        const accented = (await engine.search('es', 'configuración')).map((hit) => hit.id);
        const plain = (await engine.search('es', 'configuracion')).map((hit) => hit.id);

        expect([...accented].sort()).toEqual(['PLURAL', 'SING', 'VERB']);
        expect(plain).toEqual(accented);
      });

      it('finds the plural of an -ación word from either spelling', async () => {
        expect((await engine.search('es', 'aplicación')).map((hit) => hit.id)).toEqual(['APLIC']);
        expect((await engine.search('es', 'aplicacion')).map((hit) => hit.id)).toEqual(['APLIC']);
      });
    });

    it('leaves English unaffected', async () => {
      await engine.index('en', [
        { id: 'en.locking', title: 'Account locking', text: 'Failed attempts lock the accounts.' },
      ]);

      expect((await engine.search('en', 'locked account')).map((hit) => hit.id)).toEqual([
        'en.locking',
      ]);
    });
  });

  it('refuses to index a language it has no stemmer for', async () => {
    await expect(engine.index('xx', documents)).rejects.toThrow(/xx/);
  });
});
