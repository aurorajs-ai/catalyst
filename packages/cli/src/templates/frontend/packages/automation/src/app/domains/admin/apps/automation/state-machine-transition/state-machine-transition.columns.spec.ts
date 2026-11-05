import { type TranslocoService } from '@jsverse/transloco';
import { getStateMachineTransitionStandaloneColumns } from './state-machine-transition.columns';

const state = {
  nameI18n: { en: 'In review', es: 'En revisión' },
  translatedLocales: ['en', 'es'],
};

type Accessor = { accessorFn: (row: unknown) => string };

const columnsIn = (lang: string) =>
  getStateMachineTransitionStandaloneColumns({
    translator: {
      getActiveLang: () => lang,
      translate: (key: string) => key,
    } as unknown as TranslocoService,
  });

describe('state-machine-transition.columns state columns', () => {
  it.each(['fromState', 'toState'])(
    '%s: sorts by the state order, resolves the name, never filters on it',
    (association) => {
      const column = columnsIn('es').find(
        (c) => 'relation' in c && c.relation?.association === association,
      )!;
      const row = { [association]: state };

      expect(column.id).toBe(`${association}.sort`);
      expect(column.sortable).toBe(true);
      expect(column.searchable).toBe(false);
      expect(column.filterable).toBe(false);
      expect((column as unknown as Accessor).accessorFn(row)).toBe('En revisión');
      expect(
        (columnsIn('en').find((c) => c.id === column.id) as unknown as Accessor).accessorFn(row),
      ).toBe('In review');
    },
  );
});
