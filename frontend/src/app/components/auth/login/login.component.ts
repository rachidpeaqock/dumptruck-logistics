import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card card">
        <div class="auth-logo">
          <span>🚛</span>
          <strong>DumpTruck</strong>
        </div>
        <h1 class="auth-title">Welcome back</h1>
        <p class="text-muted text-center mb-4">Sign in to your account</p>

        <form (ngSubmit)="onSubmit()" #f="ngForm">
          <div class="form-group">
            <label class="form-label">Email</label>
            <input
              type="email"
              class="form-control"
              [(ngModel)]="email"
              name="email"
              placeholder="you@company.com"
              required
            />
          </div>
          <div class="form-group">
            <label class="form-label">Password</label>
            <div class="pw-wrap">
              <input
                [type]="showPw ? 'text' : 'password'"
                class="form-control"
                [(ngModel)]="password"
                name="password"
                placeholder="••••••••"
                required
              />
              <button type="button" class="pw-toggle" (click)="showPw = !showPw">
                {{ showPw ? '🙈' : '👁️' }}
              </button>
            </div>
          </div>

          <button type="submit" class="btn btn-primary btn-full btn-lg mt-4" [disabled]="loading()">
            @if (loading()) { <span class="spinner"></span> Signing in... } @else { Sign In }
          </button>
        </form>

        <div class="oauth-divider"><span>or continue with</span></div>

        <div class="oauth-buttons">
          <button type="button" class="oauth-btn google" (click)="signInWithGoogle()">
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.6 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C33.6 5.7 29 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.3-.4-3.5z"/>
              <path fill="#FF3D00" d="M6.3 14.1l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C33.6 5.7 29 4 24 4 16.4 4 9.8 8.3 6.3 14.1z"/>
              <path fill="#4CAF50" d="M24 44c5 0 9.5-1.9 12.9-5l-6-4.9C29 35.6 26.6 36 24 36c-5.3 0-9.7-3.4-11.3-8l-6.5 5C9.6 39.6 16.2 44 24 44z"/>
              <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4 5.5l6 4.9C40.7 35.4 44 30.2 44 24c0-1.3-.1-2.3-.4-3.5z"/>
            </svg>
            <span>Google</span>
          </button>
          <button type="button" class="oauth-btn facebook" (click)="signInWithFacebook()">
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#1877F2" d="M24 12C24 5.4 18.6 0 12 0S0 5.4 0 12c0 6 4.4 11 10.1 11.9V15.5H7.1V12h3.1V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 1-2 1.9V12h3.3l-.5 3.5h-2.7v8.4C19.6 23 24 18 24 12z"/>
            </svg>
            <span>Facebook</span>
          </button>
        </div>

        <p class="auth-switch">
          Don't have an account?
          <a routerLink="/register">Create one</a>
        </p>

        <div class="demo-accounts">
          <p class="text-xs text-muted">Demo accounts:</p>
          <div class="demo-btns">
            <button class="btn btn-ghost btn-sm" (click)="fillDemo('customer')">👷 Customer</button>
            <button class="btn btn-ghost btn-sm" (click)="fillDemo('driver')">🚛 Driver</button>
            <button class="btn btn-ghost btn-sm" (click)="fillDemo('admin')">⚙️ Admin</button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%); padding: 24px;
    }
    .auth-card { width: 100%; max-width: 420px; padding: 40px; }
    .auth-logo {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      font-size: 24px; color: var(--primary); margin-bottom: 24px;
    }
    .auth-logo span { font-size: 32px; }
    .auth-title { font-size: 26px; font-weight: 800; text-align: center; margin-bottom: 4px; }
    .auth-switch { text-align: center; margin-top: 20px; font-size: 14px; color: var(--text-muted); }
    .pw-wrap { position: relative; }
    .pw-toggle {
      position: absolute; right: 12px; top: 50%; transform: translateY(-50%);
      background: none; border: none; cursor: pointer; font-size: 16px;
    }
    .demo-accounts { margin-top: 24px; padding-top: 16px; border-top: 1px solid var(--border); }
    .demo-btns { display: flex; gap: 8px; margin-top: 8px; }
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
export class LoginComponent {
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  email = '';
  password = '';
  showPw = false;
  loading = signal(false);

  signInWithGoogle() {
    window.location.href = `${environment.apiUrl}/auth/google`;
  }

  signInWithFacebook() {
    window.location.href = `${environment.apiUrl}/auth/facebook`;
  }

  fillDemo(type: string) {
    const demos: Record<string, { email: string; password: string }> = {
      customer: { email: 'customer@demo.com', password: 'demo1234' },
      driver:   { email: 'driver@demo.com',   password: 'demo1234' },
      admin:    { email: 'admin@demo.com',     password: 'demo1234' },
    };
    Object.assign(this, demos[type]);
  }

  onSubmit() {
    if (!this.email || !this.password) return;
    this.loading.set(true);
    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        this.toast.success('Welcome back!');
        this.auth.redirectToDashboard();
      },
      error: (e) => {
        this.toast.error(e.error?.message || 'Invalid credentials');
        this.loading.set(false);
      },
    });
  }
}
