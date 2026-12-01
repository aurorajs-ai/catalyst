import '@angular/compiler';
import { Component, input, output } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import {
  DataTableLayoutStore,
  DataTableViewsStore,
  NoDataTableViewsStore,
  SessionStorageDataTableLayoutStore,
} from '@aurora/components';
import { provideTransloco } from '@jsverse/transloco';
import {
  type BusinessPartnerPortalLegalEntityContact,
  type CommonLang,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { LANG_LIST_CONFIG } from '../../../common/lang';
import { LegalEntityContactFormEmbedComponent } from './legal-entity-contact-form-embed.component';
import LegalEntityContactListComponent from './legal-entity-contact-list.component';

const langs = [
  { id: 'lang-es', name: 'Spanish' },
  { id: 'lang-en', name: 'English' },
] as CommonLang[];

// Stands in for the real embed form: the list's binding is the only thing under test,
// so it records the inputs the list hands over instead of rendering the whole form.
@Component({
  selector: 'au-legal-entity-contact-form-embed',
  template: '',
})
class EmbedStub {
  static instance: EmbedStub | null = null;
  readonly initial = input<BusinessPartnerPortalLegalEntityContact | null>(null);
  readonly mode = input<'new' | 'edit'>('new');
  readonly parentValue = input<string>('');
  readonly langOptions = input<CommonLang[]>([]);
  readonly save = output<BusinessPartnerPortalLegalEntityContact>();
  readonly cancel = output<void>();
  readonly signalForm = () => ({ invalid: () => false, dirty: () => true });

  constructor() {
    EmbedStub.instance = this;
  }
}

describe('LegalEntityContactListComponent (embed mode)', () => {
  it('hands the fetched language catalog to the embed form', async () => {
    const apollo = {
      query: ({ query }: { query: unknown }) =>
        of({ data: { objects: query === LANG_LIST_CONFIG.queryGet ? langs : [] } }),
      mutate: () => of({ data: {} }),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: DataTableLayoutStore, useClass: SessionStorageDataTableLayoutStore },
        { provide: DataTableViewsStore, useClass: NoDataTableViewsStore },
        provideTransloco({ config: { availableLangs: ['en'], defaultLang: 'en' } }),
        { provide: Apollo, useValue: apollo },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: { data: {}, queryParamMap: convertToParamMap({}) },
            queryParamMap: of(convertToParamMap({})),
          },
        },
      ],
    });
    TestBed.overrideComponent(LegalEntityContactListComponent, {
      remove: { imports: [LegalEntityContactFormEmbedComponent] },
      add: { imports: [EmbedStub] },
    });

    const fixture = TestBed.createComponent(LegalEntityContactListComponent);
    fixture.componentRef.setInput('mode', 'embed');
    fixture.componentRef.setInput('parentFilter', { field: 'legalEntityId', value: 'le-1' });
    fixture.detectChanges();
    await fixture.whenStable();

    fixture.componentInstance.onNew();
    fixture.detectChanges();
    await fixture.whenStable();

    const embed = EmbedStub.instance;
    expect(embed).not.toBeNull();
    expect(embed!.langOptions()).toEqual(langs);
  });
});
