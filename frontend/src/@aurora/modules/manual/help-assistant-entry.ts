import type { Type } from '@angular/core';

/**
 * Port: the one help-assistant component the admin layout renders, beside the manual help panel.
 *
 * A package binds it through `frontend.bindings` of its manifest
 * (`{ provide: HelpAssistantEntry, useClass: <adapter> }` in `aurora-port.providers.ts`). The
 * scaffold binds nothing, so the layout renders no assistant there.
 *
 * What does NOT belong here: any other layout element. Each one needs its own token. The last
 * binding wins (Angular resolves a token to its last provider), so an application has one assistant.
 */
export abstract class HelpAssistantEntry {
  abstract readonly component: Type<unknown>;
}
