import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Order, STATUS_LABELS, STATUS_COLORS, MATERIAL_LABELS } from '../../../models';

@Component({
  selector: 'app-order-list',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar [links]="navLinks" brandLink="/customer" />

    <div class="page container">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="page-title">My Orders</h1>
          <p class="page-subtitle">{{ orders().length }} total orders</p>
        </div>
        <a routerLink="/customer/new-order" class="btn btn-primary">+ New Order</a>
      </div>

      <!-- Filter tabs -->
      <div class="filter-tabs mb-4">
        @for (f of filters; track f.value) {
          <button
            class="filter-tab"
            [class.active]="activeFilter() === f.value"
            (click)="setFilter(f.value)"
          >
            {{ f.label }}
          </button>
        }
      </div>

      @if (loading()) {
        <div class="text-center" style="padding:48px">
          <div class="spinner" style="width:32px;height:32px;margin:0 auto"></div>
        </div>
      } @else if (filtered().length === 0) {
        <div class="empty-state card">
          <div class="empty-icon">📦</div>
          <div class="empty-title">No orders found</div>
          <div class="empty-desc">
            @if (activeFilter() === 'all') { Place your first order to get started }
            @else { No orders with this status }
          </div>
        </div>
      } @else {
        <div class="orders-grid">
          @for (o of filtered(); track o.id) {
            <a [routerLink]="['/customer/orders', o.id]" class="order-card card card-hover">
              <div class="order-top">
                <span class="badge" [class]="statusColor(o.status)">{{ statusLabel(o.status) }}</span>
                <span class="text-xs text-muted">{{ o.createdAt | date:'MMM d, y' }}</span>
              </div>
              <div class="material-row">
                <span class="material-icon">{{ materialIcon(o.materialType) }}</span>
                <div>
                  <div class="font-semibold">{{ materialLabel(o.materialType) }}</div>
                  <div class="text-sm text-muted">{{ o.quantity }} {{ o.unit }}</div>
                </div>
                @if (o.acceptedPrice) {
                  <div class="price ml-auto">\${{ o.acceptedPrice | number:'1.2-2' }}</div>
                } @else if (o.budgetAmount) {
                  <div class="budget ml-auto text-muted">Budget: \${{ o.budgetAmount }}</div>
                }
              </div>
              <div class="route">
                <div class="route-row"><span class="dot-g">●</span><span class="truncate">{{ o.pickupAddress }}</span></div>
                <div class="route-row"><span class="dot-r">●</span><span class="truncate">{{ o.dropoffAddress }}</span></div>
              </div>
              <div class="order-footer">
                <span class="text-xs text-muted">{{ o.pricingModel === 'BIDDING' ? '🤝 Bidding' : '⚡ Fixed' }}</span>
                @if (o._count && o._count.bids > 0) {
                  <span class="badge badge-blue">{{ o._count.bids }} bids</span>
                }
                @if (o.estimatedDistanceKm) {
                  <span class="text-xs text-muted">{{ o.estimatedDistanceKm | number:'1.0-1' }} km</span>
                }
              </div>
            </a>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .filter-tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--border); padding-bottom: 0; }
    .filter-tab {
      padding: 8px 16px; font-size: 14px; font-weight: 500;
      border: none; background: none; cursor: pointer; color: var(--text-muted);
      border-bottom: 2px solid transparent; margin-bottom: -1px; transition: all 0.15s;
    }
    .filter-tab.active { color: var(--primary); border-bottom-color: var(--primary); }
    .orders-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 16px; }
    .order-card { text-decoration: none; color: inherit; display: flex; flex-direction: column; gap: 12px; }
    .order-top { display: flex; justify-content: space-between; align-items: center; }
    .material-row { display: flex; align-items: center; gap: 12px; }
    .material-icon { font-size: 28px; }
    .price { font-size: 20px; font-weight: 800; color: var(--primary); }
    .budget { font-size: 14px; }
    .route { display: flex; flex-direction: column; gap: 4px; }
    .route-row { display: flex; align-items: center; gap: 8px; font-size: 13px; max-width: 100%; }
    .dot-g { color: var(--success); font-size: 10px; flex-shrink: 0; }
    .dot-r { color: var(--danger); font-size: 10px; flex-shrink: 0; }
    .order-footer { display: flex; align-items: center; gap: 8px; padding-top: 8px; border-top: 1px solid var(--border); }
  `],
})
export class OrderListComponent implements OnInit {
  private api = inject(ApiService);
  navLinks = [
    { path: '/customer', label: 'Dashboard' },
    { path: '/customer/orders', label: 'My Orders' },
    { path: '/customer/new-order', label: 'New Order' },
  ];

  loading = signal(true);
  orders = signal<Order[]>([]);
  activeFilter = signal('all');

  filters = [
    { label: 'All', value: 'all' },
    { label: '🔄 Active', value: 'active' },
    { label: '✅ Completed', value: 'completed' },
    { label: '❌ Cancelled', value: 'cancelled' },
  ];

  filtered = signal<Order[]>([]);

  ngOnInit() {
    this.api.getOrders().subscribe({
      next: (orders) => { this.orders.set(orders); this.applyFilter(); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  setFilter(f: string) { this.activeFilter.set(f); this.applyFilter(); }

  applyFilter() {
    const all = this.orders();
    const f = this.activeFilter();
    if (f === 'active') this.filtered.set(all.filter(o => ['PENDING','BIDDING','MATCHED','EN_ROUTE_PICKUP','AT_PICKUP','IN_TRANSIT','DELIVERED'].includes(o.status)));
    else if (f === 'completed') this.filtered.set(all.filter(o => o.status === 'CONFIRMED'));
    else if (f === 'cancelled') this.filtered.set(all.filter(o => o.status === 'CANCELLED'));
    else this.filtered.set(all);
  }

  statusLabel(s: any) { return STATUS_LABELS[s as keyof typeof STATUS_LABELS] || s; }
  statusColor(s: any) { return STATUS_COLORS[s as keyof typeof STATUS_COLORS] || 'badge-gray'; }
  materialLabel(m: string) { return MATERIAL_LABELS[m as keyof typeof MATERIAL_LABELS] || m; }
  materialIcon(m: string): string {
    const icons: Record<string, string> = { SAND: '🏖️', GRAVEL: '🪨', ASPHALT: '🛣️', TOPSOIL: '🌱', COAL: '⚫', MULCH: '🌿', FILL_DIRT: '🟤', CRUSHED_STONE: '⛏️', DEMOLITION_DEBRIS: '🏗️', CONCRETE_DEBRIS: '🧱', OTHER: '📦' };
    return icons[m] || '📦';
  }
}
