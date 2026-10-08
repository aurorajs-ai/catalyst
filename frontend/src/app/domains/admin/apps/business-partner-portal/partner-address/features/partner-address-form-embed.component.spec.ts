import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { provideTransloco } from '@jsverse/transloco';
import { type BusinessPartnerPortalPartnerAddress } from '@src/src/app/aurora.types';
import { PartnerAddressFormEmbedComponent } from './partner-address-form-embed.component';

describe('PartnerAddressFormEmbedComponent', () => {
  function setup(inputs: {
    mode: 'new' | 'edit';
    parentValue: string;
    parentTenantId?: string;
    initial?: BusinessPartnerPortalPartnerAddress;
  }) {
    TestBed.configureTestingModule({
      providers: [provideTransloco({ config: { availableLangs: ['en'], defaultLang: 'en' } })],
    });
    const fixture = TestBed.createComponent(PartnerAddressFormEmbedComponent);
    fixture.componentRef.setInput('mode', inputs.mode);
    fixture.componentRef.setInput('parentValue', inputs.parentValue);
    if (inputs.initial !== undefined) {
      fixture.componentRef.setInput('initial', inputs.initial);
    }
    if (inputs.parentTenantId !== undefined) {
      fixture.componentRef.setInput('parentTenantId', inputs.parentTenantId);
    }
    fixture.detectChanges();
    const emitted: BusinessPartnerPortalPartnerAddress[] = [];
    fixture.componentInstance.save.subscribe((value) => emitted.push(value));
    const form = fixture.componentInstance.signalForm;
    form.type().value.set('BILLING');
    form.addressLine1().value.set('Main street 1');
    form.city().value.set('Madrid');
    form.countryId().value.set('country-1');
    return { component: fixture.componentInstance, emitted };
  }

  it('creates the address under the parent partner and the parent partner tenant', async () => {
    const { component, emitted } = setup({
      mode: 'new',
      parentValue: 'partner-1',
      parentTenantId: 'tenant-1',
    });

    component.submit();
    await Promise.resolve();

    expect(emitted).toHaveLength(1);
    expect(emitted[0].businessPartnerId).toBe('partner-1');
    expect(emitted[0].tenantId).toBe('tenant-1');
  });

  it('keeps the persisted partner on edit and never writes the parent value as tenant', async () => {
    const { component, emitted } = setup({
      mode: 'edit',
      parentValue: 'other-parent',
      parentTenantId: 'tenant-1',
      initial: {
        id: 'address-1',
        businessPartnerId: 'partner-1',
        type: 'BILLING',
        addressLine1: 'Main street 1',
        city: 'Madrid',
        countryId: 'country-1',
      } as BusinessPartnerPortalPartnerAddress,
    });

    component.submit();
    await Promise.resolve();

    expect(emitted).toHaveLength(1);
    expect(emitted[0].id).toBe('address-1');
    expect(emitted[0].businessPartnerId).toBe('partner-1');
    expect(emitted[0].tenantId).toBeUndefined();
  });
});
