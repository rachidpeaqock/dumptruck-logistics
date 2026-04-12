import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { STATUS_LABELS, STATUS_COLORS, MATERIAL_LABELS } from '../../../models';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar [links]="navLinks" brandLink="/admin" />

    <div class="page container">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="page-title">📦 All Orders</h1>
          <p class="page-subtitle">{{ data()?.total || 0 }} total orders</p>
        </div>
        <button class="btn btn-ghost btn-sm" (click)="load()">↻ Refresh</button>
      </div>

      <div class="filter-tabs mb-4">
        @for (f of filters; track f.value) {
          <button class="filter-tab" [class.active]="statusFilter() === f.value" (click)="setStatus(f.value)">{{ f.label }}</button>
        }
      </div>

      @if (loading()) {
        <div class="text-center" style="padding:48px"><div class="spinner" style="width:32px;height:32px;margin:0 auto"></div></div>
      } @else {
        <div class="table-wrap card" style="padding:0">
          <table class="data-table">
            <thead>
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Driver</th>
                <th>Material</th>
                <th>Price</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              @for (o of data()?.orders; track o.id) {
                <tr>
                  <td><code class="text-xs">#{{ o.id.slice(-8).toUpperCase() }}</code></td>
                  <td>{{ o.customer?.name }}</td>
                  <td>{{ o.driver?.user?.name || '—' }}</td>
                  <td>{{ materialLabel(o.materialType) }} · {{ o.quantity }}{{ o.unit[0] }}</td>
                  <td>{{ o.acceptedPrice ? ('$' + o.acceptedPrice.toFixed(2)) : (o.budgetAmount ? ('$' + o.budgetAmount) : '—') }}</td>
                  <td><span class="badge" [class]="statusColor(o.status)">{{ statusLabel(o.status) }}</span></td>
                  <td class="text-xs text-muted">{{ o.createdAt | date:'MMM d' }}</td>
                </tr>
              }
            </tbody>
          </table>
          @if (!data()?.orders?.length) {
            <div class="text-center text-muted" style="padding:48px">No orders found</div>
          }
        </div>

        <!-- Pagination -->
        @if (data()?.pages > 1) {
          <div class="pagination mt-4">
            <button class="btn btn-ghost btn-sm" [disabled]="page() === 1" (click)="setPage(page() - 1)">← Prev</button>
            <span class="text-sm text-muted">Page {{ page() }} of {{ data()?.pages }}</span>
            <button class="btn btn-ghost btn-sm" [disabled]="page() === data()?.pages" (click)="setPage(page() + 1)">Next →</button>
          </div>
        }
      }
    </div>
  `,
  styles: [`
    .filter-tabs { display: flex; gap: 4px; flex-wrap: wrap; }
    .filter-tab { padding: 5px 12px; border: none; background: var(--border); border-radius: 999px; font-size: 12px; font-weight: 600; cursor: pointer; color: var(--text-muted); transition: all 0.15s; }
    .filter-tab.active { background: var(--primary); color: white; }
    .table-wrap { overflow-x: auto; }
    .data-table { width: 100%; border-collapse: collapse; font-size: 13px; }
    .data-table th { padding: 12px 16px; text-align: left; font-size: 11px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; border-bottom: 1px solid var(--border); background: var(--bg); }
    .data-table td { padding: 12px 16px; border-bottom: 1px solid var(--border); }
    .data-table tr:last-child td { border-bottom: none; }
    code { font-family: monospace; background: var(--bg); padding: 2px 6px; border-radius: 4px; }
    .pagination { display: flex; align-items: center; gap: 16px; justify-content: center; }
  `],
})
export class AdminOrdersComponent implements OnInit {
  private api = inject(ApiService);
  navLinks = [
    { path: '/admin', label: 'Dashboard' },
    { path: '/admin/fleet', label: 'Fleet' },
    { path: '/admin/orders', label: 'Orders' },
    { path: '/admin/pricing', label: 'Pricing' },
  ];
  loading = signal(true);
  data = signal<any>(null);
  page = signal(1);
  statusFilter = signal('');
  filters = [
    { label: 'All', value: '' },
    { label: '⏳ Pending', value: 'PENDING' },
    { label: '🔄 Active', value: 'MATCHED' },
    { label: '🚛 In Transit', value: 'IN_TRANSIT' },
    { label: '✅ Confirmed', value: 'CONFIRMED' },
    { label: '❌ Cancelled', value: 'CANCELLED' },
  ];

  ngOnInit() { this.load(); }
  load() {
    this.loading.set(true);
    this.api.getAdminOrders(this.page(), 20, this.statusFilter() || undefined).subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }
  setStatus(s: string) { this.statusFilter.set(s); this.page.set(1); this.load(); }
  setPage(p: number) { this.page.set(p); this.load(); }
  statusLabel(s: any) { return STATUS_LABELS[s as keyof typeof STATUS_LABELS] || s; }
  statusColor(s: any) { return STATUS_COLORS[s as keyof typeof STATUS_COLORS] || 'badge-gray'; }
  materialLabel(m: string) { return MATERIAL_LABELS[m as keyof typeof MATERIAL_LABELS] || m; }
}
