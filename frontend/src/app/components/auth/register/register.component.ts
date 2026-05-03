import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card card">
        <div class="auth-logo">
          <span>🚛</span>
          <strong>DumpTruck</strong>
        </div>
        <h1 class="auth-title">Create your account</h1>

        <!-- Role Selector -->
        <div class="role-selector">
          <button
            class="role-btn"
            [class.active]="role === 'CUSTOMER'"
            (click)="role = 'CUSTOMER'"
          >
            <span class="role-icon">👷</span>
            <div>
              <strong>Customer</strong>
              <p>Request hauling services</p>
            </div>
          </button>
          <button
            class="role-btn"
            [class.active]="role === 'DRIVER'"
            (click)="role = 'DRIVER'"
          >
            <span class="role-icon">🚛</span>
            <div>
              <strong>Driver</strong>
              <p>Earn by hauling materials</p>
            </div>
          </button>
        </div>

        <form (ngSubmit)="onSubmit()">
          <div class="form-group">
            <label class="form-label">Full Name</label>
            <input type="text" class="form-control" [(ngModel)]="name" name="name" placeholder="John Smith" required />
          </div>
          <div class="form-group">
            <label class="form-label">Email</label>
            <input type="email" class="form-control" [(ngModel)]="email" name="email" placeholder="you@company.com" required />
          </div>
          <div class="form-group">
            <label class="form-label">Phone (optional)</label>
            <input type="tel" class="form-control" [(ngModel)]="phone" name="phone" placeholder="+1 555 0100" />
          </div>
          <div class="form-group">
            <label class="form-label">Password</label>
            <input type="password" class="form-control" [(ngModel)]="password" name="password" placeholder="Min 8 characters" required minlength="8" />
          </div>

          <button type="submit" class="btn btn-primary btn-full btn-lg mt-4" [disabled]="loading()">
            @if (loading()) { <span class="spinner"></span> Registering... }
            @else { Create Account as {{ role === 'DRIVER' ? 'Driver' : 'Customer' }} }
          </button>
        </form>

        <div class="oauth-divider"><span>or sign up with</span></div>

        <div class="oauth-buttons">
          <button type="button" class="oauth-btn google" (click)="signUpWithGoogle()">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.6 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C33.6 5.7 29 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"/>
              <path fill="#FF3D00" d="M6.3 14.1l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C33.6 5.7 29 4 24 4 16.4 4 9.8 8.3 6.3 14.1z"/>
              <path fill="#4CAF50" d="M24 44c5 0 9.5-1.9 12.9-5l-6-4.9C29 35.6 26.6 36 24 36c-5.3 0-9.7-3.4-11.3-8l-6.5 5C9.6 39.6 16.2 44 24 44z"/>
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.5l6 4.9C40.7 35.4 44 30.2 44 24c0-1.3-.1-2.3-.4-3.5z"/>
            </svg>
            <span>Google</span>
          </button>
          <button type="button" class="oauth-btn facebook" (click)="signUpWithFacebook()">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#1877F2" d="M24 12C24 5.4 18.6 0 12 0S0 5.4 0 12c0 6 4.4 11 10.1 11.9V15.5H7.1V12h3.1V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 1-2 1.9V12h3.3l-.5 3.5h-2.7v8.4C19.6 23 24 18 24 12z"/>
            </svg>
            <span>Facebook</span>
          </button>
        </div>

        <p class="auth-switch">
          Already have an account? <a routerLink="/login">Sign in</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%); padding: 24px;
    }
    .auth-card { width: 100%; max-width: 460px; padding: 40px; }
    .auth-logo {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      font-size: 24px; color: var(--primary); margin-bottom: 24px;
    }
    .auth-logo span { font-size: 32px; }
    .auth-title { font-size: 26px; font-weight: 800; text-align: center; margin-bottom: 20px; }
    .auth-switch { text-align: center; margin-top: 20px; font-size: 14px; color: var(--text-muted); }
    .role-selector { display: flex; gap: 12px; margin-bottom: 24px; }
    .role-btn {
      flex: 1; display: flex; align-items: center; gap: 12px; padding: 14px;
      border: 2px solid var(--border); border-radius: var(--radius); background: white;
      cursor: pointer; text-align: left; transition: all 0.15s;
    }
    .role-btn.active { border-color: var(--primary); background: #fff7ed; }
    .role-icon { font-size: 28px; flex-shrink: 0; }
    .role-btn strong { display: block; font-size: 14px; font-weight: 700; }
    .role-btn p { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
    .oauth-divider {
      display: flex; align-items: center; gap: 12px; margin: 20px 0 14px;
      color: var(--text-muted); font-size: 12px; font-weight: 600; text-transform: uppercase;
    }
    .oauth-divider::before, .oauth-divider::after {
      content: ''; flex: 1; height: 1px; background: var(--border);
    }
    .oauth-buttons { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .oauth-btn {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      padding: 11px 14px; border: 1px solid var(--border); border-radius: var(--radius);
      background: white; cursor: pointer; font-size: 14px; font-weight: 600;
      transition: all 0.15s; color: var(--text);
    }
    .oauth-btn:hover { background: #f9fafb; border-color: #cbd5e1; }
    .oauth-btn svg { flex-shrink: 0; }
  `],
})
export class RegisterComponent {
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  name = '';
  email = '';
  phone = '';
  password = '';
  role: 'CUSTOMER' | 'DRIVER' = 'CUSTOMER';
  loading = signal(false);

  constructor() {
    this.route.queryParams.subscribe((p) => {
      if (p['role'] === 'DRIVER') this.role = 'DRIVER';
    });
  }

  signUpWithGoogle() {
    window.location.href = `${environment.apiUrl}/auth/google?state=${this.role}`;
  }

  signUpWithFacebook() {
    window.location.href = `${environment.apiUrl}/auth/facebook?state=${this.role}`;
  }

  onSubmit() {
    if (!this.name || !this.email || !this.password) return;
    this.loading.set(true);
    this.auth.register({ name: this.name, email: this.email, phone: this.phone || undefined, password: this.password, role: this.role }).subscribe({
      next: () => {
        this.toast.success('Account created! Welcome to DumpTruck.');
        this.auth.redirectToDashboard();
      },
      error: (e) => {
        this.toast.error(e.error?.message || 'Registration failed');
        this.loading.set(false);
      },
    });
  }
}
