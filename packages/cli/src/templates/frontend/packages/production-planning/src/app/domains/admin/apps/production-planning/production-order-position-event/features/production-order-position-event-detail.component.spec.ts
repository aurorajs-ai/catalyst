import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute } from '@angular/router';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type ProductionPlanningProductionOrderPositionEvent } from '@src/src/app/aurora.types';
import { Apollo } from 'apollo-angular';
import ProductionOrderPositionEventDetailComponent from './production-order-position-event-detail.component';
import { ProductionOrderPositionEventFormComponent } from './production-order-position-event-form.component';

function setup(
  mode: 'new' | 'edit',
  event: Partial<ProductionPlanningProductionOrderPositionEvent> | null,
) {
  // Shallow render: the form has its own spec; this one pins what the detail screen adds.
  TestBed.overrideComponent(ProductionOrderPositionEventFormComponent, {
    set: { template: '<span data-testid="stub-form"></span>' },
  });
  TestBed.configureTestingModule({
    imports: [
      ProductionOrderPositionEventDetailComponent,
      TranslocoTestingModule.forRoot({
        langs: { en: {}, es: {} },
        translocoConfig: { defaultLang: 'en' },
      }),
    ],
    providers: [
      { provide: Apollo, useValue: {} },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: { data: { mode, item: event ? { item: event } : undefined } },
        },
      },
    ],
  });

  const fixture = TestBed.createComponent(ProductionOrderPositionEventDetailComponent);
  fixture.detectChanges();
  return fixture;
}

describe('ProductionOrderPositionEventDetailComponent — status badge', () => {
  it('shows the DONE status as a gray badge inside the toolbar row', () => {
    const fixture = setup('edit', { id: 'event-1', status: 'DONE' } as never);

    const badge = fixture.debugElement.query(By.css('au-status-badge'));
    const pill: HTMLElement = badge.nativeElement.querySelector('[hlmBadge]');
    const toolbar: HTMLElement = badge.nativeElement.closest('div.flex-wrap');

    // untranslated in the test bed: Transloco echoes the key, which proves the i18n prefix
    expect(pill.textContent).toContain('Status.DONE');
    expect(pill.className).toContain('bg-gray-100');
    expect(toolbar.className).toContain('items-center');
    expect(toolbar.querySelector('button[type="submit"]')).not.toBeNull();
  });

  it('colors an IN_PROGRESS event purple, so the color comes from the event map', () => {
    const fixture = setup('edit', { id: 'event-1', status: 'IN_PROGRESS' } as never);

    const pill: HTMLElement = fixture.nativeElement.querySelector('au-status-badge [hlmBadge]');

    expect(pill.textContent).toContain('Status.IN_PROGRESS');
    expect(pill.className).toContain('bg-purple-100');
  });

  it('renders no badge while creating', () => {
    const fixture = setup('new', null);

    expect(fixture.debugElement.query(By.css('au-status-badge'))).toBeNull();
  });
});
