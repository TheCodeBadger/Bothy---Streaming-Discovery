import { Component, Signal, computed, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { Auth } from '../../../auth/services/auth';
import { Film } from '../../../discover/services/tmdb/tmdb';
import { WatchlistService } from '../../../discover/services/watchlist/watchlist';

@Component({
    selector: 'app-film-card',
    imports: [CommonModule, RouterLink],
    templateUrl: './film-card.html',
    styleUrl: './film-card.scss',
})
export class FilmCardComponent {
    private auth = inject(Auth);
    private router = inject(Router);
    private watchlist: WatchlistService = inject(WatchlistService);

    film = input.required<Film>();
    showRating = input<boolean>(true);
    toggling = signal<boolean>(false);

    private savedIds: Signal<Set<number>> = toSignal(this.watchlist.savedIds$, {
        initialValue: new Set<number>(),
    });

    isSaved: Signal<boolean> = computed(() => this.savedIds().has(this.film().id));

    async onToggleWatchlist(event: MouseEvent): Promise<void> {
        event.preventDefault();
        event.stopPropagation();

        if (!this.auth.currentUser$.value) {
            void this.router.navigate(['/login']);
            return;
        }

        if (this.toggling()) return;

        this.toggling.set(true);
        try {
            const target: Film = this.film();
            await this.watchlist.toggle(target);
        } finally {
            this.toggling.set(false);
        }
    }
}