import { Service, signal } from '@angular/core';

/** Open state of the command palette, shared by the header trigger, the shortcut and the dialog. */
@Service()
export class CommandPaletteService {
  private readonly openState = signal(false);

  readonly isOpen = this.openState.asReadonly();

  open(): void {
    this.openState.set(true);
  }

  close(): void {
    this.openState.set(false);
  }

  toggle(): void {
    this.openState.update((isOpen) => !isOpen);
  }
}
