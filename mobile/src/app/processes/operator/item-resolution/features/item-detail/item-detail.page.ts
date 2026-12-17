import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonBackButton,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonLabel,
  IonList,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { TranslocoPipe } from '@jsverse/transloco';
import { informationCircleOutline } from 'ionicons/icons';
import { Notice } from '../../../../../shared/notice';
import { ITEM_RESOLUTION_ROUTE } from '../../item-resolution.process';
import { useItemRecord } from '../use-item-record';
import { useRouteId } from '../use-route-id';

@Component({
  selector: 'app-item-detail-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonBackButton,
    IonButton,
    IonContent,
    IonItem,
    IonLabel,
    IonList,
    IonSpinner,
    Notice,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(ionViewWillEnter)': 'show()' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-buttons slot="start">
          <ion-back-button
            [defaultHref]="listRoute"
            [text]="'Back' | transloco"
          />
        </ion-buttons>
        <ion-title>{{ 'fixture.itemResolution.DetailTitle' | transloco }}</ion-title>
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
              data-testid="retry"
              expand="block"
              (click)="reload()"
            >
              {{ 'Retry' | transloco }}
            </ion-button>
          </section>
        }
        @case ('missing') {
          <p data-testid="missing">{{ 'fixture.itemResolution.Missing' | transloco }}</p>
        }
        @case ('ready') {
          <ion-list [inset]="true">
            <ion-item>
              <ion-label>
                <p>{{ 'fixture.itemResolution.Code' | transloco }}</p>
                <h2 data-testid="item-code">{{ current.record.code }}</h2>
              </ion-label>
            </ion-item>
            @if (current.record.channel) {
              <ion-item>
                <ion-label>
                  <p>{{ 'fixture.itemResolution.Channel' | transloco }}</p>
                  <h2 data-testid="item-channel">{{ current.record.channel }}</h2>
                </ion-label>
              </ion-item>
            }
          </ion-list>
          @if (current.record.inError) {
            <ion-button
              data-testid="resolve"
              expand="block"
              (click)="resolve(current.record.id)"
            >
              {{ 'fixture.itemResolution.Resolve' | transloco }}
            </ion-button>
          } @else {
            <app-notice
              data-testid="not-in-error"
              role="status"
              [icon]="infoIcon"
            >
              {{ 'fixture.itemResolution.NotInError' | transloco }}
            </app-notice>
          }
        }
      }
    </ion-content>
  `,
})
export class ItemDetailPage {
  private readonly router = inject(Router);
  protected readonly infoIcon = informationCircleOutline;
  protected readonly listRoute = ITEM_RESOLUTION_ROUTE;
  protected readonly record = useItemRecord(useRouteId());

  /** The state of the item can change while another page is in front: read it each time it shows. */
  protected show(): Promise<void> {
    return this.record.reload({ quiet: true });
  }

  protected reload(): Promise<void> {
    return this.record.reload();
  }

  protected resolve(id: string): void {
    void this.router.navigateByUrl(`${ITEM_RESOLUTION_ROUTE}/${id}/resolve`);
  }
}
