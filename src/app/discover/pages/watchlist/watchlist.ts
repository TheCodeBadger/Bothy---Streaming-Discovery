import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { WatchlistService } from '../../services/watchlist/watchlist';
import { Film } from '../../services/tmdb/tmdb';
import { FilmCardComponent } from '../../../shared/components/film-card/film-card';
import { StateFeedbackComponent } from '../../../shared/components/state-feedback/state-feedback';

@Component({
    selector: 'app-watchlist',
    imports: [RouterLink, FilmCardComponent, StateFeedbackComponent],
    templateUrl: './watchlist.html',
    styleUrl: './watchlist.scss',
})
export class Watchlist implements OnInit {
    public watchlist: WatchlistService = inject(WatchlistService);
    private destroyRef = inject(DestroyRef);

    loading = signal<boolean>(true);
    error = signal<string | null>(null);
    items = signal<Film[]>([]);

    ngOnInit(): void {
        this.watchlist.items$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((films: Film[]) => {
            this.items.set(films);
            this.loading.set(false);
        });

        void this.runInitialLoad();
    }

    async removeFilm(filmId: number): Promise<void> {
        this.error.set(null);
        try {
            await this.watchlist.remove(filmId);
        } catch {
            this.error.set('Could not remove that film from your watchlist. Please try again.');
        }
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