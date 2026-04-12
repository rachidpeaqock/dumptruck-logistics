import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { ToastService } from '../../../services/toast.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { TRUCK_LABELS } from '../../../models';

@Component({
  selector: 'app-fleet',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar [links]="navLinks" brandLink="/admin" />

    <div class="page container">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="page-title">🚛 Fleet Monitor</h1>
          <p class="page-subtitle">{{ drivers().length }} drivers · {{ onlineCount() }} online</p>
        </div>
        <button class="btn btn-ghost btn-sm" (click)="load()">↻ Refresh</button>
      </div>

      <!-- Filter -->
      <div class="filter-tabs mb-4">
        @for (f of filters; track f.value) {
          <button class="filter-tab" [class.active]="filter() === f.value" (click)="setFilter(f.value)">{{ f.label }}</button>
        }
      </div>

      @if (loading()) {
        <div class="text-center" style="padding:48px"><div class="spinner" style="width:32px;height:32px;margin:0 auto"></div></div>
      } @else {
        <div class="fleet-grid">
          @for (d of filtered(); track d.id) {
            <div class="driver-card card">
              <div class="driver-top">
                <div class="driver-avatar">{{ d.user?.name?.[0] || 'D' }}</div>
                <div class="driver-info">
                  <div class="font-semibold">{{ d.user?.name }}</div>
                  <div class="text-xs text-muted">{{ d.user?.email }}</div>
                </div>
                <div class="status-badge badge ml-auto" [class.badge-green]="d.isOnline" [class.badge-gray]="!d.isOnline">
                  {{ d.isOnline ? 'Online' : 'Offline' }}
                </div>
              </div>
              <div class="driver-stats">
                <div class="ds"><span>Truck</span><strong>{{ truckLabel(d.truckType) }}</strong></div>
                <div class="ds"><span>Rating</span><strong>⭐ {{ d.rating?.toFixed(1) || 'N/A' }}</strong></div>
                <div class="ds"><span>Trips</span><strong>{{ d.totalTrips }}</strong></div>
                <div class="ds"><span>Earned</span><strong>\${{ d.totalEarningsUsd?.toFixed(0) }}</strong></div>
              </div>
              @if (d.plateNumber) {
                <div class="text-xs text-muted mt-2">🚘 {{ d.vehicleModel || 'Truck' }} · {{ d.plateNumber }}</div>
              }
              <div class="driver-actions mt-3">
                @if (!d.isVerified) {
                  <button class="btn btn-primary btn-sm" (click)="verify(d, true)">✓ Verify Driver</button>
                } @else {
                  <span class="badge badge-green">✅ Verified</span>
                  <button class="btn btn-ghost btn-sm ml-auto" (click)="verify(d, false)">Revoke</button>
                }
              </div>
            </div>
          }
        </div>
        @if (filtered().length === 0) {
          <div class="empty-state card">
            <div class="empty-icon">🚛</div>
            <div class="empty-title">No drivers found</div>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .filter-tabs { display: flex; gap: 4px; }
    .filter-tab { padding: 6px 16px; border: none; background: var(--border); border-radius: 999px; font-size: 13px; font-weight: 600; cursor: pointer; color: var(--text-muted); transition: all 0.15s; }
    .filter-tab.active { background: var(--primary); color: white; }
    .fleet-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
    .driver-card { }
    .driver-top { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
    .driver-avatar { width:40px; height:40px; border-radius:50%; background:var(--primary-light); color:var(--primary-dark); font-size:16px; font-weight:700; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
    .driver-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
    .ds { display: flex; flex-direction: column; gap: 1px; font-size: 13px; }
    .ds span { font-size: 11px; color: var(--text-muted); text-transform: uppercase; }
    .driver-actions { display: flex; align-items: center; gap: 8px; }
  `],
})
export class FleetComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  navLinks = [
    { path: '/admin', label: 'Dashboard' },
    { path: '/admin/fleet', label: 'Fleet' },
    { path: '/admin/orders', label: 'Orders' },
    { path: '/admin/pricing', label: 'Pricing' },
  ];

  loading = signal(true);
  drivers = signal<any[]>([]);
  filter = signal('all');
  filtered = signal<any[]>([]);

  filters = [
    { label: 'All', value: 'all' },
    { label: '🟢 Online', value: 'online' },
    { label: '✅ Verified', value: 'verified' },
    { label: '⏳ Pending', value: 'pending' },
  ];

  onlineCount = () => this.drivers().filter(d => d.isOnline).length;

  ngOnInit() { this.load(); }

  load() {
    this.loading.set(true);
    this.api.getAdminFleet().subscribe({
      next: (d) => { this.drivers.set(d); this.applyFilter(); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  setFilter(f: string) { this.filter.set(f); this.applyFilter(); }

  applyFilter() {
    const all = this.drivers();
    const f = this.filter();
    if (f === 'online') this.filtered.set(all.filter(d => d.isOnline));
    else if (f === 'verified') this.filtered.set(all.filter(d => d.isVerified));
    else if (f === 'pending') this.filtered.set(all.filter(d => !d.isVerified));
    else this.filtered.set(all);
  }

  verify(driver: any, isVerified: boolean) {
    this.api.verifyDriver(driver.id, isVerified).subscribe({
      next: () => {
        this.toast.success(isVerified ? 'Driver verified!' : 'Verification revoked');
        driver.isVerified = isVerified;
        this.applyFilter();
      },
      error: () => this.toast.error('Failed'),
    });
  }

  truckLabel(t: string) { return TRUCK_LABELS[t as keyof typeof TRUCK_LABELS] || t; }
}
