import { Component, OnInit, OnDestroy, ElementRef, HostListener, inject, signal } from '@angular/core';
import { Router, NavigationEnd, RouterLink, RouterOutlet } from '@angular/router';
import { Subscription, filter } from 'rxjs';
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
export class App implements OnInit, OnDestroy {
  private auth = inject(Auth);
  private router = inject(Router);
  private hostRef = inject(ElementRef<HTMLElement>);
  private sub?: Subscription;
  private navSub?: Subscription;

  isLoggedIn = signal<boolean>(false);
  userName = signal<string>('');
  timeGreeting = signal<string>(this.getTimeGreeting());
  menuOpen = signal<boolean>(false);
  isTitleDetail = signal<boolean>(this.router.url.startsWith('/title/'));
  activeTab = signal<'discover' | 'watchlist'>(this.getActiveTab(this.router.url));
  hero = signal<HeroConfig | null>(this.getHeroForUrl(this.router.url, ''));

  ngOnInit(): void {
    this.sub = this.auth.currentUser$.subscribe((user) => {
      this.timeGreeting.set(this.getTimeGreeting());

      if (!user) {
        this.isLoggedIn.set(false);
        this.userName.set('');
        this.hero.set(this.getHeroForUrl(this.router.url, ''));
        return;
      }

      const name =
        user.user_metadata?.['username'] ||
        user.user_metadata?.['full_name'] ||
        user.user_metadata?.['name'] ||
        user.email?.split('@')[0] ||
        'Viewer';

      this.isLoggedIn.set(true);
      this.userName.set(name);
      this.hero.set(this.getHeroForUrl(this.router.url, name));
    });

    this.navSub = this.router.events
      .pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe((event) => {
        const url = event.urlAfterRedirects;
        this.menuOpen.set(false);
        this.timeGreeting.set(this.getTimeGreeting());
        this.isTitleDetail.set(url.startsWith('/title/'));
        this.activeTab.set(this.getActiveTab(url));
        this.hero.set(this.getHeroForUrl(url, this.userName()));
      });
  }

  toggleUserMenu(event: MouseEvent): void {
    event.stopPropagation();
    this.menuOpen.update((open) => !open);
  }

  onLogout(): void {
    this.menuOpen.set(false);
    this.auth.logout().subscribe({
      next: () => {
        void this.router.navigate(['/login']);
      },
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.hostRef.nativeElement.contains(event.target as Node)) {
      this.menuOpen.set(false);
    }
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

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.navSub?.unsubscribe();
  }
}