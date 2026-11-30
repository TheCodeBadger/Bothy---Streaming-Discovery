import { Component, input } from '@angular/core';
import { RegionWatchProviders } from '../../../discover/services/tmdb/tmdb';

@Component({
    selector: 'app-provider',
    templateUrl: './provider.html',
    styleUrl: './provider.scss',
})
export class ProviderComponent {
    providers = input<RegionWatchProviders | null>(null);

    hasProviders(): boolean {
        const p = this.providers();
        if (!p) {
            return false;
        }
        return Boolean(p.flatrate?.length || p.rent?.length || p.buy?.length);
    }
}