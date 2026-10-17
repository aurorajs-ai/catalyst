import { LiveAnnouncer } from '@angular/cdk/a11y';
import { OverlayContainer } from '@angular/cdk/overlay';
import '@angular/compiler';
import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { form, FormField } from '@angular/forms/signals';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { StringList } from './string-list.component';

// ─── Helpers ─────────────────────────────────────────────────────────────────

const flush = async (fixture: ComponentFixture<unknown>): Promise<void> => {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
};

/** Finds a test id in the component tree or in the CDK overlay (the dialog is portalled there). */
const find = <T extends HTMLElement = HTMLElement>(
  fixture: ComponentFixture<unknown>,
  id: string,
): T | null => {
  const selector = `[data-testid="string-list-${id}"]`;
  const overlay = TestBed.inject(OverlayContainer).getContainerElement();

  return (
    (fixture.nativeElement as HTMLElement).querySelector<T>(selector) ??
    overlay.querySelector<T>(selector)
  );
};

const findAll = <T extends HTMLElement = HTMLElement>(
  fixture: ComponentFixture<unknown>,
  id: string,
): T[] => {
  const selector = `[data-testid="string-list-${id}"]`;
  const overlay = TestBed.inject(OverlayContainer).getContainerElement();
  const scope = overlay.querySelector(selector) ? overlay : (fixture.nativeElement as HTMLElement);

  return Array.from(scope.querySelectorAll<T>(selector));
};

const rowValues = (fixture: ComponentFixture<unknown>): string[] =>
  findAll(fixture, 'row').map((row) => row.dataset['value'] ?? '');

const text = (element: HTMLElement | null): string =>
  (element?.textContent ?? '').replace(/\s+/g, ' ').trim();

const type = async (fixture: ComponentFixture<unknown>, value: string): Promise<void> => {
  const input = find<HTMLInputElement>(fixture, 'search') as HTMLInputElement;

  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await flush(fixture);
};

const press = async (
  fixture: ComponentFixture<unknown>,
  target: HTMLElement,
  key: string,
  init: KeyboardEventInit = {},
): Promise<KeyboardEvent> => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });

  target.dispatchEvent(event);
  await flush(fixture);

  return event;
};

const click = async (
  fixture: ComponentFixture<unknown>,
  element: HTMLElement | null,
): Promise<void> => {
  if (!element) {
    throw new Error('click target not found');
  }

  element.click();
  await flush(fixture);
};

const paste = async (
  fixture: ComponentFixture<unknown>,
  target: HTMLElement,
  clipboard: string,
): Promise<Event> => {
  const event = new Event('paste', { bubbles: true, cancelable: true });

  Object.defineProperty(event, 'clipboardData', { value: { getData: () => clipboard } });
  target.dispatchEvent(event);
  await flush(fixture);

  return event;
};

// ─── Host with a Signal Form ──────────────────────────────────────────────────

@Component({
  imports: [StringList, FormField],
  template: `
    <au-string-list
      [formField]="signalForm.tags"
      label="Tags"
      mode="dialog"
    />
  `,
})
class FormHost {
  readonly model = signal({ tags: ['a', 'b'] });
  readonly signalForm = form(this.model);
}

// ─── Host with a dialog that contains the list ───────────────────────────────

@Component({
  imports: [StringList, HlmDialogImports],
  template: `
    <hlm-dialog [state]="hostOpen() ? 'open' : 'closed'">
      <hlm-dialog-content
        *hlmDialogPortal="let ctx"
        data-testid="host-dialog"
      >
        <p>Host dialog</p>
        <au-string-list
          [(value)]="tags"
          label="Tags"
        />
      </hlm-dialog-content>
    </hlm-dialog>
  `,
})
class StackedHost {
  readonly hostOpen = signal(true);
  readonly tags = signal(['a', 'b']);
}

// ─── Suite ────────────────────────────────────────────────────────────────────

