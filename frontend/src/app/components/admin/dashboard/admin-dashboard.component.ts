import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar [links]="navLinks" brandLink="/admin" />

    <div class="page container">
      <h1 class="page-title">⚙️ Admin Dashboard</h1>
      <p class="page-subtitle">Platform overview and operations</p>

      @if (loading()) {
        <div class="text-center" style="padding:48px"><div class="spinner" style="width:32px;height:32px;margin:0 auto"></div></div>
      } @else if (stats()) {
        <!-- Overview stats -->
        <div class="grid grid-4 gap-4 mb-6">
          <div class="stat-card card">
            <div class="stat-icon">👷</div>
            <div class="stat-value">{{ stats()!.overview.totalCustomers }}</div>
            <div class="stat-label">Customers</div>
          </div>
          <div class="stat-card card">
            <div class="stat-icon">🚛</div>
            <div class="stat-value">{{ stats()!.overview.totalDrivers }}</div>
            <div class="stat-label">Drivers</div>
            <div class="stat-sub badge badge-green">{{ stats()!.overview.onlineDrivers }} online</div>
          </div>
          <div class="stat-card card">
            <div class="stat-icon">📦</div>
            <div class="stat-value">{{ stats()!.overview.totalOrders }}</div>
            <div class="stat-label">Total Orders</div>
            <div class="stat-sub badge badge-orange">{{ stats()!.overview.activeOrders }} active</div>
          </div>
          <div class="stat-card card">
            <div class="stat-icon">💰</div>
            <div class="stat-value">\${{ stats()!.overview.platformRevenue | number:'1.0-0' }}</div>
            <div class="stat-label">Platform Revenue</div>
          </div>
        </div>

        <div class="dashboard-layout">
          <!-- Daily orders chart (simple) -->
          <div class="card">
            <h3 class="section-title">Orders Last 7 Days</h3>
            @if (stats()!.dailyStats?.length > 0) {
              <div class="bar-chart">
                @for (d of stats()!.dailyStats; track d.date) {
                  <div class="bar-col">
                    <div class="bar-val">{{ d.orders }}</div>
                    <div class="bar" [style.height.px]="barHeight(d.orders)"></div>
                    <div class="bar-date">{{ d.date | date:'EEE' }}</div>
                  </div>
                }
              </div>
            } @else {
              <div class="text-muted text-center" style="padding:24px">No order data yet</div>
            }
          </div>

          <!-- Material distribution -->
          <div class="card">
            <h3 class="section-title">Top Materials</h3>
            <div class="material-list">
              @for (m of stats()!.materialDistribution?.slice(0, 6); track m.material) {
                <div class="mat-row">
                  <span>{{ m.material.replace(/_/g,' ') }}</span>
                  <div class="mat-bar-wrap">
                    <div class="mat-bar" [style.width.%]="matPct(m.count)"></div>
                  </div>
                  <span class="mat-count">{{ m.count }}</span>
                </div>
              }
            </div>
          </div>
        </div>

        <!-- Quick actions -->
        <div class="quick-actions mt-6">
          <a routerLink="/admin/fleet" class="action-card card card-hover">
            <div class="action-icon">🚛</div>
            <div>
              <h3>Fleet Monitor</h3>
              <p class="text-sm text-muted">View all drivers, online status, locations</p>
            </div>
            <span class="ml-auto">→</span>
          </a>
          <a routerLink="/admin/orders" class="action-card card card-hover">
            <div class="action-icon">📦</div>
            <div>
              <h3>All Orders</h3>
              <p class="text-sm text-muted">Browse, filter and manage all orders</p>
            </div>
            <span class="ml-auto">→</span>
          </a>
          <a routerLink="/admin/pricing" class="action-card card card-hover">
            <div class="action-icon">💲</div>
            <div>
              <h3>Pricing Zones</h3>
              <p class="text-sm text-muted">Set surge multipliers for demand areas</p>
            </div>
            <span class="ml-auto">→</span>
          </a>
        </div>
      }
    </div>
  `,
  styles: [`
    .stat-card { text-align: center; }
    .stat-icon { font-size: 28px; margin-bottom: 8px; }
    .stat-value { font-size: 36px; font-weight: 900; color: var(--primary); }
    .stat-label { font-size: 13px; color: var(--text-muted); margin-top: 4px; }
    .stat-sub { margin-top: 8px; font-size: 11px; }

    .dashboard-layout { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 24px; }

    .bar-chart { display: flex; align-items: flex-end; gap: 8px; height: 140px; padding-top: 24px; }
    .bar-col { display: flex; flex-direction: column; align-items: center; gap: 4px; flex: 1; }
    .bar-val { font-size: 12px; font-weight: 600; color: var(--text-muted); }
    .bar { background: var(--primary); border-radius: 4px 4px 0 0; width: 100%; min-height: 4px; transition: height 0.3s; }
    .bar-date { font-size: 11px; color: var(--text-muted); }

    .material-list { display: flex; flex-direction: column; gap: 10px; }
    .mat-row { display: flex; align-items: center; gap: 10px; font-size: 13px; }
    .mat-bar-wrap { flex: 1; height: 8px; background: var(--border); border-radius: 4px; overflow: hidden; }
    .mat-bar { height: 100%; background: var(--primary); border-radius: 4px; }
    .mat-count { font-size: 12px; color: var(--text-muted); width: 24px; text-align: right; }

    .quick-actions { display: flex; flex-direction: column; gap: 12px; }
    .action-card { display: flex; align-items: center; gap: 16px; text-decoration: none; color: inherit; }
    .action-icon { font-size: 32px; flex-shrink: 0; }

    @media (max-width: 768px) { .dashboard-layout { grid-template-columns: 1fr; } }
  `],
})
export class AdminDashboardComponent implements OnInit {
  private api = inject(ApiService);
  navLinks = [
    { path: '/admin', label: 'Dashboard' },
    { path: '/admin/fleet', label: 'Fleet' },
    { path: '/admin/orders', label: 'Orders' },
    { path: '/admin/pricing', label: 'Pricing' },
  ];
  loading = signal(true);
  stats = signal<any>(null);

  ngOnInit() {
    this.api.getAdminStats().subscribe({
      next: (s) => { this.stats.set(s); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  maxOrders() {
    return Math.max(...(this.stats()?.dailyStats?.map((d: any) => d.orders) || [1]));
  }

  barHeight(count: number) {
    return Math.max(4, (count / this.maxOrders()) * 100);
  }

  maxMat() {
    return Math.max(...(this.stats()?.materialDistribution?.map((m: any) => m.count) || [1]));
  }

  matPct(count: number) {
    return (count / this.maxMat()) * 100;
  }
}
