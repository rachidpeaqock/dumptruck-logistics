import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { AuthService } from '../../../services/auth.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Order, STATUS_LABELS, STATUS_COLORS } from '../../../models';

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar [links]="navLinks" brandLink="/customer" />

    <div class="page container">
      <div class="welcome-bar">
        <div>
          <h1 class="page-title">Good {{ greeting }}, {{ auth.user()?.name?.split(' ')[0] }} 👋</h1>
          <p class="page-subtitle">Manage your deliveries and track active orders</p>
        </div>
        <a routerLink="/customer/new-order" class="btn btn-primary btn-lg">
          + New Order
        </a>
      </div>

      <!-- Quick stats -->
      <div class="grid grid-4 gap-4 mb-6">
        @for (s of stats; track s.label) {
          <div class="stat-card">
            <div class="stat-icon">{{ s.icon }}</div>
            <div class="stat-value">{{ s.value }}</div>
            <div class="stat-label">{{ s.label }}</div>
          </div>
        }
      </div>

      <!-- Active Orders -->
      @if (activeOrders().length > 0) {
        <div class="mb-6">
          <h2 class="section-title">🔄 Active Orders</h2>
          <div class="orders-list">
            @for (o of activeOrders(); track o.id) {
              <a [routerLink]="['/customer/orders', o.id]" class="order-card card card-hover">
                <div class="order-header">
                  <span class="badge" [class]="statusColor(o.status)">{{ statusLabel(o.status) }}</span>
                  <span class="text-muted text-sm">{{ o.createdAt | date: 'MMM d, h:mm a' }}</span>
                </div>
                <div class="order-route">
                  <div class="route-point">
                    <span class="dot pickup">●</span>
                    <span>{{ o.pickupAddress }}</span>
                  </div>
                  <div class="route-line"></div>
                  <div class="route-point">
                    <span class="dot dropoff">●</span>
                    <span>{{ o.dropoffAddress }}</span>
                  </div>
                </div>
                <div class="order-meta">
                  <span>{{ materialLabel(o.materialType) }}</span>
                  <span>{{ o.quantity }} {{ o.unit }}</span>
                  @if (o.acceptedPrice) { <strong>\${{ o.acceptedPrice }}</strong> }
                  @if (o.estimatedDistanceKm) { <span>{{ o.estimatedDistanceKm | number:'1.0-1' }} km</span> }
                </div>
              </a>
            }
          </div>
        </div>
      }

      <!-- Recent Orders -->
      <div>
        <div class="flex items-center justify-between mb-4">
          <h2 class="section-title" style="margin:0">Recent Orders</h2>
          <a routerLink="/customer/orders" class="btn btn-ghost btn-sm">View all →</a>
        </div>

        @if (loading()) {
          <div class="text-center" style="padding: 48px">
            <div class="spinner" style="width:32px;height:32px;margin:0 auto"></div>
          </div>
        } @else if (recentOrders().length === 0) {
          <div class="empty-state card">
            <div class="empty-icon">🚛</div>
            <div class="empty-title">No orders yet</div>
            <div class="empty-desc">Create your first delivery request to get started</div>
            <a routerLink="/customer/new-order" class="btn btn-primary mt-4">Request a Truck</a>
          </div>
        } @else {
          <div class="orders-list">
            @for (o of recentOrders(); track o.id) {
              <a [routerLink]="['/customer/orders', o.id]" class="order-card card card-hover">
                <div class="order-header">
                  <span class="badge" [class]="statusColor(o.status)">{{ statusLabel(o.status) }}</span>
                  <span class="text-muted text-sm">{{ o.createdAt | date: 'MMM d' }}</span>
                </div>
                <div class="order-meta">
                  <span>{{ materialLabel(o.materialType) }}</span>
                  <span>{{ o.quantity }} {{ o.unit }}</span>
                  @if (o.acceptedPrice) { <strong>\${{ o.acceptedPrice }}</strong> }
                </div>
                <div class="text-sm text-muted">{{ o.pickupAddress }} → {{ o.dropoffAddress }}</div>
              </a>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .welcome-bar { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 24px; gap: 16px; }
    .stat-card { text-align: center; }
    .stat-icon { font-size: 28px; margin-bottom: 8px; }
    .orders-list { display: flex; flex-direction: column; gap: 12px; }
    .order-card { display: flex; flex-direction: column; gap: 10px; text-decoration: none; color: inherit; }
    .order-header { display: flex; align-items: center; justify-content: space-between; }
    .order-route { display: flex; flex-direction: column; gap: 6px; }
    .route-point { display: flex; align-items: center; gap: 8px; font-size: 14px; }
    .dot { font-size: 10px; }
    .dot.pickup { color: var(--success); }
    .dot.dropoff { color: var(--danger); }
    .route-line { height: 16px; width: 1px; background: var(--border); margin-left: 4px; }
    .order-meta { display: flex; gap: 16px; font-size: 13px; color: var(--text-muted); flex-wrap: wrap; }
    .order-meta strong { color: var(--text); }
    @media (max-width: 768px) { .welcome-bar { flex-direction: column; } }
  `],
})
export class CustomerDashboardComponent implements OnInit {
  auth = inject(AuthService);
  private api = inject(ApiService);

  loading = signal(true);
  allOrders = signal<Order[]>([]);

  navLinks = [
    { path: '/customer', label: 'Dashboard' },
    { path: '/customer/orders', label: 'My Orders' },
    { path: '/customer/new-order', label: 'New Order' },
  ];

  get greeting() {
    const h = new Date().getHours();
    if (h < 12) return 'morning';
    if (h < 17) return 'afternoon';
    return 'evening';
  }

  get stats() {
    const orders = this.allOrders();
    return [
      { icon: '📦', value: orders.length, label: 'Total Orders' },
      { icon: '🔄', value: orders.filter(o => ['MATCHED','EN_ROUTE_PICKUP','AT_PICKUP','IN_TRANSIT'].includes(o.status)).length, label: 'Active' },
      { icon: '✅', value: orders.filter(o => o.status === 'CONFIRMED').length, label: 'Completed' },
      { icon: '💰', value: '$' + orders.filter(o => o.acceptedPrice).reduce((s, o) => s + (o.acceptedPrice || 0), 0).toFixed(0), label: 'Total Spent' },
    ];
  }

  activeOrders = signal<Order[]>([]);
  recentOrders = signal<Order[]>([]);

  ngOnInit() {
    this.api.getOrders().subscribe({
      next: (orders) => {
        this.allOrders.set(orders);
        const active = orders.filter(o =>
          ['PENDING','BIDDING','MATCHED','EN_ROUTE_PICKUP','AT_PICKUP','IN_TRANSIT','DELIVERED'].includes(o.status)
        );
        this.activeOrders.set(active);
        this.recentOrders.set(orders.slice(0, 5));
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  statusLabel(s: any) { return STATUS_LABELS[s as keyof typeof STATUS_LABELS] || s; }
  statusColor(s: any) { return STATUS_COLORS[s as keyof typeof STATUS_COLORS] || 'badge-gray'; }
  materialLabel(m: string) { return m.replace(/_/g, ' '); }
}
