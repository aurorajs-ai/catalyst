import { computed, inject, Injectable, Injector, signal, type Signal } from '@angular/core';
import { CommandPaletteAssistant } from '@aurora/modules/command-palette/command-palette-assistant';
import type { ToolsAssistantService } from './tools-assistant.service';

/**
 * Binds the `tools` assistant to the palette's assistant row. The manifest imports this file from
 * the root providers, so it must not import the service statically: the service reaches the
 * generated resolvers, which import the whole `@aurora` barrel and would make it eager. The
 * service loads behind a dynamic import, like the chat in `ToolsHelpAssistantEntry`.
 */
@Injectable()
export class ToolsCommandPaletteAssistant extends CommandPaletteAssistant {
  private readonly loaded: Promise<ToolsAssistantService>;
  private readonly service = signal<ToolsAssistantService | null>(null);

  /**
   * False until the service loads: availability is unknown, so the row stays hidden. Also false
   * while a turn is pending: the service ignores a question sent then, and the palette would have
   * closed with the text lost.
   */
  readonly isAvailable: Signal<boolean> = computed(() => {
    const service = this.service();
    return !!service && service.isAvailable() && !service.isPending();
  });

  constructor() {
    super();
    const injector = inject(Injector);
    this.loaded = import('./tools-assistant.service').then((module) =>
      injector.get(module.ToolsAssistantService),
    );
    void this.loaded.then((service) => this.service.set(service));
  }

  /** `ask` alone does not open the chat, so the user would not see the question. */
  ask(text: string): void {
    void this.loaded.then((service) => {
      service.open();
      service.ask(text);
    });
  }
}
