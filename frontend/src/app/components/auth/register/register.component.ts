import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';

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
