import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';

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
            @if (loading()) { <span class="spinner"></span> } Signing in...
            @else { Sign In }
          </button>
        </form>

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
  `],
})
export class LoginComponent {
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  email = '';
  password = '';
  showPw = false;
  loading = signal(false);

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
