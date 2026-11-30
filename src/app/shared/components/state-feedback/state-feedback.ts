import { Component, input, output } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Button } from 'primeng/button';

export type FeedbackVariant = 'error' | 'empty';

@Component({
    selector: 'app-state-feedback',
    imports: [RouterLink, Button],
    templateUrl: './state-feedback.html',
    styleUrl: './state-feedback.scss',
})
export class StateFeedbackComponent {
    variant = input<FeedbackVariant>('empty');
    heading = input.required<string>();
    message = input.required<string>();
    actionLabel = input<string>();
    actionIcon = input<string>();
    actionRoute = input<string>();
    action = output<void>();
}