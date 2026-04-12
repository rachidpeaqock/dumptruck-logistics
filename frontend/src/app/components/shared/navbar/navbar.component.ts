import { Component, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <nav class="navbar">
      <div class="navbar-content">
        <a class="navbar-brand" [routerLink]="brandLink">
          <span class="brand-icon">🚛</span>
          <span class="brand-name">DumpTruck</span>
        </a>

        <div class="navbar-links hide-mobile">
          @for (link of links; track link.label) {
            <a [routerLink]="link.path" routerLinkActive="nav-active" class="nav-link">
              {{ link.label }}
            </a>
          }
        </div>

        <div class="navbar-right">
          @if (auth.user()) {
            <div class="user-chip">
              <div class="avatar-sm">{{ initials }}</div>
              <span class="hide-mobile">{{ auth.user()?.name }}</span>
            </div>
            <button class="btn btn-ghost btn-sm" (click)="auth.logout()">Sign out</button>
          }
        </div>
      </div>
    </nav>
  `,
  styles: [`
    .navbar {
      background: white;
      border-bottom: 1px solid var(--border);
      position: sticky; top: 0; z-index: 100;
      height: 64px;
    }
    .navbar-content {
      max-width: 1200px; margin: 0 auto; padding: 0 16px;
      height: 100%; display: flex; align-items: center; gap: 24px;
    }
    .navbar-brand {
      display: flex; align-items: center; gap: 8px;
      font-weight: 800; font-size: 20px; color: var(--primary);
      text-decoration: none;
    }
    .brand-icon { font-size: 24px; }
    .navbar-links { display: flex; gap: 4px; margin-left: 8px; }
    .nav-link {
      padding: 6px 14px; border-radius: var(--radius-sm);
      color: var(--text-muted); font-size: 14px; font-weight: 500;
      text-decoration: none; transition: all 0.15s;
    }
    .nav-link:hover, .nav-active { background: var(--bg); color: var(--text); }
    .navbar-right { margin-left: auto; display: flex; align-items: center; gap: 12px; }
    .user-chip {
      display: flex; align-items: center; gap: 8px;
      font-size: 14px; font-weight: 500;
    }
    .avatar-sm {
      width: 32px; height: 32px; border-radius: 50%;
      background: var(--primary-light); color: var(--primary-dark);
      font-size: 13px; font-weight: 700;
      display: flex; align-items: center; justify-content: center;
    }
  `],
})
export class NavbarComponent {
  @Input() links: { path: string; label: string }[] = [];
  @Input() brandLink = '/';
  auth = inject(AuthService);

  get initials() {
    return (this.auth.user()?.name || 'U').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  }
}
