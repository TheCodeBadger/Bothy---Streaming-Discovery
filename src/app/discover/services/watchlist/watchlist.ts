import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { Auth } from '../../../auth/services/auth';
import { supabase } from '../../../auth/services/supabase.client';
import { Film } from '../tmdb/tmdb';

@Injectable({
    providedIn: 'root',
})
export class WatchlistService {
    private auth = inject(Auth);

    private itemsSubject = new BehaviorSubject<Film[]>([]);
    public readonly items$: Observable<Film[]> = this.itemsSubject.asObservable();
    public readonly savedIds$: Observable<Set<number>> = this.items$.pipe(
        map((films: Film[]) => new Set<number>(films.map((f) => f.id)))
    );

    constructor() {
        this.auth.currentUser$.subscribe((user) => {
            if (user) {
                void this.load();
            } else {
                this.itemsSubject.next([]);
            }
        });
    }

    isSaved(movieId: number): boolean {
        return this.itemsSubject.value.some((f) => f.id === movieId);
    }

    async load(): Promise<void> {
        const user = this.auth.currentUser$.value;
        if (!user) {
            this.itemsSubject.next([]);
            return;
        }

        const { data, error } = await supabase
            .from('watchlist')
            .select('movie_id, title, poster_path, backdrop_path, release_date, vote_average')
            .order('created_at', { ascending: false });

        if (error) {
            throw error;
        }

        this.itemsSubject.next(
            (data ?? []).map((row) => ({
                id: row.movie_id,
                title: row.title,
                poster_path: row.poster_path,
                backdrop_path: row.backdrop_path,
                release_date: row.release_date ?? '',
                vote_average: Number(row.vote_average) || 0,
            }))
        );
    }

    async toggle(film: Film): Promise<void> {
        if (this.isSaved(film.id)) {
            await this.remove(film.id);
        } else {
            await this.add(film);
        }
    }

    async add(film: Film): Promise<void> {
        const user = this.auth.currentUser$.value;
        if (!user) return;

        const normalized: Film = {
            id: film.id,
            title: film.title,
            poster_path: film.poster_path,
            backdrop_path: film.backdrop_path ?? null,
            release_date: film.release_date,
            vote_average: film.vote_average ?? 0,
        };

        const previous = this.itemsSubject.value;
        if (!previous.some((f) => f.id === normalized.id)) {
            this.itemsSubject.next([normalized, ...previous]);
        }

        const { error } = await supabase.from('watchlist').insert({
            user_id: user.id,
            movie_id: normalized.id,
            title: normalized.title,
            poster_path: normalized.poster_path,
            backdrop_path: normalized.backdrop_path,
            release_date: normalized.release_date,
            vote_average: normalized.vote_average,
        });

        if (error) {
            this.itemsSubject.next(previous);
            throw error;
        }
    }

    async remove(movieId: number): Promise<void> {
        const previous = this.itemsSubject.value;
        this.itemsSubject.next(previous.filter((f) => f.id !== movieId));

        const { error } = await supabase
            .from('watchlist')
            .delete()
            .eq('movie_id', movieId);

        if (error) {
            this.itemsSubject.next(previous);
            throw error;
        }
    }
}