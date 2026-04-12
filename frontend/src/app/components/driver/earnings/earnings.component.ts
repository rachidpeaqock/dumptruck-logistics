import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';

@Component({
  selector: 'app-earnings',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar [links]="navLinks" brandLink="/driver" />

    <div class="page container">
      <h1 class="page-title">💰 Earnings Dashboard</h1>
      <p class="page-subtitle">Track your income and performance</p>

      @if (loading()) {
        <div class="text-center" style="padding:48px"><div class="spinner" style="width:32px;height:32px;margin:0 auto"></div></div>
      } @else if (data()) {
        <!-- Top stats -->
        <div class="grid grid-4 gap-4 mb-6">
          <div class="stat-card card">
            <div class="stat-value">\${{ data()!.totalEarnings | number:'1.2-2' }}</div>
            <div class="stat-label">Total Earned</div>
          </div>
          <div class="stat-card card">
            <div class="stat-value">\${{ data()!.monthEarnings | number:'1.2-2' }}</div>
            <div class="stat-label">This Month</div>
          </div>
          <div class="stat-card card">
            <div class="stat-value">{{ data()!.totalTrips }}</div>
            <div class="stat-label">Total Trips</div>
          </div>
          <div class="stat-card card">
            <div class="stat-value">⭐ {{ data()!.rating?.toFixed(1) || '—' }}</div>
            <div class="stat-label">Rating</div>
          </div>
        </div>

        <!-- Earnings breakdown -->
        @if (data()!.recentTrips?.length > 0) {
          <div class="card">
            <h3 class="section-title">Recent Trips</h3>
            <div class="trip-list">
              @for (t of data()!.recentTrips; track t.id) {
                <div class="trip-row">
                  <div class="trip-icon">🚛</div>
                  <div class="trip-info">
                    <div class="font-semibold">{{ t.order?.materialType?.replace(/_/g,' ') || 'Delivery' }}</div>
                    <div class="text-xs text-muted">{{ t.deliveredAt | date:'MMM d, y' }}</div>
                  </div>
                  <div class="trip-payout">
                    @if (t.driverPayoutUsd) {
                      <div class="payout-amount">\${{ t.driverPayoutUsd | number:'1.2-2' }}</div>
                    } @else {
                      <div class="text-muted">Pending</div>
                    }
                  </div>
                </div>
              }
            </div>
          </div>
        } @else {
          <div class="empty-state card">
            <div class="empty-icon">📊</div>
            <div class="empty-title">No trips yet</div>
            <div class="empty-desc">Complete your first delivery to see earnings here</div>
            <a routerLink="/driver" class="btn btn-primary mt-4">Browse Jobs</a>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .stat-card { .stat-value { font-size: 28px; font-weight: 800; color: var(--primary); } .stat-label { font-size: 13px; color: var(--text-muted); margin-top: 4px; } }
    .trip-list { display: flex; flex-direction: column; gap: 0; }
    .trip-row { display: flex; align-items: center; gap: 14px; padding: 14px 0; border-bottom: 1px solid var(--border); }
    .trip-row:last-child { border-bottom: none; }
    .trip-icon { font-size: 24px; flex-shrink: 0; }
    .trip-info { flex: 1; }
    .payout-amount { font-size: 18px; font-weight: 700; color: var(--success); }
  `],
})
export class EarningsComponent implements OnInit {
  private api = inject(ApiService);
  navLinks = [
    { path: '/driver', label: 'Jobs' },
    { path: '/driver/earnings', label: 'Earnings' },
    { path: '/driver/profile', label: 'Profile' },
  ];
  loading = signal(true);
  data = signal<any>(null);

  ngOnInit() {
    this.api.getEarnings().subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
}
