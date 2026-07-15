import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CronsTable } from './crons-table.component';

const COLUMN_LABELS = {
  cron: 'Cron',
  cronExpression: 'Expresión',
  lastRun: 'Última ejecución',
  status: 'Estado',
};

const STATUS_LABELS = {
  CronStatusOk: 'OK',
  CronStatusError: 'Error',
  CronStatusUnknown: '— sin dato',
};

describe('CronsTable', () => {
  let fixture: ComponentFixture<CronsTable>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [CronsTable] }).compileComponents();
    fixture = TestBed.createComponent(CronsTable);
    fixture.componentRef.setInput('columnLabels', COLUMN_LABELS);
    fixture.componentRef.setInput('statusLabels', STATUS_LABELS);
    fixture.componentRef.setInput('noDataLabel', '— sin dato');
    fixture.componentRef.setInput('emptyMessage', 'No hay crons registrados.');
  });

  it('renders the empty message when there are no crons', () => {
    fixture.componentRef.setInput('crons', []);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No hay crons registrados.');
  });

  it('renders a successful cron with its expression, last run and OK badge', () => {
    fixture.componentRef.setInput('crons', [
      {
        job: 'surveillance',
        cronExpression: '0 7 * * *',
        enabled: true,
        lastRunAt: '2026-07-14T07:00:00.000Z',
        lastResult: 'ok: 2 processed',
        lastStatus: 'ok',
      },
    ]);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('[data-testid="cron-status-surveillance"]');
    expect(badge.textContent).toContain('OK');
    expect(badge.className).toContain('success');

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('0 7 * * *');
    expect(text).toContain('surveillance');
  });

  it('renders the sr-only status header from the translated columnLabels (F9), not a hardcoded "Status" string', () => {
    fixture.componentRef.setInput('crons', [
      {
        job: 'surveillance',
        cronExpression: '0 7 * * *',
        enabled: true,
        lastRunAt: '2026-07-14T07:00:00.000Z',
        lastResult: 'ok: 2 processed',
        lastStatus: 'ok',
      },
    ]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Estado');
    expect(fixture.nativeElement.textContent).not.toContain('Status');
  });

  it('renders sin-dato for a cron that never ran (lastRunAt null, lastStatus unknown)', () => {
    fixture.componentRef.setInput('crons', [
      {
        job: 'sourceHealthcheck',
        cronExpression: '*/15 * * * *',
        enabled: true,
        lastRunAt: null,
        lastResult: null,
        lastStatus: 'unknown',
      },
    ]);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector(
      '[data-testid="cron-status-sourceHealthcheck"]',
    );
    expect(badge.textContent).toContain('— sin dato');
    expect(fixture.nativeElement.textContent).toContain('— sin dato');
  });
});
