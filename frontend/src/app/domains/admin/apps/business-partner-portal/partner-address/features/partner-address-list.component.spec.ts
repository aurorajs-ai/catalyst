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
  type BusinessPartnerPortalPartnerAddress,
  type CommonAdministrativeAreaLevel1,
  type CommonAdministrativeAreaLevel2,
  type CommonAdministrativeAreaLevel3,
  type CommonCountry,
} from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG } from '../../../common/administrative-area-level-1';
import { ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG } from '../../../common/administrative-area-level-2';
import { ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG } from '../../../common/administrative-area-level-3';
import { COUNTRY_LIST_CONFIG } from '../../../common/country';
import { PartnerAddressFormEmbedComponent } from './partner-address-form-embed.component';
import PartnerAddressListComponent from './partner-address-list.component';

const countries = [{ id: 'country-1', name: 'Spain' }] as CommonCountry[];
const level1 = [{ id: 'area-1', name: 'Madrid' }] as CommonAdministrativeAreaLevel1[];
const level2 = [{ id: 'area-2', name: 'Centro' }] as CommonAdministrativeAreaLevel2[];
const level3 = [{ id: 'area-3', name: 'Sol' }] as CommonAdministrativeAreaLevel3[];

// Stands in for the real embed form: the list's binding is the only thing under test,
// so it records the inputs the list hands over instead of rendering the whole form.
@Component({
  selector: 'au-partner-address-form-embed',
  template: '',
})
class EmbedStub {
  static instance: EmbedStub | null = null;
  readonly initial = input<BusinessPartnerPortalPartnerAddress | null>(null);
  readonly mode = input<'new' | 'edit'>('new');
  readonly parentValue = input<string>('');
  readonly parentTenantId = input<string>('');
  readonly countryOptions = input<CommonCountry[]>([]);
  readonly administrativeAreaLevel1Options = input<CommonAdministrativeAreaLevel1[]>([]);
  readonly administrativeAreaLevel2Options = input<CommonAdministrativeAreaLevel2[]>([]);
  readonly administrativeAreaLevel3Options = input<CommonAdministrativeAreaLevel3[]>([]);
  readonly save = output<BusinessPartnerPortalPartnerAddress>();
  readonly cancel = output<void>();
  readonly signalForm = () => ({ invalid: () => false, dirty: () => true });

  constructor() {
    EmbedStub.instance = this;
  }
}

describe('PartnerAddressListComponent (embed mode)', () => {
  it('hands the fetched country and administrative area catalogs to the embed form', async () => {
    // Every catalog shares the response key `objects`, so the fake tells them apart by the
    // query document the list's fetcher sends.
    const catalogs = new Map<unknown, unknown[]>([
      [COUNTRY_LIST_CONFIG.queryGet, countries],
      [ADMINISTRATIVE_AREA_LEVEL_1_LIST_CONFIG.queryGet, level1],
      [ADMINISTRATIVE_AREA_LEVEL_2_LIST_CONFIG.queryGet, level2],
      [ADMINISTRATIVE_AREA_LEVEL_3_LIST_CONFIG.queryGet, level3],
    ]);
    const apollo = {
      query: ({ query }: { query: unknown }) =>
        of({ data: { objects: catalogs.get(query) ?? [] } }),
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
    TestBed.overrideComponent(PartnerAddressListComponent, {
      remove: { imports: [PartnerAddressFormEmbedComponent] },
      add: { imports: [EmbedStub] },
    });

    const fixture = TestBed.createComponent(PartnerAddressListComponent);
    fixture.componentRef.setInput('mode', 'embed');
    fixture.componentRef.setInput('parentFilter', { field: 'businessPartnerId', value: 'p-1' });
    fixture.detectChanges();
    await fixture.whenStable();

    fixture.componentInstance.onNew();
    fixture.detectChanges();
    await fixture.whenStable();

    const embed = EmbedStub.instance;
    expect(embed).not.toBeNull();
    expect(embed!.countryOptions()).toEqual(countries);
    expect(embed!.administrativeAreaLevel1Options()).toEqual(level1);
    expect(embed!.administrativeAreaLevel2Options()).toEqual(level2);
    expect(embed!.administrativeAreaLevel3Options()).toEqual(level3);
  });
});
