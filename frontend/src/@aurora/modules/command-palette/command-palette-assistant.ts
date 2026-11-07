import type { Signal } from '@angular/core';

/**
 * Port: the assistant row of the palette.
 *
 * A package that ships an assistant binds it through `frontend.bindings` of its manifest. The
 * palette injects it as optional: with no binding there is no assistant row.
 */
export abstract class CommandPaletteAssistant {
  /** Runtime availability for this user (switch and permission), not wiring. */
  abstract readonly isAvailable: Signal<boolean>;

  /** Opens the assistant chat and asks the text. */
  abstract ask(text: string): void;
}
