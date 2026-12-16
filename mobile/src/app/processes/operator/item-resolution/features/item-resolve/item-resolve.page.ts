import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { disabled, form, FormField, submit, validate } from '@angular/forms/signals';
import { PhotoField } from '@aurora/modules/photo';
import { disableSwipeBackWhileUnsaved, HasUnsavedChanges } from '@aurora/modules/unsaved-changes';
import {
  AlertController,
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInput,
  IonNote,
  IonSpinner,
  IonTitle,
  IonToolbar,
  NavController,
  ToastController,
} from '@ionic/angular';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { alertCircleOutline, cloudOfflineOutline, informationCircleOutline } from 'ionicons/icons';
import { Notice } from '../../../../../shared/notice';
import {
  ItemResolutionApi,
  ResolveInput,
  ResolveOutcome,
} from '../../data-access/item-resolution.api';
import { ITEM_RESOLUTION_ROUTE } from '../../item-resolution.process';
import { useItemRecord } from '../use-item-record';
import { useRouteId } from '../use-route-id';
import { parseQuantity } from './quantity';

interface ResolveForm {
  /** Text, not a number: see `parseQuantity`. */
  quantity: string;
  photo: File | null;
}

type Problem = { kind: 'rejected'; message: string } | { kind: 'offline' };

const TOAST_DURATION_MS = 3000;

/**
 * The form that resolves one item. It is the only page of the process that holds user input, so it
 * is the one that guards against losing it. Everything it holds belongs to the record of its route:
 * a page kept alive in the stack that is shown for another record starts empty.
 */
