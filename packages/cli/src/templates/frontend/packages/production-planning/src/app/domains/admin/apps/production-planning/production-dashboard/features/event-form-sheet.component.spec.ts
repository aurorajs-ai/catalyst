import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { beforeAll, describe, expect, it } from 'vitest';
import type { DashboardProcess, DashboardRoom } from '../data-access/production-dashboard.types';
import { EventFormSheetComponent, type NewEventSelection } from './event-form-sheet.component';

const processes = [
  { id: 'p1', name: 'Charging' },
  { id: 'p2', name: 'Cleaning' },
  { id: 'p3', name: 'Mixing' },
] as DashboardProcess[];
const rooms = [
  { id: 'r1', name: 'Clean room' },
  { id: 'r2', name: 'Annex' },
] as DashboardRoom[];

async function openSheet() {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { en: {} },
        translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
      }),
    ],
  });
  const fixture = TestBed.createComponent(EventFormSheetComponent);
  fixture.componentRef.setInput('processes', processes);
  fixture.componentRef.setInput('rooms', rooms);
  fixture.componentRef.setInput('open', true);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture;
}

async function type(fixture: Awaited<ReturnType<typeof openSheet>>, id: string, text: string) {
  const input = document.body.querySelector<HTMLInputElement>(`#${id}`)!;
  input.click();
  // Append to the current text, like real typing: a prefilled value must not be replaced.
  input.value += text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  fixture.detectChanges();
  await fixture.whenStable();
  return Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]'))
    .filter((el) => !el.hasAttribute('data-hidden'))
    .map((el) => el.textContent?.trim());
}

describe('EventFormSheetComponent search', () => {
  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => undefined;
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  it('keeps only the processes whose name starts with the typed text, ignoring case', async () => {
    const fixture = await openSheet();
    expect(await type(fixture, 'event-process', 'c')).toEqual(['Charging', 'Cleaning']);
  });

  it('does not match the typed text in the middle of a room name', async () => {
    const fixture = await openSheet();
    // "Clean room" contains "an" but does not start with it; "Annex" starts with it.
    expect(await type(fixture, 'event-room', 'an')).toEqual(['Annex']);
  });

  it('lists only the rooms: "No room" is the empty value, not an option', async () => {
    const fixture = await openSheet();
    expect(await type(fixture, 'event-room', '')).toEqual(['Clean room', 'Annex']);
  });

  it('shows an empty room input (placeholder) when no room is selected and filters by prefix', async () => {
    const fixture = await openSheet();
    const input = document.body.querySelector<HTMLInputElement>('#event-room')!;
    expect(input.value).toBe('');
    expect(input.placeholder).toBe('production-planning.dashboard.NoRoom');
    expect(await type(fixture, 'event-room', 'c')).toEqual(['Clean room']);
  });
});

describe('EventFormSheetComponent selection', () => {
  beforeAll(() => {
    Element.prototype.scrollIntoView ??= () => undefined;
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  });

  async function choose(fixture: Awaited<ReturnType<typeof openSheet>>, id: string, label: string) {
    const input = document.body.querySelector<HTMLInputElement>(`#${id}`)!;
    input.click();
    fixture.detectChanges();
    await fixture.whenStable();
    const option = Array.from(document.body.querySelectorAll<HTMLElement>('[role="option"]')).find(
      (el) => el.textContent?.trim() === label,
    )!;
    option.click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  function create(fixture: Awaited<ReturnType<typeof openSheet>>): NewEventSelection[] {
    const emitted: NewEventSelection[] = [];
    fixture.componentInstance.createRequested.subscribe((value) => emitted.push(value));
    const button = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find(
      (el) => el.textContent?.includes('production-planning.dashboard.CreateEvent'),
    )!;
    button.click();
    return emitted;
  }

  it('emits the chosen process id when the create button is pressed', async () => {
    const fixture = await openSheet();
    await choose(fixture, 'event-process', 'Cleaning');
    expect(create(fixture)).toEqual([{ processId: 'p2', roomId: null, equipmentId: null }]);
  });

  it('emits the chosen room id when the create button is pressed', async () => {
    const fixture = await openSheet();
    await choose(fixture, 'event-process', 'Mixing');
    await choose(fixture, 'event-room', 'Annex');
    expect(create(fixture)).toEqual([{ processId: 'p3', roomId: 'r2', equipmentId: null }]);
  });

  it('emits roomId null and empties the room input after clearing a chosen room', async () => {
    const fixture = await openSheet();
    await choose(fixture, 'event-process', 'Mixing');
    await choose(fixture, 'event-room', 'Annex');
    const clear = document.body.querySelector<HTMLButtonElement>(
      '[aria-label="production-planning.dashboard.ClearRoom"]',
    )!;
    clear.click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.body.querySelector<HTMLInputElement>('#event-room')!.value).toBe('');
    expect(create(fixture)).toEqual([{ processId: 'p3', roomId: null, equipmentId: null }]);
  });
});
