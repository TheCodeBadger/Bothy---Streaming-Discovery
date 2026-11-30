import { Component, input } from '@angular/core';
import { Film } from '../../../discover/services/tmdb/tmdb';
import { FilmCardComponent } from '../film-card/film-card';

@Component({
    selector: 'app-title-grid',
    imports: [FilmCardComponent],
    templateUrl: './title-grid.html',
    styleUrl: './title-grid.scss',
})
export class TitleGridComponent {
    films = input.required<Film[]>();
    showRating = input<boolean>(true);
}