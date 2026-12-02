import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { WatchlistService } from '../../services/watchlist/watchlist';
import { FilmCardComponent } from '../../../shared/components/film-card/film-card';
import { StateFeedbackComponent } from '../../../shared/components/state-feedback/state-feedback';

@Component({
    selector: 'app-watchlist',
    imports: [RouterLink, FilmCardComponent, StateFeedbackComponent],
    templateUrl: './watchlist.html',
    styleUrl: './watchlist.scss',
})
export class Watchlist implements OnInit {
    public watchlist = inject(WatchlistService);

    loading = signal<boolean>(true);
    error = signal<string | null>(null);
    items = toSignal(this.watchlist.items$, { initialValue: [] });

    // Triggers the initial watchlist fetch when the view initializes
    ngOnInit(): void {
        void this.runInitialLoad();
    }

    // Removes a saved film and displays a message if the deletion fails
    async removeFilm(filmId: number): Promise<void> {
        this.error.set(null);
        try {
            await this.watchlist.remove(filmId);
        } catch {
            this.error.set('Could not remove that film from your watchlist. Please try again.');
        }
    }

    // Loads saved watchlist films from WatchlistService and updates loading/error signals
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