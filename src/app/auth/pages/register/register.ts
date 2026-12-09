import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { Auth } from '../../services/auth';

@Component({
  selector: 'app-register',
  imports: [ButtonModule, InputTextModule, ReactiveFormsModule, RouterLink, MessageModule],
  templateUrl: './register.html',
  styleUrl: './register.scss',
})
export class Register {
  private fb = inject(FormBuilder);
  private authService = inject(Auth);
  private router = inject(Router);

  loading = false;
  error = '';

  registerForm = this.fb.group({
    username: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  onSubmit(): void {
    if (this.registerForm.invalid) return;
    this.loading = true;
    this.error = '';

    const { email, password, username } = this.registerForm.value;
    this.authService.register(email!, password!, username!).subscribe({
      next: ({ error }) => {
        this.loading = false;
        if (error) {
          this.error = error.message;
          return;
        }
        void this.router.navigate(['/']);
      },
      error: () => {
        this.loading = false;
        this.error = 'Something went wrong please try again';
      },
    });
  }
}