describe('StringList', () => {
  let fixture: ComponentFixture<StringList>;
  let component: StringList;

  const setup = async (inputs: Record<string, unknown> = {}): Promise<void> => {
    fixture = TestBed.createComponent(StringList);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('label', 'Redirect URIs');
    fixture.componentRef.setInput('value', ['a', 'b', 'c']);

    for (const [name, value] of Object.entries(inputs)) {
      fixture.componentRef.setInput(name, value);
    }

    await flush(fixture);
  };

  const open = async (): Promise<void> => {
    await click(fixture, find(fixture, 'trigger'));
  };

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [StringList, FormHost] });
  });

  // ─── Value control ─────────────────────────────────────────────────────────

  describe('Signal Forms value control', () => {
    it('shows the field value and writes the applied list back, marking the field touched', async () => {
      const hostFixture = TestBed.createComponent(FormHost);

      await flush(hostFixture);
      expect(text(find(hostFixture, 'trigger'))).toContain('2 items in the list');

      await click(hostFixture, find(hostFixture, 'trigger'));
      await type(hostFixture, 'c');
      await press(hostFixture, find(hostFixture, 'search') as HTMLElement, 'Enter');
      await click(hostFixture, find(hostFixture, 'apply'));

      expect(hostFixture.componentInstance.model().tags).toEqual(['a', 'b', 'c']);
      expect(hostFixture.componentInstance.signalForm.tags().touched()).toBe(true);
    });

    it('works with the plain [value] + (valueChange) pair', async () => {
      await setup();
      const emitted: string[][] = [];

      component.value.subscribe((next) => emitted.push(next));
      await open();
      await type(fixture, 'd');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');
      await click(fixture, find(fixture, 'apply'));

      expect(emitted).toEqual([['a', 'b', 'c', 'd']]);
    });

    it.each([
      ['disabled', { disabled: true }],
      ['readonly', { readonly: true }],
    ])('renders the View trigger and a view-only dialog when %s', async (_name, inputs) => {
      await setup(inputs);

      expect(text(find(fixture, 'trigger-action'))).toBe('View');
      expect(find(fixture, 'trigger-wrapper')?.className).toContain('bg-muted');

      await open();
      await type(fixture, 'zzz');

      expect(find(fixture, 'search')).not.toBeNull();
      expect(find(fixture, 'add-row')).toBeNull();
      expect(find(fixture, 'bulk-toggle')).toBeNull();
      expect(find(fixture, 'remove')).toBeNull();
      expect(find(fixture, 'footer')).toBeNull();
      expect(find(fixture, 'apply')).toBeNull();
    });

    it('does not add on Enter when view-only', async () => {
      await setup({ readonly: true });
      await open();
      await type(fixture, 'zzz');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');

      expect(component.value()).toEqual(['a', 'b', 'c']);
    });

    it('adds the destructive border when invalid', async () => {
      await setup({ invalid: true });

      expect(find(fixture, 'trigger-wrapper')?.className).toContain('border-destructive');
    });

    it('shows the empty state with a dashed border', async () => {
      await setup({ value: [] });

      expect(text(find(fixture, 'trigger'))).toContain('No items in the list');
      expect(find(fixture, 'trigger-wrapper')?.className).toContain('border-dashed');
    });

    it('names the trigger with the label and the item count', async () => {
      await setup({ label: 'Tags', value: ['a', 'b'] });

      expect(find(fixture, 'trigger')?.getAttribute('aria-label')).toBe(
        'Tags: 2 items in the list',
      );
    });

    it('previews the first two values and the rest as a count', async () => {
      await setup({ value: ['a', 'b', 'c', 'd'] });

      expect(text(find(fixture, 'trigger'))).toContain('a, b and 2 more');
    });
  });

  // ─── Dialog mode ───────────────────────────────────────────────────────────

  describe('dialog mode', () => {
    it('marks an existing entry as pending removal with Undo and leaves the value untouched', async () => {
      await setup();
      await open();
      await click(fixture, findAll(fixture, 'remove')[0]);

      const row = findAll(fixture, 'row')[0];

      expect(row.querySelector('.line-through')).not.toBeNull();
      expect(row.querySelector('[data-testid="string-list-undo"]')).not.toBeNull();
      expect(text(find(fixture, 'footer-summary'))).toBe('1 removed');
      expect(component.value()).toEqual(['a', 'b', 'c']);

      await click(fixture, row.querySelector('[data-testid="string-list-undo"]'));

      expect(findAll(fixture, 'row')[0].querySelector('.line-through')).toBeNull();
      expect(text(find(fixture, 'footer-summary'))).toBe('No changes');
    });

    it('drops an entry added in the same session directly', async () => {
      await setup();
      await open();
      await type(fixture, 'z');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');

      const added = findAll(fixture, 'row')[0];

      expect(added.dataset['value']).toBe('z');
      expect(added.querySelector('[data-testid="string-list-new"]')).not.toBeNull();

      await click(fixture, added.querySelector('[data-testid="string-list-remove"]'));

      expect(rowValues(fixture)).toEqual(['a', 'b', 'c']);
    });

    it('restores every pending removal with Restore removed', async () => {
      await setup();
      await open();
      await click(fixture, findAll(fixture, 'remove')[0]);
      await click(fixture, findAll(fixture, 'remove')[0]);
      await click(fixture, find(fixture, 'restore-all'));

      expect(findAll(fixture, 'undo')).toHaveLength(0);
      expect(find(fixture, 'restore-all')).toBeNull();
    });

    it('disables Apply with the No changes summary until the draft differs', async () => {
      await setup();
      await open();

      expect(text(find(fixture, 'footer-summary'))).toBe('No changes');
      expect((find(fixture, 'apply') as HTMLButtonElement).disabled).toBe(true);

      await click(fixture, findAll(fixture, 'remove')[0]);

      expect((find(fixture, 'apply') as HTMLButtonElement).disabled).toBe(false);
    });

    it('commits the draft without the removed entries on Apply', async () => {
      await setup();
      await open();
      await click(fixture, findAll(fixture, 'remove')[1]);
      await click(fixture, find(fixture, 'apply'));

      expect(component.value()).toEqual(['a', 'c']);
      expect(find(fixture, 'dialog')).toBeNull();
    });

    it('summarises added and removed counts in the footer', async () => {
      await setup();
      await open();
      await type(fixture, 'x');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');
      await click(fixture, findAll(fixture, 'remove')[2]);

      expect(text(find(fixture, 'footer-summary'))).toBe('1 added · 1 removed');
    });

    it('discards the draft on Cancel', async () => {
      await setup();
      await open();
      await type(fixture, 'z');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');
      await click(fixture, findAll(fixture, 'remove')[1]);
      await click(fixture, find(fixture, 'cancel'));

      expect(component.value()).toEqual(['a', 'b', 'c']);
      expect(find(fixture, 'dialog')).toBeNull();
    });

    it('discards the draft on Escape and starts the next session from the stored value', async () => {
      await setup();
      await open();
      await click(fixture, findAll(fixture, 'remove')[0]);
      await press(fixture, find(fixture, 'dialog') as HTMLElement, 'Escape');

      expect(find(fixture, 'dialog')).toBeNull();
      expect(component.value()).toEqual(['a', 'b', 'c']);

      await open();

      expect(findAll(fixture, 'undo')).toHaveLength(0);
    });

    it('discards the draft on the close button', async () => {
      await setup();
      await open();
      await click(fixture, findAll(fixture, 'remove')[0]);
      await click(
        fixture,
        (find(fixture, 'dialog') as HTMLElement).querySelector('[hlmDialogClose], button.absolute'),
      );

      expect(find(fixture, 'dialog')).toBeNull();
      expect(component.value()).toEqual(['a', 'b', 'c']);
    });
  });

  // ─── Adding ────────────────────────────────────────────────────────────────

  describe('adding entries', () => {
    it('keeps stored indexes and lists the new entry first with the New badge', async () => {
      await setup({ value: ['a', 'b'] });
      await open();
      await type(fixture, 'z');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');

      expect(rowValues(fixture)).toEqual(['z', 'a', 'b']);
      expect(
        findAll(fixture, 'row')[0].querySelector('[data-testid="string-list-new"]'),
      ).not.toBeNull();

      await click(fixture, find(fixture, 'apply'));

      expect(component.value()).toEqual(['a', 'b', 'z']);
    });

    it('rejects a duplicate keeping the text and showing the duplicate message', async () => {
      await setup();
      await open();
      await type(fixture, 'a');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');

      expect((find(fixture, 'search') as HTMLInputElement).value).toBe('a');
      expect(text(find(fixture, 'error'))).toBe('«a» is already in the list.');

      await type(fixture, '');

      expect(rowValues(fixture)).toEqual(['a', 'b', 'c']);
    });

    it('shows the validator message verbatim and does not add the value', async () => {
      await setup({ validator: (value: string) => (value === 'bad' ? 'Not a valid URI.' : null) });
      await open();
      await type(fixture, 'bad');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');

      expect(text(find(fixture, 'error'))).toBe('Not a valid URI.');

      await type(fixture, '');

      expect(rowValues(fixture)).toEqual(['a', 'b', 'c']);
    });

    it('adds a comma-separated text as one entry when bulkAdd is false', async () => {
      await setup({ bulkAdd: false });
      await open();

      expect(find(fixture, 'bulk-toggle')).toBeNull();

      await type(fixture, 'x,y');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');

      expect(rowValues(fixture)[0]).toBe('x,y');
    });

    it('clears the native input at once when text and Enter arrive before a change detection', async () => {
      await setup();
      await open();

      const input = find<HTMLInputElement>(fixture, 'search') as HTMLInputElement;
      const typeAndEnter = (text: string) => {
        // Like a user typing: the text lands after whatever the box still holds.
        input.value += text;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      };

      typeAndEnter('alpha');

      // No detectChanges/whenStable here: the `[value]` binding has not been re-evaluated yet.
      expect(input.value).toBe('');

      typeAndEnter('beta');
      await flush(fixture);

      expect(input.value).toBe('');
      expect(rowValues(fixture)).toEqual(['beta', 'alpha', 'a', 'b', 'c']);
    });

    it('adds several values pasted into the search box and reports the outcome', async () => {
      await setup();
      await open();

      const event = await paste(fixture, find(fixture, 'search') as HTMLElement, 'x\ny\na');

      expect(event.defaultPrevented).toBe(true);
      expect(rowValues(fixture)).toEqual(['x', 'y', 'a', 'b', 'c']);
      expect(text(find(fixture, 'info'))).toBe('2 items added · 1 duplicate ignored.');
      expect((find(fixture, 'search') as HTMLInputElement).value).toBe('');
    });

    it('lets a single pasted value land in the input as typed text', async () => {
      await setup();
      await open();

      const event = await paste(fixture, find(fixture, 'search') as HTMLElement, 'only-one');

      expect(event.defaultPrevented).toBe(false);
      expect(rowValues(fixture)).toEqual(['a', 'b', 'c']);
    });

    it('adds the values typed in the bulk textarea and returns to the list with the message', async () => {
      await setup();
      await open();
      await click(fixture, find(fixture, 'bulk-toggle'));

      const area = find<HTMLTextAreaElement>(fixture, 'bulk-text') as HTMLTextAreaElement;

      area.value = 'x\ny, a';
      area.dispatchEvent(new Event('input', { bubbles: true }));
      await flush(fixture);

      expect(text(find(fixture, 'bulk-stats'))).toBe('3 items detected · 1 already in the list');

      await click(fixture, find(fixture, 'bulk-submit'));

      expect(find(fixture, 'bulk-text')).toBeNull();
      expect(rowValues(fixture)).toEqual(['x', 'y', 'a', 'b', 'c']);
      expect(text(find(fixture, 'info'))).toBe('2 items added · 1 duplicate ignored.');
    });

    it('commits a sorted array when alphabetical', async () => {
      await setup({ value: ['b', 'd'], alphabetical: true });
      await open();
      await type(fixture, 'c');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');
      await click(fixture, find(fixture, 'apply'));

      expect(component.value()).toEqual(['b', 'c', 'd']);
    });

    it('inserts at the start when insertPosition is start', async () => {
      await setup({ value: ['a', 'b'], insertPosition: 'start' });
      await open();
      await type(fixture, 'z');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');
      await click(fixture, find(fixture, 'apply'));

      expect(component.value()).toEqual(['z', 'a', 'b']);
    });
  });

  // ─── Search ────────────────────────────────────────────────────────────────

  describe('search clear button', () => {
    it('shows only while the search box has text', async () => {
      await setup();
      await open();

      expect(find(fixture, 'search-clear')).toBeNull();

      await type(fixture, 'a');

      expect(find(fixture, 'search-clear')).not.toBeNull();

      await type(fixture, '');

      expect(find(fixture, 'search-clear')).toBeNull();
    });

    it('is named by the clearSearch text', async () => {
      await setup({ translations: { clearSearch: 'Borrar búsqueda' } });
      await open();
      await type(fixture, 'a');

      expect(find(fixture, 'search-clear')?.getAttribute('aria-label')).toBe('Borrar búsqueda');
    });

    it('clears the text, the messages and the filter, and refocuses the input', async () => {
      await setup();
      await open();
      await type(fixture, 'a');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');

      expect(find(fixture, 'error')).not.toBeNull();
      expect(rowValues(fixture)).toEqual(['a']);

      await click(fixture, find(fixture, 'search-clear'));

      const input = find<HTMLInputElement>(fixture, 'search') as HTMLInputElement;

      expect(input.value).toBe('');
      expect(find(fixture, 'error')).toBeNull();
      expect(find(fixture, 'info')).toBeNull();
      expect(rowValues(fixture)).toEqual(['a', 'b', 'c']);
      expect(document.activeElement).toBe(input);
    });

    it('works inline too', async () => {
      await setup({ mode: 'inline' });
      await click(fixture, find(fixture, 'header'));
      await type(fixture, 'b');
      await click(fixture, find(fixture, 'search-clear'));

      expect((find(fixture, 'search') as HTMLInputElement).value).toBe('');
      expect(rowValues(fixture)).toEqual(['a', 'b', 'c']);
    });
  });

  describe('search', () => {
    it('filters case-insensitively and reports matches of the total', async () => {
      await setup({ value: ['Staging-1', 'prod', 'staging-2', 'dev'] });
      await open();
      await type(fixture, 'STAGING');

      expect(rowValues(fixture)).toEqual(['Staging-1', 'staging-2']);
      expect(text(find(fixture, 'meta'))).toContain('2 matches of 4');
    });

    it('offers the Add row for a missing value and not for an existing one', async () => {
      await setup();
      await open();
      await type(fixture, 'zzz');

      expect(text(find(fixture, 'add-row'))).toContain('Add «zzz»');

      await type(fixture, 'a');

      expect(find(fixture, 'add-row')).toBeNull();
    });

    it('hides the Add row when every value of a multi-entry text already exists', async () => {
      await setup();
      await open();
      await type(fixture, 'a, b');

      expect(find(fixture, 'add-row')).toBeNull();

      await type(fixture, 'a, zzz');

      expect(find(fixture, 'add-row')).not.toBeNull();
    });

    it('shows the empty-result text when nothing matches an existing value search', async () => {
      await setup({ value: ['a'] });
      await open();
      await type(fixture, 'zzz');

      expect(rowValues(fixture)).toEqual([]);
      expect(text(find(fixture, 'dialog'))).toContain('No item matches the search.');
    });
  });

  // ─── Inline mode ───────────────────────────────────────────────────────────

  describe('inline mode', () => {
    const expand = async (): Promise<void> => {
      await click(fixture, find(fixture, 'header'));
    };

    it('writes the value at once on add', async () => {
      await setup({ mode: 'inline' });
      await expand();
      await type(fixture, 'd');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');

      expect(component.value()).toEqual(['a', 'b', 'c', 'd']);
      expect(rowValues(fixture)[0]).toBe('d');
    });

    it('removes at once and offers a single-level undo that restores the original index', async () => {
      await setup({ mode: 'inline', value: ['a', 'b', 'c'] });
      await expand();
      await click(fixture, findAll(fixture, 'remove')[1]);

      expect(component.value()).toEqual(['a', 'c']);
      expect(text(find(fixture, 'undo-bar'))).toContain('Removed «b»');

      await click(fixture, find(fixture, 'undo-bar-action'));

      expect(component.value()).toEqual(['a', 'b', 'c']);
      expect(find(fixture, 'undo-bar')).toBeNull();
    });

    it('drops the undo bar when another entry is added', async () => {
      await setup({ mode: 'inline' });
      await expand();
      await click(fixture, findAll(fixture, 'remove')[0]);

      expect(find(fixture, 'undo-bar')).not.toBeNull();

      await type(fixture, 'q');
      await press(fixture, find(fixture, 'search') as HTMLElement, 'Enter');

      expect(find(fixture, 'undo-bar')).toBeNull();
    });

    it('renders the item count in the header and toggles the panel', async () => {
      await setup({ mode: 'inline' });

      expect(text(find(fixture, 'header'))).toContain('3 items in the list');
      expect(find(fixture, 'search')).toBeNull();

      await expand();

      expect(find(fixture, 'search')).not.toBeNull();
    });

    it('is view-only when readonly', async () => {
      await setup({ mode: 'inline', readonly: true });
      await expand();

      expect(find(fixture, 'remove')).toBeNull();
      expect(find(fixture, 'bulk-toggle')).toBeNull();
    });
  });

  // ─── Texts ─────────────────────────────────────────────────────────────────

  describe('translations', () => {
    it('merges a partial translations object over the English defaults', async () => {
      await setup({ translations: { apply: 'Aplicar' } });
      await open();
      await click(fixture, findAll(fixture, 'remove')[0]);

      expect(text(find(fixture, 'apply'))).toBe('Aplicar');
      expect(text(find(fixture, 'cancel'))).toBe('Cancel');
    });

    it('uses count texts as functions of the value length', async () => {
      await setup({
        value: Array.from({ length: 26 }, (_, index) => `v${index}`),
        translations: { itemsInList: (n: number) => `${n} elementos en el listado` },
      });

      expect(text(find(fixture, 'trigger'))).toContain('26 elementos en el listado');
    });

    it('uses the label as the dialog title', async () => {
      await setup({ label: 'Allowed scopes' });
      await open();

      expect(text(find(fixture, 'dialog'))).toContain('Allowed scopes');
    });
  });

  // ─── Option rules ──────────────────────────────────────────────────────────

  describe('sortable and alphabetical', () => {
    it('renders handles when sortable', async () => {
      await setup({ sortable: true });
      await open();

      expect(findAll(fixture, 'handle')).toHaveLength(3);
    });

    it('renders no handle and warns once when alphabetical and sortable are both on', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      await setup({ sortable: true, alphabetical: true });
      await open();
      await type(fixture, 'q');
      await type(fixture, '');

      expect(findAll(fixture, 'handle')).toHaveLength(0);
      expect(warn).toHaveBeenCalledTimes(1);

      warn.mockRestore();
    });
  });

  // ─── Reordering ────────────────────────────────────────────────────────────

  describe('reordering with sortable', () => {
    const many = Array.from({ length: 26 }, (_, index) => `v${index + 1}`);

    const altArrow = (fixture: ComponentFixture<unknown>, handle: HTMLElement, key: string) =>
      press(fixture, handle, key, { altKey: true });

    it('moves the entry with Alt+ArrowDown and announces the new position', async () => {
      await setup({ sortable: true, value: many });
      const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');

      await open();
      await altArrow(fixture, findAll(fixture, 'handle')[1], 'ArrowDown');

      expect(rowValues(fixture).slice(0, 4)).toEqual(['v1', 'v3', 'v2', 'v4']);
      expect(announce).toHaveBeenCalledWith('Moved to position 3 of 26');
      expect(document.activeElement).toBe(findAll(fixture, 'handle')[2]);
      expect(component.value()).toEqual(many);

      await click(fixture, find(fixture, 'apply'));

      expect(component.value().slice(0, 4)).toEqual(['v1', 'v3', 'v2', 'v4']);
    });

    it('moves up with Alt+ArrowUp and ignores moves past either end', async () => {
      await setup({ sortable: true, value: ['a', 'b', 'c'] });
      const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');

      await open();
      await altArrow(fixture, findAll(fixture, 'handle')[0], 'ArrowUp');

      expect(rowValues(fixture)).toEqual(['a', 'b', 'c']);
      expect(announce).not.toHaveBeenCalled();

      await altArrow(fixture, findAll(fixture, 'handle')[2], 'ArrowUp');

      expect(rowValues(fixture)).toEqual(['a', 'c', 'b']);
      expect(announce).toHaveBeenCalledWith('Moved to position 2 of 3');
    });

    it('ignores a plain arrow key', async () => {
      await setup({ sortable: true, value: ['a', 'b', 'c'] });
      await open();
      await press(fixture, findAll(fixture, 'handle')[0], 'ArrowDown');

      expect(rowValues(fixture)).toEqual(['a', 'b', 'c']);
    });

    it('says the order changed when a reorder is the only change', async () => {
      await setup({ sortable: true, value: ['a', 'b', 'c'] });
      await open();

      expect(text(find(fixture, 'footer-summary'))).toBe('No changes');

      await altArrow(fixture, findAll(fixture, 'handle')[0], 'ArrowDown');

      expect(text(find(fixture, 'footer-summary'))).toBe('Order changed');
      expect((find(fixture, 'apply') as HTMLButtonElement).disabled).toBe(false);
    });

    it('lists only the counts when entries were also added or removed', async () => {
      await setup({ sortable: true, value: ['a', 'b', 'c'] });
      await open();
      await altArrow(fixture, findAll(fixture, 'handle')[0], 'ArrowDown');
      await click(fixture, findAll(fixture, 'remove')[0]);

      expect(text(find(fixture, 'footer-summary'))).toBe('1 removed');
    });

    it('does nothing while a search is active', async () => {
      await setup({ sortable: true, value: ['aa', 'ab', 'b'] });
      const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');

      await open();
      await type(fixture, 'a');
      await altArrow(fixture, findAll(fixture, 'handle')[0], 'ArrowDown');

      expect(rowValues(fixture)).toEqual(['aa', 'ab']);
      expect(announce).not.toHaveBeenCalled();
      expect(find(fixture, 'list')?.classList.contains('cdk-drop-list-disabled')).toBe(true);

      await type(fixture, '');

      expect(rowValues(fixture)).toEqual(['aa', 'ab', 'b']);
    });

    it('wires CDK drag and drop on the list, the rows and the handles', async () => {
      await setup({ sortable: true, value: ['a', 'b'] });
      await open();

      expect(find(fixture, 'list')?.classList.contains('cdk-drop-list')).toBe(true);
      expect(find(fixture, 'list')?.classList.contains('cdk-drop-list-disabled')).toBe(false);
      expect(findAll(fixture, 'row')[0].classList.contains('cdk-drag')).toBe(true);
      expect(findAll(fixture, 'handle')[0].classList.contains('cdk-drag-handle')).toBe(true);
    });

    it('applies a drop to the draft in dialog mode', async () => {
      await setup({ sortable: true, value: ['a', 'b', 'c'] });
      await open();
      // biome-ignore lint/suspicious/noExplicitAny: invoke the protected CDK drop handler
      (component as any).onDrop({ previousIndex: 0, currentIndex: 2 });
      await flush(fixture);

      expect(rowValues(fixture)).toEqual(['b', 'c', 'a']);
      expect(component.value()).toEqual(['a', 'b', 'c']);

      await click(fixture, find(fixture, 'apply'));

      expect(component.value()).toEqual(['b', 'c', 'a']);
    });

    it('writes the value at once in inline mode', async () => {
      await setup({ mode: 'inline', sortable: true, value: ['a', 'b', 'c'] });
      const announce = vi.spyOn(TestBed.inject(LiveAnnouncer), 'announce');

      await click(fixture, find(fixture, 'header'));
      await altArrow(fixture, findAll(fixture, 'handle')[0], 'ArrowDown');

      expect(component.value()).toEqual(['b', 'a', 'c']);
      expect(announce).toHaveBeenCalledWith('Moved to position 2 of 3');
    });
  });

  // ─── Stacked dialogs ───────────────────────────────────────────────────────

  describe('stacked dialogs', () => {
    const container = (): HTMLElement => TestBed.inject(OverlayContainer).getContainerElement();
    const backdrops = (): HTMLElement[] =>
      Array.from(container().querySelectorAll<HTMLElement>('.cdk-overlay-backdrop'));
    const hostDialog = (): HTMLElement | null =>
      container().querySelector<HTMLElement>('[data-testid="host-dialog"]');

    /** A real pointer interaction: the CDK outside-click dispatcher needs pointerdown then click. */
    const pointerClick = async (
      target: HTMLElement,
      fixture: ComponentFixture<unknown>,
    ): Promise<void> => {
      target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      target.click();
      await flush(fixture);
    };

    const openNested = async (): Promise<ComponentFixture<StackedHost>> => {
      const hostFixture = TestBed.createComponent(StackedHost);

      await flush(hostFixture);
      await click(hostFixture, find(hostFixture, 'trigger'));
      await type(hostFixture, 'z');
      await press(hostFixture, find(hostFixture, 'search') as HTMLElement, 'Enter');

      expect(find(hostFixture, 'dialog')).not.toBeNull();
      expect(hostDialog()).not.toBeNull();

      return hostFixture;
    };

    it('closes only the list dialog when its backdrop is clicked inside a host dialog', async () => {
      const hostFixture = await openNested();

      // The topmost backdrop belongs to the list dialog: it is what the user clicks "outside".
      await pointerClick(backdrops().at(-1) as HTMLElement, hostFixture);

      expect(find(hostFixture, 'dialog')).toBeNull();
      expect(hostDialog()).not.toBeNull();
      expect(hostFixture.componentInstance.tags()).toEqual(['a', 'b']);
    });

    it('closes only the list dialog on Escape inside a host dialog', async () => {
      const hostFixture = await openNested();

      await press(hostFixture, find(hostFixture, 'dialog') as HTMLElement, 'Escape');

      expect(find(hostFixture, 'dialog')).toBeNull();
      expect(hostDialog()).not.toBeNull();
    });

    it('closes the host dialog once the list dialog is gone and its own backdrop is clicked', async () => {
      const hostFixture = await openNested();

      await click(hostFixture, find(hostFixture, 'cancel'));
      await pointerClick(backdrops().at(-1) as HTMLElement, hostFixture);

      expect(hostDialog()).toBeNull();
    });

    it('closes on a backdrop click when no other dialog is open', async () => {
      await setup();
      await open();

      expect(backdrops()).toHaveLength(1);

      await pointerClick(backdrops()[0], fixture);

      expect(find(fixture, 'dialog')).toBeNull();
      expect(component.value()).toEqual(['a', 'b', 'c']);
    });
  });
});
