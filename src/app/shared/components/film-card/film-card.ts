import { Component, computed, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Film } from '../../../discover/services/tmdb/tmdb';
import { WatchlistService } from '../../../discover/services/watchlist/watchlist';

@Component({
    selector: 'app-film-card',
    imports: [CommonModule, RouterLink],
    templateUrl: './film-card.html',
    styleUrl: './film-card.scss',
})
export class FilmCardComponent {
    private watchlist = inject(WatchlistService);

    film = input.required<Film>();
    showRating = input<boolean>(true);
    toggling = signal(false);

    private savedIds = toSignal(this.watchlist.savedIds$, {
        initialValue: new Set<number>(),
    });

    isSaved = computed(() => this.savedIds().has(this.film().id));

    async onToggleWatchlist(event: MouseEvent): Promise<void> {
        event.preventDefault();
        event.stopPropagation();

        if (this.toggling()) {
            return;
        }

        this.toggling.set(true);
        try {
            await this.watchlist.toggle(this.film());
        } finally {
            this.toggling.set(false);
        }
    }
}