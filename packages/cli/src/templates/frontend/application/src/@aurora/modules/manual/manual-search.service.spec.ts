import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { TranslocoService } from '@jsverse/transloco';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { ManualHelpService } from './manual-help.service';
import { ManualSearchService } from './manual-search.service';
import type { ManualSearchResult } from './manual.graphql';

const RESULT: ManualSearchResult = {
  id: 'iam.users--block',
  chapterId: 'iam.users',
  title: 'Block a user',
  route: '/iam/users',
  excerpt: 'Blocked accounts cannot sign in',
};

function setup() {
  const query = vi.fn(() => of({ data: { manualSearch: [RESULT] } }));
  const mutate = vi.fn(() => of({ data: { manualReportSearchNoClick: true } }));
  TestBed.configureTestingModule({
    providers: [
      ManualSearchService,
      { provide: Apollo, useValue: { query, mutate } },
      { provide: TranslocoService, useValue: { getActiveLang: () => 'en' } },
    ],
  });
  return {
    search: TestBed.inject(ManualSearchService),
    mutate,
    help: TestBed.inject(ManualHelpService),
  };
}

describe('ManualSearchService', () => {
  afterEach(() => TestBed.resetTestingModule());

  it('open() returns the location of the result: its chapter and its section id', () => {
    const { search } = setup();
    search.search('block');

    expect(search.open(RESULT)).toEqual({ chapterId: 'iam.users', sectionId: 'iam.users--block' });
  });

  it('open() hides the results and counts the search as answered', () => {
    const { search, mutate } = setup();
    search.search('block');
    expect(search.results()).toEqual([RESULT]);

    search.open(RESULT);
    search.reset();

    expect(search.results()).toBeNull();
    expect(mutate).not.toHaveBeenCalled();
  });

  it('open() does not open the help panel: the host decides what opening means', () => {
    const { search, help } = setup();
    search.search('block');

    search.open(RESULT);

    expect(help.isOpen()).toBe(false);
    expect(help.location()).toBeNull();
  });

  it('reset() reports a search that returned results and was left without a click', () => {
    const { search, mutate } = setup();
    search.search('block');

    search.reset();

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({ variables: { lang: 'en', query: 'block' } }),
    );
    expect(search.results()).toBeNull();
  });

  it('reports the pending search once when its injector is destroyed', () => {
    const { search, mutate } = setup();
    search.search('block');
    expect(mutate).not.toHaveBeenCalled();

    TestBed.resetTestingModule();

    expect(mutate).toHaveBeenCalledTimes(1);
  });
});
