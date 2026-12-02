import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { Router, NavigationEnd, RouterLink, RouterOutlet } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { Auth } from './auth/services/auth';

interface HeroConfig {
  eyebrow: string;
  title: string;
  subtitle: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App implements OnInit {
  private auth = inject(Auth);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  isLoggedIn = signal<boolean>(false);
  userName = signal<string>('');
  timeGreeting = signal<string>(this.getTimeGreeting());
  isTitleDetail = signal<boolean>(this.router.url.startsWith('/title/'));
  activeTab = signal<'discover' | 'watchlist'>(this.getActiveTab(this.router.url));
  hero = signal<HeroConfig | null>(this.getHeroForUrl(this.router.url, ''));

  // Syncs greeting, active navigation tab, and hero banner with auth and route changes
  ngOnInit(): void {
    this.auth.currentUser$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((user) => {
        this.timeGreeting.set(this.getTimeGreeting());

        if (!user) {
          this.isLoggedIn.set(false);
          this.userName.set('');
          this.hero.set(this.getHeroForUrl(this.router.url, ''));
          return;
        }

        const name = this.auth.getDisplayName(user);
        this.isLoggedIn.set(true);
        this.userName.set(name);
        this.hero.set(this.getHeroForUrl(this.router.url, name));
      });

    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((event) => {
        const url = event.urlAfterRedirects;
        this.timeGreeting.set(this.getTimeGreeting());
        this.isTitleDetail.set(url.startsWith('/title/'));
        this.activeTab.set(this.getActiveTab(url));
        this.hero.set(this.getHeroForUrl(url, this.userName()));
      });
  }

  // Signs out of Supabase and redirects to the login route
  onLogout(): void {
    this.auth.logout().subscribe({
      next: () => {
        void this.router.navigate(['/login']);
      },
    });
  }

  private getTimeGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  }

  private getActiveTab(url: string): 'discover' | 'watchlist' {
    return url.startsWith('/watchlist') ? 'watchlist' : 'discover';
  }

  private getHeroForUrl(url: string, name: string): HeroConfig | null {
    if (url.startsWith('/title/')) {
      return null;
    }

    if (url.startsWith('/watchlist')) {
      const heading = name ? `${name}'s watchlist` : 'Your watchlist';
      return {
        eyebrow: 'YOUR SAVED COLLECTION',
        title: heading,
        subtitle:
          'Add your favourite films to your watchlist here and save them for later.',
      };
    }

    return {
      eyebrow: 'YOUR NEXT GREAT WATCH AWAITS',
      title: 'Find your next favourite',
      subtitle:
        'Discover films worth settling in for, from timeless classics to hidden gems.',
    };
  }
}