# Bothy — Film Discovery & Watchlist Application

**Assessment 3: Prototype**  
**Designing and Developing Web Applications (UG409759)**  
**BSc Computing**

Bothy is a responsive film discovery and watchlist web application built with **Angular**, **PrimeNG**, **RxJS**, **Supabase**, and the **TMDb API**. It pairs a dark, highland-inspired visual system with reactive multi-criteria filtering, UK streaming availability, and persistent user watchlists.

---

##  Features

### Film Discovery (`/`)
- **Multi-Criteria Filtering:** Filter films by **Genre** (multi-select), **Release Year** (60-year range), **Minimum Rating** (6.0+, 7.0+, 8.0+ with a minimum vote count threshold), **Runtime** (under 90 mins, 90–120 mins, over 120 mins), **UK Streaming Provider** (searchable), and **Original Language** (searchable).
- **Sorting:** Sort results by Most Popular, Highest Rated, or Newest Releases.
- **Active Filter Chips:** Dynamically displays applied filters as removable chips with a one-click **Clear All** option.
- **Responsive Filter Panel:** Collapses into a toggleable drawer on mobile viewports.
- **Reactive UI States:** Uses RxJS (`BehaviorSubject`, `switchMap`, `shareReplay`) to manage loading skeletons, empty-filter states, and error recovery with retry.

### Title Details (`/title/:id`)
- **Film Overview:** Displays backdrop imagery, poster, release year, genres, formatted runtime, TMDb rating, and synopsis.
- **Cast & Crew:** Highlights the director and top 5 billed cast members.
- **UK Watch Providers:** Lists UK streaming (`flatrate`), rental (`rent`), and purchase (`buy`) availability alongside a direct TMDb watch link.
- **Recommendations:** Renders a "You Might Also Like" grid of up to 5 related films.

### Watchlist (`/watchlist`)
- **Protected Route:** Secured via `authGuard`, redirecting unauthenticated users to `/login`.
- **Supabase Persistence:** Stores saved films per user in a Supabase PostgreSQL `watchlist` table.
- **Optimistic Updates:** Toggling the heart icon on any film card or detail page updates the UI immediately and rolls back gracefully if a database request fails.

### Authentication (`/login`, `/register`)
- **Supabase Auth:** Supports account registration (with display username metadata), sign-in, sign-out, and session persistence.
- **Personalised Header & Hero:** Dynamically updates the navigation bar and hero banner with time-of-day greetings and the signed-in user's name.

---

##  Tech Stack

- **Framework:** Angular (Standalone Components, Signals, Control Flow `@if`/`@for`/`@let`, Reactive Forms)
- **UI Library:** PrimeNG (Aura theme with `.app-dark` mode) & PrimeIcons
- **State & Async:** RxJS & Angular Signals (`toSignal`, `computed`, `takeUntilDestroyed`)
- **Backend & Auth:** Supabase (`@supabase/supabase-js`)
- **Data Source:** The Movie Database (TMDb) API v3
- **Styling:** Responsive SCSS with custom CSS design tokens (`--bothy-*`)

---

##  Design System

The application uses a custom dark theme defined in `src/styles.scss` and bridged to PrimeNG Aura tokens:

- **Base & Surfaces:** Deep pine/forest tones (`#111815`, `#18211c`, `#1c2420`, `#222d26`)
- **Accents:** Warm gold (`#c58a4b`) and muted heather (`#a99ab0`)
- **Typography:** *Playfair Display* & *Georgia* serif headings paired with system sans-serif body text
- **Accessibility:** Semantic landmarks, ARIA live regions for loading/error states, `:focus-visible` gold outlines, and descriptive button labels

---

##  Project Structure

```text
src/
├── app/
│   ├── auth/
│   │   ├── pages/
│   │   │   ├── login/              # Sign-in form & validation
│   │   │   └── register/           # Account creation with username metadata
│   │   └── services/
│   │       ├── auth.ts             # Auth state (BehaviorSubject) & display name helper
│   │       ├── auth-guard.ts       # Functional route guard for /watchlist
│   │       └── supabase.client.ts  # Configured Supabase client
│   ├── discover/
│   │   ├── pages/
│   │   │   ├── discover/           # Filterable film discovery view & chips bar
│   │   │   ├── title-detail/       # Film details, credits, UK providers & recommendations
│   │   │   └── watchlist/          # Saved user watchlist grid
│   │   └── services/
│   │       ├── tmdb/               # TMDb API v3 integration & reactive filter pipeline
│   │       └── watchlist/          # Supabase watchlist CRUD & optimistic state
│   ├── shared/
│   │   └── components/
│   │       ├── film-card/          # Poster card with rating & watchlist heart toggle
│   │       ├── provider/           # UK streaming/rent/buy provider badges
│   │       ├── state-feedback/     # Reusable empty & error state feedback box
│   │       └── title-grid/         # Responsive 5/3/2-column film grid
│   ├── app.config.ts               # Router, HttpClient, and PrimeNG Aura dark config
│   ├── app.routes.ts               # Application routes
│   └── app.ts                      # Shell layout, dynamic hero & auth-aware header
├── index.html
├── main.ts
└── styles.scss                     # Global design tokens & PrimeNG token bridge
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (LTS version recommended) and `npm`
- [Angular CLI](https://angular.dev/tools/cli) (optional if using `npx ng serve`)
- A [Supabase](https://supabase.com/) project and a [TMDb](https://www.themoviedb.org/settings/api) API key

---

### 1. Clone or Download the Repository

**Option A — Clone with Git:**
```bash
git clone <your-repository-url>
cd <repository-folder-name>
```

**Option B — Download as ZIP:**
1. Click the green **Code** button at the top of the GitHub repository page.
2. Select **Download ZIP** and extract the archive to your machine.
3. Open the extracted folder in VS Code (or navigate to it in your terminal).

---

### 2. Install Dependencies
Install the locked dependency versions from `package-lock.json`:

```bash
npm ci
```

---

### 3. Configure API Credentials
Open `src/environment/environment.ts` and add your Supabase and TMDb credentials:

```typescript
export const environment = {
  supabaseUrl: 'YOUR_SUPABASE_PROJECT_URL',
  supabaseAnonKey: 'YOUR_SUPABASE_ANON_KEY',
  tmdbAPIKey: 'YOUR_TMDB_API_KEY',
};
```

> **Note:** Never commit private/service-role Supabase keys to the repository.

---

### 4. Supabase Database Setup
Ensure your Supabase project contains a `watchlist` table with Row Level Security (RLS) enabled for authenticated users, with the following columns:

- `id` (primary key)
- `user_id` (`uuid`, references `auth.users`)
- `movie_id` (`integer`)
- `title` (`text`)
- `poster_path` (`text`, nullable)
- `backdrop_path` (`text`, nullable)
- `release_date` (`text`, nullable)
- `vote_average` (`numeric`)
- `created_at` (`timestamp with time zone`, default `now()`)

---

### 5. Run the Development Server Locally
Start the local Angular server:

```bash
ng serve
```

*(If Angular CLI is not installed globally, run `npx ng serve` or `npm start` instead.)*

Once compiled, open your browser and navigate to:
```text
http://localhost:4200/
```