@Component({
  selector: 'app-item-resolve-page',
  imports: [
    FormField,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonButton,
    IonContent,
    IonInput,
    IonNote,
    IonSpinner,
    Notice,
    PhotoField,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(ionViewWillEnter)': 'show()' },
  styles: `
    form ion-input {
      margin-block-start: var(--ion-padding, 16px);
    }
    ion-note {
      display: block;
      margin-block-start: calc(var(--ion-padding, 16px) / 2);
    }
    h3 {
      margin-block: calc(var(--ion-padding, 16px) * 1.5) var(--ion-padding, 16px);
    }
    [data-testid='submit'] {
      margin-block-start: calc(var(--ion-padding, 16px) * 1.5);
    }
    app-notice p {
      margin-block: 0 var(--ion-padding, 16px);
    }
  `,
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button
            [defaultHref]="backTarget()"
            [text]="'Back' | transloco"
          />
        </ion-buttons>
        <ion-title>{{ 'fixture.itemResolution.Resolve' | transloco }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content class="ion-padding">
      @let current = record.view();
      @switch (current.status) {
        @case ('loading') {
          <div
            data-testid="loading"
            class="ion-text-center"
          >
            <ion-spinner [attr.aria-label]="'Loading' | transloco" />
          </div>
        }
        @case ('error') {
          <section
            data-testid="record-error"
            role="alert"
          >
            <p>{{ 'fixture.itemResolution.RecordError' | transloco }}</p>
            <ion-button
              data-testid="retry-record"
              expand="block"
              (click)="reloadRecord()"
            >
              {{ 'Retry' | transloco }}
            </ion-button>
          </section>
        }
        @case ('missing') {
          <p data-testid="missing">{{ 'fixture.itemResolution.Missing' | transloco }}</p>
        }
        @case ('ready') {
          <h2 data-testid="item-code">
            {{ 'fixture.itemResolution.Code' | transloco }}: {{ current.record.code }}
          </h2>

          @if (!current.record.inError) {
            <app-notice
              data-testid="not-in-error"
              role="alert"
              [icon]="icons.info"
            >
              {{ 'fixture.itemResolution.NotInError' | transloco }}
            </app-notice>
          }

          @if (problem(); as shown) {
            @if (shown.kind === 'rejected') {
              <app-notice
                data-testid="rejected"
                role="alert"
                [icon]="icons.rejected"
                tone="danger"
              >
                {{ 'fixture.itemResolution.Rejected' | transloco }} {{ shown.message }}
              </app-notice>
            } @else {
              <app-notice
                data-testid="offline"
                role="alert"
                [icon]="icons.offline"
                tone="danger"
              >
                <p>{{ 'NetworkError' | transloco }}</p>
                <ion-button
                  data-testid="retry"
                  [disabled]="sending()"
                  fill="outline"
                  (click)="retry()"
                >
                  {{ 'Retry' | transloco }}
                </ion-button>
              </app-notice>
            }
          }

          <form
            novalidate
            (submit)="$event.preventDefault(); resolve()"
          >
            <ion-input
              type="text"
              [formField]="resolveForm.quantity"
              [label]="'fixture.itemResolution.Quantity' | transloco"
              fill="outline"
              inputmode="numeric"
              labelPlacement="stacked"
            />
            @if (resolveForm.quantity().touched() && resolveForm.quantity().errors()[0]; as error) {
              <ion-note
                data-testid="quantity-error"
                [attr.data-error]="error.kind"
                color="danger"
              >
                {{ 'fixture.itemResolution.QuantityError.' + error.kind | transloco }}
              </ion-note>
            }

            <h3>{{ 'fixture.itemResolution.Photo' | transloco }}</h3>
            <au-photo-field [formField]="resolveForm.photo" />
            @if (resolveForm.photo().touched() && resolveForm.photo().invalid()) {
              <ion-note
                data-testid="photo-error"
                color="danger"
              >
                {{ 'fixture.itemResolution.PhotoRequired' | transloco }}
              </ion-note>
            }

            @if (current.record.inError) {
              <ion-button
                data-testid="submit"
                type="submit"
                [disabled]="sending()"
                expand="block"
              >
                @if (sending()) {
                  <ion-spinner
                    data-testid="sending"
                    [attr.aria-label]="'Loading' | transloco"
                    slot="start"
                  />
                }
                {{ 'fixture.itemResolution.Submit' | transloco }}
              </ion-button>
            }
          </form>
        }
      }
    </ion-content>
  `,
})
export class ItemResolvePage implements HasUnsavedChanges {
  private readonly api = inject(ItemResolutionApi);
  private readonly alerts = inject(AlertController);
  private readonly toasts = inject(ToastController);
  private readonly navigation = inject(NavController);
  private readonly transloco = inject(TranslocoService);
  private readonly destroyRef = inject(DestroyRef);

  /** What the user confirmed and the last request carried: a retry of the same data needs no new confirmation. */
  private lastSent: ResolveInput | null = null;
  private destroyed = false;

  private readonly id = useRouteId();
  protected readonly record = useItemRecord(this.id);
  /** Where back goes when there is no stack (a reload or a direct link): the record the form belongs to. */
  protected readonly backTarget = computed(() => `${ITEM_RESOLUTION_ROUTE}/${this.id() ?? ''}`);

  /** Everything below belongs to one record: it starts again when the route points to another. */
  private readonly model = linkedSignal<string | null, ResolveForm>({
    source: this.id,
    computation: () => ({ quantity: '', photo: null }),
  });
  protected readonly problem = linkedSignal<string | null, Problem | null>({
    source: this.id,
    computation: () => null,
  });
  private readonly finished = linkedSignal<string | null, boolean>({
    source: this.id,
    computation: () => false,
  });
  protected readonly sending = signal(false);
  /** Only while the request is in flight: validation skips a disabled field, so it cannot cover the confirmation. */
  private readonly locked = signal(false);
  protected readonly icons = {
    info: informationCircleOutline,
    rejected: alertCircleOutline,
    offline: cloudOfflineOutline,
  };

  protected readonly resolveForm = form(this.model, (path) => {
    disabled(path, () => this.locked());
    validate(path.quantity, ({ value }) => {
      const result = parseQuantity(value());
      return result.ok ? [] : [{ kind: result.kind }];
    });
    validate(path.photo, ({ value }) => (value() ? [] : [{ kind: 'required' }]));
  });

  constructor() {
    this.destroyRef.onDestroy(() => (this.destroyed = true));
    disableSwipeBackWhileUnsaved(computed(() => this.hasUnsavedChanges()));
  }

  hasUnsavedChanges(): boolean {
    const { quantity, photo } = this.model();
    return !this.finished() && (quantity.trim() !== '' || photo !== null);
  }

  /** Someone else may have resolved the item while another page was in front. */
  protected show(): Promise<void> {
    return this.record.reload({ quiet: true });
  }

  protected reloadRecord(): Promise<void> {
    return this.record.reload();
  }

  /**
   * One request at a time: the flag is raised before the first `await`, so a second tap while the
   * confirmation is open or the request is in flight does nothing.
   */
  protected async resolve(): Promise<void> {
    if (this.sending()) return;
    this.sending.set(true);
    try {
      await submit(this.resolveForm, async () => {
        if (await this.confirm()) await this.send();
      });
    } finally {
      this.sending.set(false);
    }
  }

  /**
   * After a lost connection the fields are editable again: the same data goes out as it was
   * confirmed, anything changed goes through validation and confirmation like a first submit.
   */
  protected async retry(): Promise<void> {
    if (this.sending()) return;
    if (!this.isUnchangedSinceSent()) return this.resolve();
    this.sending.set(true);
    try {
      await this.send();
    } finally {
      this.sending.set(false);
    }
  }

  private isUnchangedSinceSent(): boolean {
    const current = this.input();
    const sent = this.lastSent;
    return (
      current !== null &&
      sent !== null &&
      current.id === sent.id &&
      current.quantity === sent.quantity &&
      current.photo === sent.photo
    );
  }

  private async confirm(): Promise<boolean> {
    const record = this.record.view();
    const code = record.status === 'ready' ? record.record.code : '';
    const alert = await this.alerts.create({
      header: this.transloco.translate('fixture.itemResolution.ConfirmTitle'),
      message: this.transloco.translate('fixture.itemResolution.ConfirmMessage', {
        code,
        quantity: this.model().quantity.trim(),
      }),
      buttons: [
        { text: this.transloco.translate('Cancel'), role: 'cancel' },
        { text: this.transloco.translate('Confirm'), role: 'confirm' },
      ],
    });
    await alert.present();
    const { role } = await alert.onDidDismiss();
    return role === 'confirm';
  }

  private async send(): Promise<void> {
    const input = this.input();
    if (input === null) return;
    this.lastSent = input;
    this.problem.set(null);

    this.locked.set(true);
    let outcome: ResolveOutcome;
    try {
      outcome = await this.api.resolve(input);
    } finally {
      this.locked.set(false);
    }
    if (this.hasMovedOn(input.id)) {
      // The user left, or this page now shows another record: only the generic toast is true for it.
      if (outcome.kind === 'resolved') await this.announceSuccess();
      return;
    }
    switch (outcome.kind) {
      case 'resolved':
        this.finished.set(true);
        await this.announceSuccess();
        await this.navigation.navigateBack(ITEM_RESOLUTION_ROUTE);
        break;
      case 'rejected':
        this.problem.set({ kind: 'rejected', message: outcome.message });
        // The state may be what the server refused: show it, and stop offering the action if so
        await this.record.reload({ quiet: true });
        break;
      case 'offline':
        this.problem.set({ kind: 'offline' });
        break;
    }
  }

  private hasMovedOn(sentId: string): boolean {
    return this.destroyed || this.id() !== sentId;
  }

  private input(): ResolveInput | null {
    const id = this.id();
    const { quantity, photo } = this.model();
    const parsed = parseQuantity(quantity);
    return id !== null && parsed.ok && photo !== null
      ? { id, quantity: parsed.value, photo }
      : null;
  }

  private async announceSuccess(): Promise<void> {
    const toast = await this.toasts.create({
      message: this.transloco.translate('fixture.itemResolution.Resolved'),
      duration: TOAST_DURATION_MS,
      color: 'success',
      position: 'bottom',
    });
    await toast.present();
  }
}
