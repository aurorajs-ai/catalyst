import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, Router } from '@angular/router';
import { DataTableViewsStore, NoDataTableViewsStore } from '@aurora/components';
import { TranslocoService } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { EMPTY, of } from 'rxjs';
import RulesEngineDecisionListComponent from './rules-engine-decision-list.component';

const NIL_UUID = '00000000-0000-0000-0000-000000000000';
const ITEM_ID = '3f2b8c1e-9d4a-4e6b-8a7c-1d2e3f4a5b6c';

describe('RulesEngineDecisionListComponent', () => {
  const query = vi.fn();
  const navigate = vi.fn();

  const create = () => {
    // the template is irrelevant here: the tests drive the real component
    TestBed.overrideComponent(RulesEngineDecisionListComponent, {
      set: { template: '', imports: [] },
    });
    TestBed.configureTestingModule({
      providers: [
        { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: {}, queryParamMap: convertToParamMap({}) },
            queryParamMap: of(convertToParamMap({})),
          },
        },
        { provide: Router, useValue: { navigate } },
        { provide: Apollo, useValue: { query, mutate: () => of({}) } },
        {
          provide: TranslocoService,
          useValue: { translate: (key: string) => key, langChanges$: EMPTY, events$: EMPTY },
        },
      ],
    });
    return TestBed.createComponent(RulesEngineDecisionListComponent)
      .componentInstance as unknown as {
      onView: (row: { id: string }) => void;
      paginated: { setFilters: (tree: unknown) => void };
    };
  };

  beforeEach(() => {
    query
      .mockReset()
      .mockReturnValue(of({ data: { pagination: { total: 0, rows: [], count: 0 } } }));
    navigate.mockReset();
  });

  afterEach(() => TestBed.resetTestingModule());

  it('opens the detail address of the decision of the row', () => {
    create().onView({ id: 'decision-1' });

    expect(navigate).toHaveBeenCalledWith(['/automation/rules-engine-decision', 'decision-1']);
  });

  it.each([
    ['a complete item id', ITEM_ID, ITEM_ID],
    ['a partial item id', '3f2b8c1e', NIL_UUID],
  ])(
    'filters by %s as an exact match, in the query and in the total',
    (_label, value, expected) => {
      const list = create();

      list.paginated.setFilters({ c: 'itemId', o: 'contains', v: value });

      const { variables } = query.mock.calls.at(-1)![0] as {
        variables: { query: { where: unknown }; constraint: { where: unknown } };
      };
      expect(variables.query.where).toEqual({ itemId: { eq: expected } });
      expect(variables.constraint.where).toEqual({ itemId: { eq: expected } });
    },
  );
});
