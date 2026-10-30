/**
 * Registration of the queue-manager widgets, same strategy as `reporting.widgets.spec.ts`:
 * read `AURORA_WIDGET` from a minimal TestBed and mirror the catalog's own `filterWidgets`.
 */
import '@angular/compiler';
import { inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AURORA_WIDGET, filterWidgets } from '@aurora';
import { QueueLoadHistoryWidgetComponent } from './queue-load-history.widget';
import { QueueLoadWidgetComponent } from './queue-load.widget';
import { queueManagerWidgetProviders } from './queue-manager.widgets';

function collectWidgets() {
  return TestBed.runInInjectionContext(() => inject(AURORA_WIDGET, { optional: true }) ?? []);
}

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [...queueManagerWidgetProviders] });
});

describe('queueManagerWidgetProviders', () => {
  it('registers exactly the two queue load widgets', () => {
    const ids = collectWidgets().map((w) => w.id);

    expect(ids).toEqual(['queue-manager.queue-load', 'queue-manager.queue-load-history']);
  });

  it.each(['queue-manager.queue-load', 'queue-manager.queue-load-history'])(
    '%s gates on queue-manager.read and sits in the system tab',
    (id) => {
      const widget = collectWidgets().find((w) => w.id === id)!;

      expect(widget.permission).toBe('queue-manager.read');
      expect(widget.category).toBe('system');
    },
  );

  it('uses the dashboard-scope translation keys', () => {
    const byId = (id: string) => collectWidgets().find((w) => w.id === id)!;

    expect(byId('queue-manager.queue-load').translation).toBe(
      'dashboard.widgets.queueManager.QueueLoad',
    );
    expect(byId('queue-manager.queue-load').description).toBe(
      'dashboard.widgets.queueManager.QueueLoadDescription',
    );
    expect(byId('queue-manager.queue-load-history').translation).toBe(
      'dashboard.widgets.queueManager.QueueLoadHistory',
    );
    expect(byId('queue-manager.queue-load-history').description).toBe(
      'dashboard.widgets.queueManager.QueueLoadHistoryDescription',
    );
  });

  it('offers the widgets only to sessions holding queue-manager.read', () => {
    const widgets = [...collectWidgets()];

    expect(filterWidgets(widgets, ['queue-manager.read'], true)).toHaveLength(2);
    expect(filterWidgets(widgets, ['iam.account.get'], true)).toHaveLength(0);
  });

  it('loads each component lazily', async () => {
    const [load, history] = collectWidgets();

    expect(await load.component()).toBe(QueueLoadWidgetComponent);
    expect(await history.component()).toBe(QueueLoadHistoryWidgetComponent);
  });
});
