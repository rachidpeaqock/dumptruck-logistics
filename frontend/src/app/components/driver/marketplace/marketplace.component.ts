import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { AuthService } from '../../../services/auth.service';
import { SocketService } from '../../../services/socket.service';
import { ToastService } from '../../../services/toast.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Order, STATUS_LABELS, MATERIAL_LABELS } from '../../../models';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-marketplace',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar [links]="navLinks" brandLink="/driver" />

    <div class="page container">
      <!-- Driver status bar -->
      <div class="status-bar card mb-6">
        <div class="driver-status">
          <div class="status-dot" [class.online]="isOnline()"></div>
          <div>
            <div class="font-semibold">{{ isOnline() ? '🟢 Online' : '⚫ Offline' }}</div>
            <div class="text-sm text-muted">{{ isOnline() ? 'Accepting new jobs' : 'Toggle to start receiving jobs' }}</div>
          </div>
        </div>
        <label class="toggle-switch">
          <input type="checkbox" [checked]="isOnline()" (change)="toggleOnline()" />
          <div class="toggle-track"></div>
        </label>
      </div>

      <div class="market-layout">
        <!-- Job list -->
        <div class="jobs-section">
          <div class="flex items-center justify-between mb-4">
            <h2 class="section-title" style="margin:0">
              Available Jobs
              @if (orders().length > 0) { <span class="badge badge-orange">{{ orders().length }}</span> }
            </h2>
            <button class="btn btn-ghost btn-sm" (click)="loadJobs()">↻ Refresh</button>
          </div>

          @if (!isOnline()) {
            <div class="offline-state card text-center" style="padding:48px">
              <div style="font-size:48px;margin-bottom:16px">⚫</div>
              <h3>You're offline</h3>
              <p class="text-muted mt-2">Toggle online to see and accept jobs</p>
            </div>
          } @else if (loading()) {
            <div class="text-center" style="padding:48px">
              <div class="spinner" style="width:32px;height:32px;margin:0 auto"></div>
            </div>
          } @else if (orders().length === 0) {
            <div class="empty-state card">
              <div class="empty-icon">🔍</div>
              <div class="empty-title">No jobs available</div>
              <div class="empty-desc">New jobs will appear here and in real-time</div>
            </div>
          } @else {
            <div class="jobs-list">
              @for (o of orders(); track o.id) {
                <div class="job-card card">
                  <div class="job-header">
                    <div class="material-badge">
                      {{ materialIcon(o.materialType) }}
                      <span>{{ materialLabel(o.materialType) }}</span>
                    </div>
                    <div class="job-price">
                      @if (o.pricingModel === 'FIXED' && o.budgetAmount) {
                        <span class="price">\${{ o.budgetAmount | number:'1.0-0' }}</span>
                        <span class="text-xs text-muted">fixed</span>
                      } @else {
                        <span class="price-muted">Bidding</span>
                        @if (o.budgetAmount) { <span class="text-xs text-muted">Budget: \${{ o.budgetAmount }}</span> }
                      }
                    </div>
                  </div>
                  <div class="job-qty">{{ o.quantity }} {{ o.unit }}</div>
                  <div class="job-route">
                    <div class="route-row"><span class="dot-g">●</span><span class="truncate">{{ o.pickupAddress }}</span></div>
                    <div class="route-row"><span class="dot-r">●</span><span class="truncate">{{ o.dropoffAddress }}</span></div>
                  </div>
                  @if (o.estimatedDistanceKm) {
                    <div class="job-dist">{{ o.estimatedDistanceKm | number:'1.0-1' }} km route</div>
                  }
                  <div class="job-footer">
                    <span class="text-xs text-muted">{{ o.createdAt | date:'h:mm a' }}</span>
                    @if (o.isMultiTrip) { <span class="badge badge-blue">{{ o.tripCount }} trips</span> }
                    @if (o.pricingModel === 'FIXED') {
                      <button class="btn btn-primary btn-sm ml-auto" (click)="acceptFixed(o)">Accept Job</button>
                    } @else {
                      <button class="btn btn-outline btn-sm ml-auto" (click)="openBidModal(o)">Place Bid</button>
                    }
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Earnings summary -->
        <div class="side-panel">
          <div class="card">
            <h3 class="section-title">Today's Summary</h3>
            <div class="summary-stats">
              <div class="sum-stat">
                <div class="sum-value">{{ todayTrips }}</div>
                <div class="sum-label">Trips</div>
              </div>
              <div class="sum-stat">
                <div class="sum-value">\${{ todayEarnings | number:'1.0-0' }}</div>
                <div class="sum-label">Earned</div>
              </div>
              <div class="sum-stat">
                <div class="sum-value">{{ profile()?.rating?.toFixed(1) || '—' }}</div>
                <div class="sum-label">Rating</div>
              </div>
            </div>
            <hr class="divider" />
            <div class="nav-links-list">
              <a routerLink="/driver/earnings" class="side-link">💰 Full Earnings Report →</a>
              <a routerLink="/driver/profile" class="side-link">👤 Driver Profile →</a>
            </div>
          </div>

          <!-- Active job -->
          @if (activeJob()) {
            <div class="card mt-4 active-job-card">
              <div class="badge badge-orange mb-3">Active Job</div>
              <div class="font-semibold">{{ materialLabel(activeJob()!.materialType) }}</div>
              <div class="text-sm text-muted">{{ activeJob()!.quantity }} {{ activeJob()!.unit }}</div>
              <a [routerLink]="['/driver/job', activeJob()!.id]" class="btn btn-primary btn-full mt-3">
                View Active Job →
              </a>
            </div>
          }
        </div>
      </div>
    </div>

    <!-- Bid Modal -->
    @if (bidModal.open) {
      <div class="modal-overlay" (click)="closeBidModal()">
        <div class="modal card" (click)="$event.stopPropagation()">
          <h3 class="section-title">Place a Bid</h3>
          <div class="mb-4">
            <strong>{{ materialLabel(bidModal.order!.materialType) }}</strong> · {{ bidModal.order!.quantity }} {{ bidModal.order!.unit }}
            <div class="text-sm text-muted mt-1">{{ bidModal.order!.pickupAddress }} → {{ bidModal.order!.dropoffAddress }}</div>
            @if (bidModal.order!.budgetAmount) { <div class="text-sm mt-1">Customer budget: <strong>\${{ bidModal.order!.budgetAmount }}</strong></div> }
          </div>
          <div class="form-group">
            <label class="form-label">Your Bid Amount (USD) *</label>
            <input type="number" class="form-control" [(ngModel)]="bidModal.amount" placeholder="450" />
          </div>
          <div class="form-group">
            <label class="form-label">ETA to Pickup (minutes)</label>
            <input type="number" class="form-control" [(ngModel)]="bidModal.eta" placeholder="15" />
          </div>
          <div class="form-group">
            <label class="form-label">Message to Customer (optional)</label>
            <textarea class="form-control" [(ngModel)]="bidModal.note" placeholder="I'm 10 mins away, experienced with this material type..."></textarea>
          </div>
          <div class="modal-actions">
            <button class="btn btn-ghost" (click)="closeBidModal()">Cancel</button>
            <button class="btn btn-primary" (click)="submitBid()" [disabled]="!bidModal.amount">Submit Bid</button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .status-bar { display: flex; align-items: center; justify-content: space-between; padding: 16px 20px; }
    .driver-status { display: flex; align-items: center; gap: 12px; }
    .status-dot { width: 12px; height: 12px; border-radius: 50%; background: var(--border); flex-shrink: 0; }
    .status-dot.online { background: var(--success); box-shadow: 0 0 0 4px rgba(34,197,94,0.2); }
    .toggle-switch { position: relative; width: 52px; height: 28px; cursor: pointer; }
    .toggle-switch input { opacity: 0; width: 0; height: 0; position: absolute; }
    .toggle-track {
      position: absolute; inset: 0; border-radius: 999px; background: var(--border); transition: 0.2s;
    }
    .toggle-track::after {
      content: ''; position: absolute; width: 22px; height: 22px; border-radius: 50%;
      background: white; top: 3px; left: 3px; transition: 0.2s; box-shadow: var(--shadow);
    }
    .toggle-switch input:checked + .toggle-track { background: var(--success); }
    .toggle-switch input:checked + .toggle-track::after { transform: translateX(24px); }

    .market-layout { display: grid; grid-template-columns: 1fr 280px; gap: 24px; }
    .jobs-list { display: flex; flex-direction: column; gap: 12px; }
    .job-card { }
    .job-header { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 10px; }
    .material-badge { display: flex; align-items: center; gap: 8px; font-weight: 600; }
    .job-price { text-align: right; }
    .price { display: block; font-size: 22px; font-weight: 800; color: var(--primary); }
    .price-muted { display: block; font-size: 18px; font-weight: 700; color: var(--text-muted); }
    .job-qty { font-size: 14px; color: var(--text-muted); margin-bottom: 10px; }
    .job-route { display: flex; flex-direction: column; gap: 4px; margin-bottom: 8px; }
    .route-row { display: flex; align-items: center; gap: 8px; font-size: 13px; }
    .dot-g { color: var(--success); font-size: 10px; flex-shrink: 0; }
    .dot-r { color: var(--danger); font-size: 10px; flex-shrink: 0; }
    .job-dist { font-size: 13px; color: var(--text-muted); margin-bottom: 10px; }
    .job-footer { display: flex; align-items: center; gap: 8px; padding-top: 10px; border-top: 1px solid var(--border); }

    .summary-stats { display: flex; gap: 16px; text-align: center; }
    .sum-stat { flex: 1; }
    .sum-value { font-size: 24px; font-weight: 800; color: var(--primary); }
    .sum-label { font-size: 12px; color: var(--text-muted); margin-top: 2px; }
    .nav-links-list { display: flex; flex-direction: column; gap: 8px; }
    .side-link { font-size: 14px; color: var(--primary); font-weight: 500; }
    .active-job-card { border-color: var(--primary); background: #fff7ed; }

    .modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 200; display: flex; align-items: center; justify-content: center; padding: 24px; }
    .modal { width: 100%; max-width: 480px; }
    .modal-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: 16px; }

    @media (max-width: 900px) { .market-layout { grid-template-columns: 1fr; } }
  `],
})
export class MarketplaceComponent implements OnInit, OnDestroy {
  auth = inject(AuthService);
  private api = inject(ApiService);
  private socket = inject(SocketService);
  private toast = inject(ToastService);

  navLinks = [
    { path: '/driver', label: 'Jobs' },
    { path: '/driver/earnings', label: 'Earnings' },
    { path: '/driver/profile', label: 'Profile' },
  ];

  loading = signal(true);
  isOnline = signal(false);
  orders = signal<Order[]>([]);
  profile = signal<any>(null);
  activeJob = signal<Order | null>(null);
  todayTrips = 0;
  todayEarnings = 0;

  bidModal = { open: false, order: null as Order | null, amount: null as number | null, eta: null as number | null, note: '' };

  private subs: Subscription[] = [];

  ngOnInit() {
    this.loadProfile();
    this.loadJobs();
    this.loadActiveJob();
    this.socket.connect();
    this.subs.push(
      this.socket.onNewOrder().subscribe((o) => {
        if (this.isOnline()) {
          this.orders.update((orders) => [o, ...orders]);
          this.toast.info('New job available!');
        }
      }),
    );
  }

  loadProfile() {
    this.api.getDriverProfile().subscribe({
      next: (p: any) => { this.profile.set(p); this.isOnline.set(p.isOnline); },
      error: () => {},
    });
  }

  loadJobs() {
    this.loading.set(true);
    this.api.getOrders({ mine: false }).subscribe({
      next: (orders) => { this.orders.set(orders); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  loadActiveJob() {
    this.api.getOrders({ mine: true }).subscribe({
      next: (orders) => {
        const active = orders.find(o => ['MATCHED','EN_ROUTE_PICKUP','AT_PICKUP','IN_TRANSIT','DELIVERED'].includes(o.status));
        this.activeJob.set(active || null);
      },
      error: () => {},
    });
  }

  toggleOnline() {
    const newState = !this.isOnline();
    this.api.setAvailability(newState).subscribe({
      next: () => {
        this.isOnline.set(newState);
        this.socket.setAvailability(newState);
        this.toast.info(newState ? 'You are now online' : 'You are offline');
        if (newState) this.loadJobs();
      },
      error: () => this.toast.error('Failed to update availability'),
    });
  }

  acceptFixed(order: Order) {
    // For fixed-price: submit bid at the fixed price (auto-assign flow)
    this.api.submitBid({ orderId: order.id, amount: order.budgetAmount || 0 }).subscribe({
      next: () => {
        this.toast.success('Job accepted! Check active job.');
        this.orders.update(o => o.filter(x => x.id !== order.id));
        this.loadActiveJob();
      },
      error: (e) => this.toast.error(e.error?.message || 'Could not accept job'),
    });
  }

  openBidModal(order: Order) { this.bidModal = { open: true, order, amount: order.budgetAmount, eta: 15, note: '' }; }
  closeBidModal() { this.bidModal.open = false; }

  submitBid() {
    if (!this.bidModal.amount || !this.bidModal.order) return;
    this.api.submitBid({
      orderId: this.bidModal.order.id,
      amount: this.bidModal.amount,
      etaMinutes: this.bidModal.eta || undefined,
      note: this.bidModal.note || undefined,
    }).subscribe({
      next: () => {
        this.toast.success('Bid submitted!');
        this.closeBidModal();
      },
      error: (e) => this.toast.error(e.error?.message || 'Failed to submit bid'),
    });
  }

  materialIcon(m: string): string {
    const i: Record<string, string> = { SAND: '🏖️', GRAVEL: '🪨', ASPHALT: '🛣️', TOPSOIL: '🌱', COAL: '⚫', MULCH: '🌿', FILL_DIRT: '🟤', CRUSHED_STONE: '⛏️', DEMOLITION_DEBRIS: '🏗️', CONCRETE_DEBRIS: '🧱', OTHER: '📦' };
    return i[m] || '📦';
  }
  materialLabel(m: string) { return MATERIAL_LABELS[m as keyof typeof MATERIAL_LABELS] || m; }

  ngOnDestroy() { this.subs.forEach(s => s.unsubscribe()); }
}
