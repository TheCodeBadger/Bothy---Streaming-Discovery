import { Injectable } from '@angular/core';
import { User } from '@supabase/supabase-js';
import { BehaviorSubject, from, tap } from 'rxjs';
import { supabase } from './supabase.client';

@Injectable({
  providedIn: 'root',
})
export class Auth {
  currentUser$ = new BehaviorSubject<User | null>(null);

  constructor() {
    supabase.auth.onAuthStateChange((_event, session) => {
      this.currentUser$.next(session?.user ?? null);
    });
  }

  register(email: string, password: string, username: string) {
    const cleanName = username.trim();
    return from(
      supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: cleanName,
            username: cleanName,
          },
        },
      })
    ).pipe(
      tap((res) => {
        this.currentUser$.next(res.data.session?.user ?? null);
      })
    );
  }

  login(email: string, password: string) {
    return from(supabase.auth.signInWithPassword({ email, password })).pipe(
      tap((res) => {
        this.currentUser$.next(res.data.session?.user ?? null);
      })
    );
  }

  getDisplayName(user: User | null): string {
    if (!user) return 'Guest';
    return (
      user.user_metadata?.['full_name'] ||
      user.user_metadata?.['username'] ||
      user.user_metadata?.['name'] ||
      user.email?.split('@')[0] ||
      'Viewer'
    );
  }

  logout() {
    return from(supabase.auth.signOut()).pipe(
      tap(() => {
        this.currentUser$.next(null);
      })
    );
  }
}