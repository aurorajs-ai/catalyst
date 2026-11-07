import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CommandPaletteAssistant } from '@aurora/modules/command-palette';
import { ToolsAssistantService } from './tools-assistant.service';
import { ToolsCommandPaletteAssistant } from './tools-command-palette-assistant';

function setup(available = false) {
  const isAvailable = signal(available);
  const isPending = signal(false);
  const calls: string[] = [];
  const service = {
    isAvailable,
    isPending,
    open: vi.fn(() => calls.push('open')),
    ask: vi.fn((text: string) => calls.push(`ask:${text}`)),
  };
  TestBed.configureTestingModule({
    providers: [
      { provide: ToolsAssistantService, useValue: service },
      { provide: CommandPaletteAssistant, useClass: ToolsCommandPaletteAssistant },
    ],
  });
  return { adapter: TestBed.inject(CommandPaletteAssistant), isAvailable, isPending, calls };
}

describe('ToolsCommandPaletteAssistant', () => {
  it('is unavailable until the assistant service has loaded', async () => {
    const { adapter } = setup(true);

    // WHY: the service sits behind a dynamic import so its data-access stays out of the initial
    // bundle; until it resolves the availability is unknown, which reads as "not available".
    expect(adapter.isAvailable()).toBe(false);

    await vi.waitFor(() => expect(adapter.isAvailable()).toBe(true));
  });

  it('follows the availability of the assistant service once loaded', async () => {
    const { adapter, isAvailable, calls } = setup(false);
    // `ask` resolves only once the service has loaded, so its effect marks the load.
    adapter.ask('warm up');
    await vi.waitFor(() => expect(calls).toContain('open'));
    expect(adapter.isAvailable()).toBe(false);

    isAvailable.set(true);

    expect(adapter.isAvailable()).toBe(true);
  });

  it('opens the chat and then asks the text, even before the service has loaded', async () => {
    const { adapter, calls } = setup(true);

    adapter.ask('how do I create a key');

    await vi.waitFor(() => expect(calls).toEqual(['open', 'ask:how do I create a key']));
  });

  it('is unavailable while a turn is pending, so a question is never dropped', async () => {
    // WHY: `ToolsAssistantService.ask` ignores a question sent while a turn is pending, and the
    // chat input is private to its component, so the row is not offered instead.
    const { adapter, isPending } = setup(true);
    await vi.waitFor(() => expect(adapter.isAvailable()).toBe(true));

    isPending.set(true);
    expect(adapter.isAvailable()).toBe(false);

    isPending.set(false);
    expect(adapter.isAvailable()).toBe(true);
  });
});
