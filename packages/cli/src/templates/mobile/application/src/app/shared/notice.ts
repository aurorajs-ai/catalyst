import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { IonIcon } from '@ionic/angular';

export type NoticeTone = 'danger' | 'info';

/**
 * A message the user must see: icon and text on a bordered surface, so the tone is never carried by
 * colour alone. Text keeps the item colours; only the icon and the border take the tone.
 */
@Component({
  selector: 'app-notice',
  imports: [IonIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[attr.data-tone]': 'tone()' },
  styles: `
    :host {
      display: flex;
      align-items: flex-start;
      gap: var(--ion-padding, 16px);
      margin-block: var(--ion-padding, 16px);
      padding: var(--ion-padding, 16px);
      border: var(--au-border-width) solid var(--notice-accent);
      border-radius: var(--au-radius-card);
      background: var(--ion-item-background);
      color: var(--ion-item-color);
    }
    :host([data-tone='danger']) {
      --notice-accent: var(--au-color-danger-text);
    }
    :host([data-tone='info']) {
      --notice-accent: var(--au-color-primary-text);
    }
    ion-icon {
      flex: none;
      color: var(--notice-accent);
      font-size: 1.5rem;
    }
    .body {
      flex: 1;
      min-width: 0;
    }
  `,
  template: `
    <ion-icon
      aria-hidden="true"
      [icon]="icon()"
    />
    <div class="body"><ng-content /></div>
  `,
})
export class Notice {
  readonly icon = input.required<string>();
  readonly tone = input<NoticeTone>('info');
}
