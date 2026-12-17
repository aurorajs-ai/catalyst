import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import type { FormValueControl } from '@angular/forms/signals';
import { IonButton, IonCard, IonIcon } from '@ionic/angular';
import { TranslocoPipe } from '@jsverse/transloco';
import { addIcons } from 'ionicons';
import { cameraOutline, closeCircleOutline, imagesOutline } from 'ionicons/icons';
import { PhotoOutcome, PhotoService } from './photo-service';

type Notice = 'camera-denied' | 'gallery-denied' | 'no-camera' | 'unreadable' | 'failed';

const NOTICE_KEYS: Record<Notice, string> = {
  'camera-denied': 'photo.CameraDenied',
  'gallery-denied': 'photo.GalleryDenied',
  'no-camera': 'photo.NoCamera',
  unreadable: 'photo.Unreadable',
  failed: 'photo.Failed',
};

/**
 * Take, choose, see and remove one photo. A form binds it with `[formField]`. The gallery stays
 * available whatever happens to the camera.
 */
@Component({
  selector: 'au-photo-field',
  imports: [IonButton, IonCard, IonIcon, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
    }
    .photo-actions {
      display: flex;
      flex-direction: column;
      gap: var(--ion-padding, 16px);
    }
    img {
      display: block;
      width: 100%;
      height: auto;
    }
  `,
  template: `
    @if (previewUrl(); as url) {
      <ion-card data-testid="photo-preview">
        <img
          [alt]="'photo.PreviewAlt' | transloco"
          [src]="url"
        />
        <ion-button
          data-testid="photo-remove"
          [disabled]="disabled()"
          color="danger"
          expand="block"
          fill="clear"
          (click)="remove()"
        >
          <ion-icon
            aria-hidden="true"
            [icon]="icons.remove"
            slot="start"
          />
          {{ 'photo.Remove' | transloco }}
        </ion-button>
      </ion-card>
    }
    <div
      class="photo-actions"
      [attr.aria-invalid]="invalid() ? 'true' : null"
    >
      <ion-button
        data-testid="photo-take"
        [disabled]="busy() || disabled()"
        expand="block"
        fill="outline"
        (click)="take()"
      >
        <ion-icon
          aria-hidden="true"
          [icon]="icons.camera"
          slot="start"
        />
        {{ 'photo.Take' | transloco }}
      </ion-button>
      <ion-button
        data-testid="photo-choose"
        [disabled]="busy() || disabled()"
        expand="block"
        fill="outline"
        (click)="choose()"
      >
        <ion-icon
          aria-hidden="true"
          [icon]="icons.images"
          slot="start"
        />
        {{ 'photo.Choose' | transloco }}
      </ion-button>
    </div>
    @if (notice(); as shown) {
      <p
        data-testid="photo-notice"
        role="alert"
        [attr.data-notice]="shown"
      >
        {{ noticeKeys[shown] | transloco }}
      </p>
    }
  `,
})
export class PhotoField implements FormValueControl<File | null> {
  private readonly photos = inject(PhotoService);

  readonly value = model<File | null>(null);
  readonly disabled = input(false);
  /** Set by the form field it is bound to. */
  readonly invalid = input(false);

  protected readonly icons = {
    camera: cameraOutline,
    images: imagesOutline,
    remove: closeCircleOutline,
  };
  protected readonly noticeKeys = NOTICE_KEYS;
  protected readonly busy = signal(false);
  protected readonly notice = signal<Notice | null>(null);
  protected readonly previewUrl = signal<string | null>(null);

  constructor() {
    addIcons({ cameraOutline, closeCircleOutline, imagesOutline });
    effect((onCleanup) => {
      const file = this.value();
      if (!file) {
        this.previewUrl.set(null);
        return;
      }
      const url = URL.createObjectURL(file);
      this.previewUrl.set(url);
      onCleanup(() => URL.revokeObjectURL(url));
    });
  }

  protected take(): Promise<void> {
    return this.acquire(() => this.photos.take());
  }

  protected choose(): Promise<void> {
    return this.acquire(() => this.photos.choose());
  }

  protected remove(): void {
    this.notice.set(null);
    this.value.set(null);
  }

  private async acquire(request: () => Promise<PhotoOutcome>): Promise<void> {
    if (this.busy()) return;
    this.busy.set(true);
    this.notice.set(null);
    try {
      const outcome = await request();
      switch (outcome.kind) {
        case 'photo':
          this.value.set(outcome.file);
          break;
        case 'denied':
          this.notice.set(outcome.source === 'camera' ? 'camera-denied' : 'gallery-denied');
          break;
        case 'unavailable':
          this.notice.set('no-camera');
          break;
        case 'unreadable':
          this.notice.set('unreadable');
          break;
        case 'cancelled':
          break;
      }
    } catch {
      this.notice.set('failed');
    } finally {
      this.busy.set(false);
    }
  }
}
