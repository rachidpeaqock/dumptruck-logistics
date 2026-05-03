import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../../services/auth.service';
import { ToastService } from '../../../services/toast.service';

const TOKEN_KEY = 'dt_token';
const ROLE_KEY = 'dt_role';

@Component({
  selector: 'app-oauth-callback',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="callback-page">
      <div class="callback-card card">
        <div class="auth-logo">
          <span>🚛</span>
          <strong>DumpTruck</strong>
        </div>
        <div class="spinner-lg"></div>
        <h2>Signing you in…</h2>
        <p class="text-muted">One moment while we finish setting up your session.</p>
      </div>
    </div>
  `,
  styles: [`
    .callback-page {
      min-height: 100vh; display: flex; align-items: center; justify-content: center;
      background: linear-gradient(135deg, #fff7ed 0%, #fed7aa 100%); padding: 24px;
    }
    .callback-card {
      width: 100%; max-width: 420px; padding: 40px; text-align: center;
    }
    .auth-logo {
      display: flex; align-items: center; justify-content: center; gap: 8px;
      font-size: 24px; color: var(--primary); margin-bottom: 24px;
    }
    .auth-logo span { font-size: 32px; }
    h2 { font-size: 22px; font-weight: 700; margin: 16px 0 4px; }
    .spinner-lg {
      width: 48px; height: 48px; margin: 0 auto;
      border: 4px solid var(--border); border-top-color: var(--primary);
      border-radius: 50%; animation: spin 0.8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `],
})
export class OAuthCallbackComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  ngOnInit() {
    const token = this.route.snapshot.queryParamMap.get('token');
    const role = this.route.snapshot.queryParamMap.get('role');
    const error = this.route.snapshot.queryParamMap.get('error');

    if (error || !token || !role) {
      this.toast.error(error || 'Sign-in failed. Please try again.');
      this.router.navigate(['/login']);
      return;
    }

    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(ROLE_KEY, role);
    this.auth.loadCurrentUser();
    this.toast.success('Signed in!');
    setTimeout(() => this.auth.redirectToDashboard(), 200);
  }
}
