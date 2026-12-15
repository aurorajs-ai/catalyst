import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  InfiniteScrollCustomEvent,
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonInfiniteScroll,
  IonInfiniteScrollContent,
  IonItem,
  IonLabel,
  IonList,
  IonNote,
  IonRefresher,
  IonRefresherContent,
  IonSpinner,
  IonTitle,
  IonToolbar,
  RefresherCustomEvent,
} from '@ionic/angular';
import { TranslocoPipe } from '@jsverse/transloco';
import { SignOutButton } from '../../../../../shared/sign-out-button';
import { ItemResolutionApi, ItemSummary } from '../../data-access/item-resolution.api';
import { ITEM_RESOLUTION_ROUTE } from '../../item-resolution.process';

export const PAGE_SIZE = 20;

type ListStatus = 'loading' | 'ready' | 'error';

/**
 * The items waiting to be resolved. Ionic keeps this page alive under the next ones, so it reads
 * the list every time it is shown, not once when it is created.
 */
@Component({
  selector: 'app-item-list-page',
  imports: [
    IonHeader,
    IonToolbar,
    IonTitle,
    IonButtons,
    IonButton,
    IonContent,
    IonRefresher,
    IonRefresherContent,
    IonList,
    IonItem,
    IonLabel,
    IonNote,
    IonSpinner,
    IonInfiniteScroll,
    IonInfiniteScrollContent,
    SignOutButton,
    TranslocoPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(ionViewWillEnter)': 'show()' },
  template: `
    <ion-header>
      <ion-toolbar>
        <ion-title>{{ 'fixture.itemResolution.Title' | transloco }}</ion-title>
        <ion-buttons slot="end">
          <app-sign-out-button />
        </ion-buttons>
      </ion-toolbar>
    </ion-header>
    <ion-content>
      <ion-refresher
        slot="fixed"
        (ionRefresh)="refresh($event)"
      >
        <ion-refresher-content />
      </ion-refresher>

      @switch (status()) {
        @case ('loading') {
          <div
            data-testid="loading"
            class="ion-padding ion-text-center"
          >
            <ion-spinner [attr.aria-label]="'Loading' | transloco" />
          </div>
        }
        @case ('error') {
          <section
            data-testid="list-error"
            role="alert"
            class="ion-padding"
          >
            <p>{{ 'fixture.itemResolution.ListError' | transloco }}</p>
            <ion-button
              data-testid="retry"
              expand="block"
              (click)="load()"
            >
              {{ 'Retry' | transloco }}
            </ion-button>
          </section>
        }
        @case ('ready') {
          @if (items().length === 0) {
            <section
              data-testid="empty"
              class="ion-padding"
            >
              <h2>{{ 'fixture.itemResolution.EmptyTitle' | transloco }}</h2>
              <p>{{ 'fixture.itemResolution.EmptyMessage' | transloco }}</p>
            </section>
          } @else {
            <ion-list lines="full">
              @for (item of items(); track item.id) {
                <ion-item
                  data-testid="item-row"
                  [attr.data-item]="item.id"
                  button
                  detail
                  (click)="open(item.id)"
                >
                  <ion-label>{{ item.code }}</ion-label>
                  @if (item.channel) {
                    <ion-note slot="end">{{ item.channel }}</ion-note>
                  }
                </ion-item>
              }
            </ion-list>
          }
        }
      }

      <ion-infinite-scroll
        [disabled]="allLoaded()"
        (ionInfinite)="more($event)"
      >
        <ion-infinite-scroll-content />
      </ion-infinite-scroll>
    </ion-content>
  `,
})
export class ItemListPage {
  private readonly api = inject(ItemResolutionApi);
  private readonly router = inject(Router);

  protected readonly items = signal<ItemSummary[]>([]);
  protected readonly status = signal<ListStatus>('loading');
  private readonly total = signal(0);
  protected readonly allLoaded = computed(() => this.items().length >= this.total());

  /** Counts the reads that replace the list, so a page read before them cannot be appended after. */
  private generation = 0;
  private loadingMore = false;

  /** Ionic fires it each time the page comes to the front, the first time included. */
  protected show(): Promise<void> {
    return this.load({ quiet: this.status() === 'ready' });
  }

  /** `quiet`: keep the list on screen while it is read again, and keep it if the read fails. */
  protected async load(options: { quiet?: boolean } = {}): Promise<void> {
    const generation = ++this.generation;
    if (!options.quiet) this.status.set('loading');
    try {
      const page = await this.api.listPage({ offset: 0, limit: PAGE_SIZE });
      if (generation !== this.generation) return;
      this.items.set(page.items);
      this.total.set(page.total);
      this.status.set('ready');
    } catch {
      if (generation !== this.generation) return;
      if (!options.quiet) this.status.set('error');
    }
  }

  protected async refresh(event: RefresherCustomEvent): Promise<void> {
    await this.load({ quiet: this.status() === 'ready' });
    await event.detail.complete();
  }

  protected async more(event: InfiniteScrollCustomEvent): Promise<void> {
    const generation = this.generation;
    if (!this.loadingMore && !this.allLoaded()) {
      this.loadingMore = true;
      try {
        const page = await this.api.listPage({ offset: this.items().length, limit: PAGE_SIZE });
        if (generation === this.generation) {
          const known = new Set(this.items().map((item) => item.id));
          this.items.update((current) => [
            ...current,
            ...page.items.filter((i) => !known.has(i.id)),
          ]);
          this.total.set(page.total);
        }
      } catch {
        // The user can scroll again: the next gesture asks for the same page
      } finally {
        this.loadingMore = false;
      }
    }
    await event.target.complete();
  }

  protected open(id: string): void {
    void this.router.navigateByUrl(`${ITEM_RESOLUTION_ROUTE}/${id}`);
  }
}
