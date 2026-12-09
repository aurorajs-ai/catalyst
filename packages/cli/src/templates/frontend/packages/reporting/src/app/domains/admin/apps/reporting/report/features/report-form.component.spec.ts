/**
 * TDD spec for the createOnly behaviour of ReportFormComponent in edit mode: the cube instance
 * (`selection`) is shown read-only, and a save carries only editable fields — never
 * name / definitionKey / isSystem / selection, and never blocked by their validators.
 */
import '@angular/compiler';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { type ReportingReport } from '@src/src/app/aurora.types';
import { ReportFormComponent } from './report-form.component';

const SELECTION = { dimensions: ['region'], measures: [{ id: 'amount', agg: 'sum' }] };

function makeReport(overrides: Partial<ReportingReport> = {}): ReportingReport {
  return {
    __typename: 'ReportingReport',
    id: 'report-1',
    definitionKey: 'reporting.pilot',
    name: 'Pilot report',
    description: 'Old description',
    categoryId: 'category-1',
    selection: SELECTION,
    isSystem: true,
    ...overrides,
  } as ReportingReport;
}

describe('ReportFormComponent — createOnly fields in edit mode', () => {
  let fixture: ComponentFixture<ReportFormComponent>;
  let component: ReportFormComponent;

  function create(initial: ReportingReport) {
    fixture = TestBed.createComponent(ReportFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('mode', 'edit');
    fixture.componentRef.setInput('initial', initial);
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        ReportFormComponent,
        TranslocoTestingModule.forRoot({
          langs: { en: {}, es: {} },
          translocoConfig: { defaultLang: 'en' },
        }),
      ],
    }).compileComponents();
  });

  it('shows the selection as pretty-printed JSON in a read-only <pre>', () => {
    create(makeReport());

    const pre = (fixture.nativeElement as HTMLElement).querySelector('pre[aria-readonly="true"]');

    expect(pre).not.toBeNull();
    expect(pre?.textContent).toBe(JSON.stringify(SELECTION, null, 2));
  });

  it('renders no selection viewer when the report has no selection', () => {
    create(makeReport({ selection: null }));

    expect((fixture.nativeElement as HTMLElement).querySelector('pre')).toBeNull();
  });

  it('disables the createOnly controls in edit mode and keeps the others editable', () => {
    create(makeReport());
    const form = component['signalForm'];

    expect(form.definitionKey().disabled()).toBe(true);
    expect(form.name().disabled()).toBe(true);
    expect(form.selection().disabled()).toBe(true);
    expect(form.isSystem().disabled()).toBe(true);
    expect(form.description().disabled()).toBe(false);
  });

  it('is valid and saves an edited description without the createOnly keys', async () => {
    create(makeReport());
    component['signalForm'].description().value.set('New description');
    fixture.detectChanges();

    expect(component.signalForm().invalid()).toBe(false);

    const saved: Record<string, unknown>[] = [];
    component.save.subscribe((payload) => saved.push(payload as never));
    component.submit();
    await fixture.whenStable();

    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ id: 'report-1', description: 'New description' });
    for (const key of ['name', 'definitionKey', 'isSystem', 'selection']) {
      expect(saved[0]).not.toHaveProperty(key);
    }
  });
});
