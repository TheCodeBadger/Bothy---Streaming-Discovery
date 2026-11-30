import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MultiSelect } from 'primeng/multiselect';
import { Select } from 'primeng/select';
import { Skeleton } from 'primeng/skeleton';
import { Auth } from '../../../auth/services/auth';
import {
  DiscoverFilters,
  Genre,
  INITIAL_FILTERS,
  LanguageOption,
  Tmdb,
  WatchProviderOption,
} from '../../services/tmdb/tmdb';
import { TitleGridComponent } from '../../../shared/components/title-grid/title-grid';
import { StateFeedbackComponent } from '../../../shared/components/state-feedback/state-feedback';

interface FilterChip {
  key: keyof DiscoverFilters;
  value: number | string;
  label: string;
}

@Component({
  selector: 'app-discover',
  imports: [
    CommonModule,
    FormsModule,
    MultiSelect,
    Select,
    Skeleton,
    TitleGridComponent,
    StateFeedbackComponent,
  ],
  templateUrl: './discover.html',
  styleUrl: './discover.scss',
})
export class Discover implements OnInit {
  public tmdb = inject(Tmdb);
  private auth = inject(Auth);
  private destroyRef = inject(DestroyRef);

  userName = signal<string>('Guest');

  get timeOfDayGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Morning';
    if (hour < 18) return 'Afternoon';
    return 'Evening';
  }

  genres: Genre[] = [];
  providers: WatchProviderOption[] = [];
  languages: LanguageOption[] = [];
  draftFilters: DiscoverFilters = {
    ...INITIAL_FILTERS,
    genres: [...INITIAL_FILTERS.genres],
  };
  chips: FilterChip[] = [];
  mobileFiltersOpen = signal(false);

  readonly skeletonCards = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  readonly sortOptions = [
    { label: 'Most Popular', value: 'popularity.desc' },
    { label: 'Highest Rated', value: 'vote_average.desc' },
    { label: 'Newest Releases', value: 'primary_release_date.desc' },
  ];

  readonly ratingOptions = [
    { label: '6.0+ Good', value: 6 },
    { label: '7.0+ Strong', value: 7 },
    { label: '8.0+ Acclaimed', value: 8 },
  ];

  readonly runtimeOptions = [
    { label: 'Under 90 mins', value: 'short' },
    { label: '90 - 120 mins', value: 'medium' },
    { label: 'Over 120 mins', value: 'long' },
  ];

  readonly yearOptions = Array.from({ length: 60 }, (_, i) => {
    const year = 2026 - i;
    return { label: String(year), value: year };
  });

  ngOnInit(): void {
    this.tmdb
      .getGenres()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => {
        this.genres = list;
        this.rebuildChips();
      });

    this.tmdb
      .getWatchProviders('GB')
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => {
        this.providers = list;
        this.rebuildChips();
      });

    this.tmdb
      .getLanguages()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((list) => {
        this.languages = list;
        this.rebuildChips();
      });

    this.tmdb.filters$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((filters) => {
      this.draftFilters = { ...filters, genres: [...filters.genres] };
      this.rebuildChips();
    });

    this.auth.currentUser$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((user) => {
      if (!user) {
        this.userName.set('Guest');
        return;
      }
      const display =
        user.user_metadata?.['full_name'] ||
        user.user_metadata?.['username'] ||
        user.user_metadata?.['name'] ||
        user.email?.split('@')[0] ||
        'Viewer';
      this.userName.set(display);
    });
  }

  toggleMobileFilters(): void {
    this.mobileFiltersOpen.update((open) => !open);
  }

  onFilterChange(): void {
    this.tmdb.updateFilters({
      ...this.draftFilters,
      genres: [...this.draftFilters.genres],
    });
  }

  removeChip(chip: FilterChip): void {
    this.tmdb.removeFilter(chip.key, chip.value);
  }

  clearAll(): void {
    this.tmdb.resetFilters();
  }

  trackChip(_index: number, chip: FilterChip): string {
    return `${String(chip.key)}-${String(chip.value)}`;
  }

  private rebuildChips(): void {
    const nextChips: FilterChip[] = [];
    const f = this.draftFilters;

    for (const genreId of f.genres) {
      const match = this.genres.find((g) => g.id === genreId);
      nextChips.push({
        key: 'genres',
        value: genreId,
        label: match ? match.name : `Genre #${genreId}`,
      });
    }

    if (f.releaseYear) {
      nextChips.push({ key: 'releaseYear', value: f.releaseYear, label: String(f.releaseYear) });
    }
    if (f.minRating !== null) {
      nextChips.push({
        key: 'minRating',
        value: f.minRating,
        label: `${f.minRating.toFixed(1)}+ Rating`,
      });
    }
    if (f.runtime) {
      const rt = this.runtimeOptions.find((r) => r.value === f.runtime);
      nextChips.push({ key: 'runtime', value: f.runtime, label: rt ? rt.label : f.runtime });
    }
    if (f.providerId) {
      const prov = this.providers.find((p) => p.provider_id === f.providerId);
      nextChips.push({
        key: 'providerId',
        value: f.providerId,
        label: prov ? prov.provider_name : 'Provider',
      });
    }
    if (f.language) {
      const lang = this.languages.find((l) => l.iso_639_1 === f.language);
      nextChips.push({
        key: 'language',
        value: f.language,
        label: lang ? lang.english_name : f.language.toUpperCase(),
      });
    }

    this.chips = nextChips;
  }
}