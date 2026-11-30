import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';

import { environment } from '../../../../environment/environment';

import {
  BehaviorSubject,
  catchError,
  map,
  Observable,
  of,
  shareReplay,
  startWith,
  switchMap,
} from 'rxjs';


export interface Film {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  overview?: string;
  genre_ids?: number[];
  runtime?: number | null;
}

export interface Genre {
  id: number;
  name: string;
}

export interface WatchProviderOption {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

export interface LanguageOption {
  iso_639_1: string;
  english_name: string;
  name: string;
}

export interface DiscoverFilters {
  genres: number[];
  releaseYear: number | null;
  minRating: number | null;
  runtime: string | null;
  providerId: number | null;
  language: string | null;
  sortBy: string;
}

export interface DiscoverState {
  loading: boolean;
  films: Film[];
  error: string | null;
}

export interface WatchProviderItem {
  provider_id: number;
  provider_name: string;
  logo_path: string;
}

export interface RegionWatchProviders {
  link?: string;
  flatrate?: WatchProviderItem[];
  rent?: WatchProviderItem[];
  buy?: WatchProviderItem[];
}

export interface FilmDetail extends Film {
  runtime: number | null;
  genres: Genre[];
  credits?: {
    cast: { id: number; name: string; character?: string }[];
    crew: { id: number; name: string; job: string }[];
  };
  'watch/providers'?: {
    results: Record<string, RegionWatchProviders>;
  };
  recommendations?: {
    results: Film[];
  };
}

export const INITIAL_FILTERS: DiscoverFilters = {
  genres: [],
  releaseYear: null,
  minRating: null,
  runtime: null,
  providerId: null,
  language: null,
  sortBy: 'popularity.desc',
};

@Injectable({
  providedIn: 'root',
})

export class Tmdb {

  private http = inject(HttpClient);
  private readonly baseUrl = 'https://api.themoviedb.org/3';
  private readonly apiKey = environment.tmdbAPIKey;

  private filtersSubject = new BehaviorSubject<DiscoverFilters>({ ...INITIAL_FILTERS });
  public readonly filters$ = this.filtersSubject.asObservable();

  public readonly discoverState$: Observable<DiscoverState> = this.filters$.pipe(
    switchMap((filters) =>
      this.getMovies(filters).pipe(
        map((films) => ({ loading: false, films, error: null })),
        startWith({ loading: true, films: [] as Film[], error: null }),
        catchError(() =>
          of({
            loading: false,
            films: [] as Film[],
            error: 'Unable to load films from TMDb. Check your API key or connection and try again.',
          })
        )
      )
    ),
    shareReplay({ bufferSize: 1, refCount: true })
  );

  get currentFilters(): DiscoverFilters {
    return this.filtersSubject.value;
  }

  updateFilters(partial: Partial<DiscoverFilters>): void {
    this.filtersSubject.next({
      ...this.filtersSubject.value,
      ...partial,
    });
  }

  removeFilter(key: keyof DiscoverFilters, value?: number | string): void {
    const next = { ...this.filtersSubject.value };
    if (key === 'genres' && typeof value === 'number') {
      next.genres = next.genres.filter((id) => id !== value);
    } else if (key === 'releaseYear') {
      next.releaseYear = null;
    } else if (key === 'minRating') {
      next.minRating = null;
    } else if (key === 'runtime') {
      next.runtime = null;
    } else if (key === 'providerId') {
      next.providerId = null;
    } else if (key === 'language') {
      next.language = null;
    }
    this.filtersSubject.next(next);
  }

  resetFilters(): void {
    this.filtersSubject.next({ ...INITIAL_FILTERS });
  }

  retry(): void {
    this.filtersSubject.next({ ...this.filtersSubject.value });
  }

  getGenres(): Observable<Genre[]> {
    const params = new HttpParams().set('api_key', this.apiKey).set('language', 'en-GB');
    return this.http
      .get<{ genres: Genre[] }>(`${this.baseUrl}/genre/movie/list`, { params })
      .pipe(
        map((res) => res.genres || []),
        catchError(() => of([]))
      );
  }

  getWatchProviders(region = 'GB'): Observable<WatchProviderOption[]> {
    const params = new HttpParams().set('api_key', this.apiKey).set('watch_region', region);
    return this.http
      .get<{ results: WatchProviderOption[] }>(`${this.baseUrl}/watch/providers/movie`, { params })
      .pipe(
        map((res) =>
          (res.results || []).sort((a, b) => a.provider_name.localeCompare(b.provider_name))
        ),
        catchError(() => of([]))
      );
  }

  getLanguages(): Observable<LanguageOption[]> {
    const params = new HttpParams().set('api_key', this.apiKey);
    return this.http
      .get<LanguageOption[]>(`${this.baseUrl}/configuration/languages`, { params })
      .pipe(
        map((langs) =>
          (langs || [])
            .filter((l) => Boolean(l.english_name))
            .sort((a, b) => a.english_name.localeCompare(b.english_name))
        ),
        catchError(() => of([]))
      );
  }

  getMovieDetails(movieId: number): Observable<FilmDetail> {
    const params = new HttpParams()
      .set('api_key', this.apiKey)
      .set('language', 'en-GB')
      .set('append_to_response', 'watch/providers,credits,recommendations');

    return this.http.get<FilmDetail>(`${this.baseUrl}/movie/${movieId}`, { params });
  }

  getMovies(filters: DiscoverFilters = this.filtersSubject.value): Observable<Film[]> {
    let params = new HttpParams()
      .set('api_key', this.apiKey)
      .set('language', 'en-GB')
      .set('watch_region', 'GB')
      .set('include_adult', 'false')
      .set('page', '1')
      .set('sort_by', filters.sortBy || 'popularity.desc');

    if (filters.genres.length > 0) {
      params = params.set('with_genres', filters.genres.join(','));
    }
    if (filters.releaseYear) {
      params = params.set('primary_release_year', String(filters.releaseYear));
    }
    if (filters.minRating !== null && filters.minRating !== undefined) {
      params = params.set('vote_average.gte', String(filters.minRating));
      params = params.set('vote_count.gte', '50');
    }
    if (filters.runtime === 'short') {
      params = params.set('with_runtime.lte', '90');
    } else if (filters.runtime === 'medium') {
      params = params.set('with_runtime.gte', '90').set('with_runtime.lte', '120');
    } else if (filters.runtime === 'long') {
      params = params.set('with_runtime.gte', '120');
    }
    if (filters.providerId) {
      params = params.set('with_watch_providers', String(filters.providerId));
    }
    if (filters.language) {
      params = params.set('with_original_language', filters.language);
    }

    return this.http
      .get<{ results?: Film[] }>(`${this.baseUrl}/discover/movie`, { params })
      .pipe(map((response) => response.results || []));

  }
}