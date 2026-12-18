import { Component, computed, input } from '@angular/core';
import { provideTranslocoScope, TranslocoDirective } from '@jsverse/transloco';

type BodyState = 'stored' | 'omitted' | 'not-captured' | 'empty';

/**
 * One body of an http-communication record. A null body has three different causes the record
 * tells apart: METADATA level (never captured), no body on the wire, or a body that arrived and was
 * not stored (binary, above the ceiling, or one the masking could not make safe).
 */
@Component({
  selector: 'auditing-http-communication-body',
  imports: [TranslocoDirective],
  providers: [provideTranslocoScope('auditing')],
  template: `
    <ng-container *transloco="let t; scope: 'auditing'">
      @switch (state()) {
        @case ('stored') {
          <pre
            class="bg-muted max-h-96 overflow-auto rounded-md p-2 font-mono text-xs break-words whitespace-pre-wrap"
            [textContent]="body()"
            data-body-state="stored"
          ></pre>
        }
        @case ('omitted') {
          <span
            class="text-muted-foreground text-sm italic"
            data-body-state="omitted"
          >
            {{ t('auditing.http-communication.BodyNotStored') }}
          </span>
        }
        @case ('not-captured') {
          <span
            class="text-muted-foreground text-sm italic"
            data-body-state="not-captured"
          >
            {{ t('auditing.http-communication.BodyNotCaptured') }}
          </span>
        }
        @default {
          <span
            class="text-muted-foreground text-sm italic"
            data-body-state="empty"
          >
            {{ t('auditing.http-communication.NoBody') }}
          </span>
        }
      }
    </ng-container>
  `,
})
export default class HttpCommunicationBodyComponent {
  readonly body = input<string | null | undefined>(null);
  readonly size = input<number | null | undefined>(null);
  readonly truncated = input<boolean | null | undefined>(false);
  readonly captureLevel = input<'METADATA' | 'PAYLOAD' | null | undefined>(null);

  protected readonly state = computed<BodyState>(() => {
    if (this.body() !== null && this.body() !== undefined) return 'stored';
    if (this.captureLevel() === 'METADATA') return 'not-captured';
    if (this.truncated() || (this.size() ?? 0) > 0) return 'omitted';
    return 'empty';
  });
}
