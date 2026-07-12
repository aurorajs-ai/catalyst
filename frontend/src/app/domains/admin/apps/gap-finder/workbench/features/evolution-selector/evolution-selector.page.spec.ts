/**
 * TDD spec for `EvolutionSelectorPage` — the company picker for V4 (design.md Decision 1/3).
 * Mirrors `report-selector.page.spec.ts`'s Apollo/ActivatedRoute-mocking pattern: real child
 * components, no network. Pins the actions-cell navigation target — the ONLY hand-written logic
 * this page adds on top of the calqued `tag`/`report-selector`-list pattern. Loading/empty state is
 * handled BY `au-data-table`, not by the page, so there is nothing bespoke to pin here.
 */
import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type GapFinderCompany } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import EvolutionSelectorPage from './evolution-selector.page';

function makeCompany(overrides: Partial<GapFinderCompany> = {}): GapFinderCompany {
  return {
    __typename: 'GapFinderCompany',
    id: 'company-1',
    rowId: 1,
    ticker: 'ACME',
    name: 'Acme Corp',
    reportingCurrency: 'USD',
    ...overrides,
  } as GapFinderCompany;
}

function setupPage(routeData: unknown) {
  const navigate = vi.fn();

  TestBed.configureTestingModule({
    imports: [
      EvolutionSelectorPage,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [
      {
        provide: Apollo,
        useValue: { query: vi.fn().mockReturnValue(of({ data: {} })), mutate: vi.fn() },
      },
      { provide: ActivatedRoute, useValue: { snapshot: { data: routeData } } },
      { provide: Router, useValue: { navigate } },
    ],
  });

  const fixture = TestBed.createComponent(EvolutionSelectorPage);
  return { fixture, component: fixture.componentInstance, navigate };
}

describe('EvolutionSelectorPage — actions-cell navigation target', () => {
  it('navigates to the V4 evolution route for the company opened from the actions cell', () => {
    const { component, navigate } = setupPage({
      companies: { rows: [makeCompany()], total: 1, count: 1 },
    });

    component.onOpen(makeCompany({ id: 'company-42' }));

    expect(navigate).toHaveBeenCalledWith(['/gap-finder/workbench/evolution', 'company-42']);
  });
});
