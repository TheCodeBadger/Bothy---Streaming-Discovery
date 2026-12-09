import { Component, OnInit, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { WatchlistService } from '../../services/watchlist/watchlist';
import { FilmCardComponent } from '../../../shared/components/film-card/film-card';
import { StateFeedbackComponent } from '../../../shared/components/state-feedback/state-feedback';

@Component({
    selector: 'app-watchlist',
    imports: [FilmCardComponent, StateFeedbackComponent],
    templateUrl: './watchlist.html',
    styleUrl: './watchlist.scss',
})
export class Watchlist implements OnInit {
    private watchlist = inject(WatchlistService);

    loading = signal<boolean>(true);
    error = signal<string | null>(null);
    items = toSignal(this.watchlist.items$, { initialValue: [] });

    ngOnInit(): void {
        void this.runInitialLoad();
    }

    reload(): void {
        this.loading.set(true);
        void this.runInitialLoad();
    }

    private async runInitialLoad(): Promise<void> {
        this.error.set(null);
        try {
            await this.watchlist.load();
        } catch {
            this.error.set('Unable to load your watchlist right now.');
        } finally {
            this.loading.set(false);
        }
    }
}