import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { ReportFilterFormComponent } from './report-filter-form.component';
import type { FilterDescriptor, ReportFilter } from './report-viewer.types';

/** Wrapper host to capture emitted events. */
@Component({
  template: `
    <au-report-filter-form
      [filterDescriptors]="descriptors()"
      (filtersChange)="lastFilters = $event"
    />
  `,
  imports: [ReportFilterFormComponent],
})
class TestHostComponent {
  descriptors = signal<FilterDescriptor[]>([]);
  lastFilters: ReportFilter[] | null = null;
}

describe('ReportFilterFormComponent', () => {
  let fixture: ComponentFixture<TestHostComponent>;
  let host: TestHostComponent;

  const periodDescriptor: FilterDescriptor = {
    id: 'period',
    label: 'Periodo',
    widget: 'dateRange',
    operators: ['within'],
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        TestHostComponent,
        ReactiveFormsModule,
        TranslocoTestingModule.forRoot({
          langs: { en: { reporting: { Apply: 'Apply' } }, es: { reporting: { Apply: 'Aplicar' } } },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHostComponent);
    host = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('control rendering', () => {
    it('renders one control per FilterDescriptor', () => {
      host.descriptors.set([periodDescriptor]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const controlGroups = compiled.querySelectorAll('[data-field]');
      expect(controlGroups.length).toBe(1);
    });

    it('renders two date inputs (from/to) for a dateRange descriptor', () => {
      host.descriptors.set([periodDescriptor]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const dateInputs = compiled.querySelectorAll('input[type="date"]');
      expect(dateInputs.length).toBe(2);
    });

    it('renders no controls when descriptors are empty', () => {
      host.descriptors.set([]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelectorAll('[data-field]').length).toBe(0);
    });
  });

  describe('filter emission', () => {
    it('emits a ReportFilter with operator "within" and converted instants when both days are filled', () => {
      host.descriptors.set([periodDescriptor]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const fromInput = compiled.querySelector('#period_from') as HTMLInputElement;
      const toInput = compiled.querySelector('#period_to') as HTMLInputElement;
      fromInput.value = '2026-09-01';
      fromInput.dispatchEvent(new Event('input'));
      toInput.value = '2026-09-07';
      toInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      const applyBtn = compiled.querySelector('[data-testid="apply-btn"]') as HTMLButtonElement;
      applyBtn.click();
      fixture.detectChanges();

      expect(host.lastFilters).toEqual([
        {
          id: 'period',
          operator: 'within',
          value: {
            from: new Date(2026, 8, 1).toISOString(),
            to: new Date(2026, 8, 8).toISOString(),
          },
        },
      ]);
    });

    it('emits an empty array when the date range is incomplete', () => {
      host.descriptors.set([periodDescriptor]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const fromInput = compiled.querySelector('#period_from') as HTMLInputElement;
      fromInput.value = '2026-09-01';
      fromInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      const applyBtn = compiled.querySelector('[data-testid="apply-btn"]') as HTMLButtonElement;
      applyBtn.click();
      fixture.detectChanges();

      expect(host.lastFilters).toEqual([]);
    });

    it('emits an empty array when no value is entered at all', () => {
      host.descriptors.set([periodDescriptor]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const applyBtn = compiled.querySelector('[data-testid="apply-btn"]') as HTMLButtonElement;
      applyBtn.click();
      fixture.detectChanges();

      expect(host.lastFilters).toEqual([]);
    });
  });

  describe('reactivity', () => {
    it('re-renders when filterDescriptors input changes', () => {
      host.descriptors.set([periodDescriptor]);
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;
      expect(compiled.querySelectorAll('[data-field]').length).toBe(1);

      host.descriptors.set([]);
      fixture.detectChanges();
      expect(compiled.querySelectorAll('[data-field]').length).toBe(0);
    });
  });

  describe('label association', () => {
    it('points the dateRange label at the "from" input', () => {
      host.descriptors.set([periodDescriptor]);
      fixture.detectChanges();

      const compiled = fixture.nativeElement as HTMLElement;
      const label = compiled.querySelector('[data-field="period"] label');
      const target = label?.getAttribute('for');
      expect(target).toBe('period_from');
      expect(compiled.querySelector(`#${target}`)).toBeTruthy();
    });
  });
});
