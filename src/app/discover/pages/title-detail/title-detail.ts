import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, catchError, combineLatest, map, of, startWith, switchMap } from 'rxjs';
import { Skeleton } from 'primeng/skeleton';
import { Film, FilmDetail, RegionWatchProviders, Tmdb } from '../../services/tmdb/tmdb';
import { WatchlistService } from '../../services/watchlist/watchlist';
import { ProviderComponent } from '../../../shared/components/provider/provider';
import { StateFeedbackComponent } from '../../../shared/components/state-feedback/state-feedback';
import { TitleGridComponent } from '../../../shared/components/title-grid/title-grid';

interface DetailState {
    loading: boolean;
    film: FilmDetail | null;
    error: string | null;
    inWatchlist: boolean;
}

@Component({
    selector: 'app-title-detail',
    imports: [
        CommonModule,
        Skeleton,
        ProviderComponent,
        StateFeedbackComponent,
        TitleGridComponent,
    ],
    templateUrl: './title-detail.html',
    styleUrl: './title-detail.scss',
})
export class TitleDetail implements OnInit {
    private route = inject(ActivatedRoute);
    private router = inject(Router);
    private tmdb = inject(Tmdb);
    private watchlist = inject(WatchlistService);

    detailState$!: Observable<DetailState>;
    private movieId = 0;
    togglingWatchlist = false;

    // Watches route :id changes so switching films cancels any in-flight request
    ngOnInit(): void {
        this.detailState$ = this.route.paramMap.pipe(
            switchMap((params) => {
                this.movieId = Number(params.get('id'));
                return this.load(this.movieId);
            })
        );
    }

    // Re-runs the detail load stream for the active film ID after an error
    retry(): void {
        if (this.movieId) {
            this.detailState$ = this.load(this.movieId);
        }
    }

    // Navigates back to the Discover view
    closeDetail(): void {
        void this.router.navigate(['/discover']);
    }

    // Toggles the current film in WatchlistService and prevents overlapping clicks
    async toggleWatchlist(film: FilmDetail): Promise<void> {
        if (this.togglingWatchlist) return;
        this.togglingWatchlist = true;
        try {
            await this.watchlist.toggle(film);
        } finally {
            this.togglingWatchlist = false;
        }
    }

    // Combines movie details from Tmdb with live watchlist membership
    private load(id: number): Observable<DetailState> {
        if (!id) {
            return of({ loading: false, film: null, error: 'Invalid film ID.', inWatchlist: false });
        }

        return combineLatest([
            this.tmdb.getMovieDetails(id).pipe(
                map((film) => ({ loading: false, film, error: null as string | null })),
                startWith({ loading: true, film: null, error: null as string | null }),
                catchError(() =>
                    of({
                        loading: false,
                        film: null,
                        error: 'Unable to load film details right now. Please try again.',
                    })
                )
            ),
            this.watchlist.savedIds$,
        ]).pipe(
            map(([detail, savedIds]) => ({
                ...detail,
                inWatchlist: savedIds.has(id),
            }))
        );
    }

    formatRuntime(minutes: number | null | undefined): string | null {
        if (!minutes) return null;
        const hrs = Math.floor(minutes / 60);
        const mins = minutes % 60;
        return hrs > 0 ? `${hrs}hr ${mins}m` : `${mins}m`;
    }

    genreText(film: FilmDetail): string {
        return (film.genres || []).map((g) => g.name).join(', ');
    }

    directorName(film: FilmDetail): string | null {
        return film.credits?.crew?.find((person) => person.job === 'Director')?.name ?? null;
    }

    castList(film: FilmDetail) {
        return (film.credits?.cast || []).slice(0, 5);
    }

    ukProviders(film: FilmDetail): RegionWatchProviders | null {
        return film['watch/providers']?.results?.['GB'] || null;
    }

    recommendations(film: FilmDetail): Film[] {
        return (film.recommendations?.results || []).slice(0, 5);
    }
}