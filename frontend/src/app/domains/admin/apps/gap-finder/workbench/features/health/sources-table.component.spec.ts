import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GapFinderSourceRegistryHealthEnum } from '@src/src/app/aurora.types';
import { SourcesTable } from './sources-table.component';

const COLUMN_LABELS = {
  source: 'Fuente',
  type: 'Tipo',
  lastCheck: 'Último check',
  latency: 'Latencia',
  status: 'Estado',
};

const STATUS_LABELS = {
  StatusHealthy: 'Éxito',
  StatusDegraded: 'Degradado',
  StatusDown: 'Caído',
  StatusUnknown: '— sin dato',
};

const TYPE_LABELS = { FUNDAMENTALS: 'Fundamentales', FX: 'FX' };

describe('SourcesTable', () => {
  let fixture: ComponentFixture<SourcesTable>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [SourcesTable] }).compileComponents();
    fixture = TestBed.createComponent(SourcesTable);
    fixture.componentRef.setInput('columnLabels', COLUMN_LABELS);
    fixture.componentRef.setInput('statusLabels', STATUS_LABELS);
    fixture.componentRef.setInput('typeLabels', TYPE_LABELS);
    fixture.componentRef.setInput('noDataLabel', '— sin dato');
    fixture.componentRef.setInput('emptyMessage', 'No hay fuentes registradas.');
  });

  it('renders the empty message when there are no sources', () => {
    fixture.componentRef.setInput('sources', []);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('No hay fuentes registradas.');
  });

  it('renders a HEALTHY active source with the success badge, its type, and latency', () => {
    fixture.componentRef.setInput('sources', [
      {
        code: 'fmp',
        isActive: true,
        health: GapFinderSourceRegistryHealthEnum.HEALTHY,
        lastHealthcheck: '2026-07-14T10:00:00.000Z',
        lastLatencyMs: 250,
        capabilities: ['fundamentals', 'estimates'],
      },
    ]);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('[data-testid="source-status-fmp"]');
    expect(badge.textContent).toContain('Éxito');
    expect(badge.className).toContain('success');

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Fundamentales');
    expect(text).toContain('250 ms');
    expect(text).toContain('fmp');
  });

  it('renders "—" for latency on an inactive source even with a real stale latency reading (F2)', () => {
    fixture.componentRef.setInput('sources', [
      {
        code: 'fred',
        isActive: false,
        health: GapFinderSourceRegistryHealthEnum.HEALTHY,
        lastHealthcheck: '2026-07-14T10:00:00.000Z',
        lastLatencyMs: 250,
        capabilities: ['macro-series'],
      },
    ]);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).not.toContain('250 ms');
  });

  it('renders "—" for latency and sin-dato status for a never-checked, inactive source', () => {
    fixture.componentRef.setInput('sources', [
      {
        code: 'marketaux',
        isActive: false,
        health: GapFinderSourceRegistryHealthEnum.UNKNOWN,
        lastHealthcheck: null,
        lastLatencyMs: null,
        capabilities: [],
      },
    ]);
    fixture.detectChanges();

    const badge = fixture.nativeElement.querySelector('[data-testid="source-status-marketaux"]');
    expect(badge.textContent).toContain('— sin dato');

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('—');
  });
});
