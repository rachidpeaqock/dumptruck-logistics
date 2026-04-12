import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { SocketService } from '../../../services/socket.service';
import { ToastService } from '../../../services/toast.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { Order, MATERIAL_LABELS, STATUS_LABELS } from '../../../models';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-active-job',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar [links]="navLinks" brandLink="/driver" />

    <div class="page container">
      @if (loading()) {
        <div class="text-center" style="padding:80px"><div class="spinner" style="width:40px;height:40px;margin:0 auto"></div></div>
      } @else if (!order()) {
        <div class="empty-state card">
          <div class="empty-icon">🔍</div>
          <div class="empty-title">No active job</div>
          <a routerLink="/driver" class="btn btn-primary mt-4">Browse Jobs</a>
        </div>
      } @else {
        <div class="job-layout">
          <div class="job-main">
            <!-- Status card -->
            <div class="status-card card">
              <div class="status-header">
                <div>
                  <h1 style="font-size:20px;font-weight:800">Active Delivery</h1>
                  <div class="badge badge-orange" style="margin-top:6px">{{ statusLabel(order()!.status) }}</div>
                </div>
                <div class="payout">
                  <div class="payout-amount">\${{ order()!.acceptedPrice | number:'1.2-2' }}</div>
                  <div class="payout-label">Your payout</div>
                </div>
              </div>

              <!-- Action buttons for status progression -->
              <div class="action-btns mt-4">
                @if (order()!.status === 'MATCHED') {
                  <button class="btn btn-primary btn-full btn-lg" (click)="updateStatus('EN_ROUTE_PICKUP')">
                    🚛 Start Driving to Pickup
                  </button>
                }
                @if (order()!.status === 'EN_ROUTE_PICKUP') {
                  <button class="btn btn-primary btn-full btn-lg" (click)="updateStatus('AT_PICKUP')">
                    📍 I've Arrived at Pickup
                  </button>
                }
                @if (order()!.status === 'AT_PICKUP') {
                  <button class="btn btn-primary btn-full btn-lg" (click)="updateStatus('IN_TRANSIT')">
                    ⬆️ Material Loaded — Start Delivery
                  </button>
                }
                @if (order()!.status === 'IN_TRANSIT') {
                  <div class="delivery-form">
                    <div class="form-group">
                      <label class="form-label">Delivery Photo URL</label>
                      <input type="text" class="form-control" [(ngModel)]="deliveryPhoto" placeholder="https://..." />
                    </div>
                    <div class="form-group">
                      <label class="form-label">Delivery Notes</label>
                      <textarea class="form-control" [(ngModel)]="deliveryNotes" placeholder="Material delivered, signed by site supervisor..."></textarea>
                    </div>
                    <button class="btn btn-primary btn-full btn-lg" (click)="markDelivered()">
                      ✅ Mark as Delivered
                    </button>
                  </div>
                }
                @if (['DELIVERED','CONFIRMED'].includes(order()!.status)) {
                  <div class="completed-banner">
                    <div style="font-size:48px">🎉</div>
                    <h3>Delivery Completed!</h3>
                    <p class="text-muted">Waiting for customer confirmation</p>
                    <a routerLink="/driver" class="btn btn-primary mt-4">Back to Jobs</a>
                  </div>
                }
              </div>
            </div>

            <!-- Order details -->
            <div class="card mt-4">
              <h3 class="section-title">Job Details</h3>
              <div class="detail-grid">
                <div class="detail-item"><span class="detail-label">Material</span><strong>{{ materialLabel(order()!.materialType) }}</strong></div>
                <div class="detail-item"><span class="detail-label">Quantity</span><strong>{{ order()!.quantity }} {{ order()!.unit }}</strong></div>
                @if (order()!.materialNotes) {
                  <div class="detail-item" style="grid-column:1/-1"><span class="detail-label">Notes</span><span>{{ order()!.materialNotes }}</span></div>
                }
              </div>
              <hr class="divider" />
              <div class="route-display">
                <div class="route-stop">
                  <div class="stop-icon">📍</div>
                  <div>
                    <div class="stop-label">PICKUP</div>
                    <div class="font-semibold">{{ order()!.pickupAddress }}</div>
                    <a class="text-xs" [href]="mapsLink(order()!.pickupLat, order()!.pickupLng)" target="_blank">Open in Maps →</a>
                  </div>
                </div>
                <div class="route-connector"></div>
                <div class="route-stop">
                  <div class="stop-icon">🏁</div>
                  <div>
                    <div class="stop-label">DROP-OFF</div>
                    <div class="font-semibold">{{ order()!.dropoffAddress }}</div>
                    <a class="text-xs" [href]="mapsLink(order()!.dropoffLat, order()!.dropoffLng)" target="_blank">Open in Maps →</a>
                  </div>
                </div>
              </div>
              @if (order()!.estimatedDistanceKm) {
                <div class="text-sm text-muted mt-3">📏 Route: {{ order()!.estimatedDistanceKm | number:'1.0-1' }} km</div>
              }
            </div>

            <!-- Customer info -->
            <div class="card mt-4">
              <h3 class="section-title">Customer</h3>
              <div class="driver-info">
                <div class="avatar">{{ order()!.customer?.name?.[0] || 'C' }}</div>
                <div>
                  <div class="font-semibold">{{ order()!.customer?.name }}</div>
                  @if (order()!.customer?.phone) {
                    <a [href]="'tel:' + order()!.customer!.phone" class="text-sm">📞 {{ order()!.customer!.phone }}</a>
                  }
                </div>
              </div>
              <!-- Chat -->
              <div class="chat-section mt-3">
                <div class="chat-messages">
                  @for (m of chatMessages(); track m.timestamp) {
                    <div class="chat-msg" [class.mine]="m.role === 'DRIVER'">
                      <span class="chat-text">{{ m.message }}</span>
                    </div>
                  }
                </div>
                <div class="chat-input mt-2">
                  <input class="form-control" [(ngModel)]="chatMsg" placeholder="Message customer..." (keyup.enter)="sendChat()" />
                  <button class="btn btn-primary btn-sm" (click)="sendChat()">Send</button>
                </div>
              </div>
            </div>
          </div>

          <!-- Location tracking panel -->
          <div class="tracking-panel">
            <div class="card">
              <h3 class="section-title">Location Tracking</h3>
              <div class="location-status">
                <div class="loc-dot" [class.active]="trackingActive()"></div>
                <span>{{ trackingActive() ? 'Live location broadcasting' : 'Location off' }}</span>
              </div>
              @if (currentLocation()) {
                <div class="coords mt-2 text-xs text-muted">
                  {{ currentLocation()!.lat | number:'1.4-4' }}, {{ currentLocation()!.lng | number:'1.4-4' }}
                </div>
              }
              <button class="btn btn-sm mt-3" [class.btn-danger]="trackingActive()" [class.btn-primary]="!trackingActive()" (click)="toggleTracking()">
                {{ trackingActive() ? '⏹ Stop Tracking' : '▶ Start Tracking' }}
              </button>
              <p class="text-xs text-muted mt-2">Tracking updates customer's map view in real-time</p>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .job-layout { display: grid; grid-template-columns: 1fr 260px; gap: 24px; align-items: start; }
    .status-card { }
    .status-header { display: flex; justify-content: space-between; align-items: flex-start; }
    .payout { text-align: right; }
    .payout-amount { font-size: 32px; font-weight: 900; color: var(--primary); }
    .payout-label { font-size: 12px; color: var(--text-muted); }
    .action-btns { }
    .completed-banner { text-align: center; padding: 32px 0; }
    .delivery-form { }
    .detail-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .detail-item { display: flex; flex-direction: column; gap: 2px; }
    .detail-label { font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; }
    .route-display { display: flex; flex-direction: column; }
    .route-stop { display: flex; gap: 12px; padding: 10px 0; }
    .stop-icon { font-size: 20px; }
    .stop-label { font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; margin-bottom: 2px; }
    .route-connector { height: 20px; width: 1px; background: var(--border); margin-left: 10px; }
    .driver-info { display: flex; align-items: center; gap: 12px; }
    .avatar { width:40px; height:40px; border-radius:50%; background:var(--primary-light); color:var(--primary-dark); font-size:16px; font-weight:700; display:flex; align-items:center; justify-content:center; }
    .chat-section { border-top: 1px solid var(--border); padding-top: 10px; }
    .chat-messages { max-height: 160px; overflow-y: auto; display: flex; flex-direction: column; gap: 6px; margin-bottom: 6px; }
    .chat-msg { max-width: 80%; }
    .chat-msg.mine { align-self: flex-end; }
    .chat-text { display: inline-block; background: var(--bg); padding: 7px 12px; border-radius: var(--radius-sm); font-size: 13px; }
    .chat-msg.mine .chat-text { background: var(--primary); color: white; }
    .chat-input { display: flex; gap: 8px; }
    .location-status { display: flex; align-items: center; gap: 8px; font-size: 13px; }
    .loc-dot { width: 10px; height: 10px; border-radius: 50%; background: var(--border); flex-shrink: 0; }
    .loc-dot.active { background: var(--success); animation: blink 1s infinite; }
    @keyframes blink { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
    .coords { font-family: monospace; }
    @media (max-width: 900px) { .job-layout { grid-template-columns: 1fr; } }
  `],
})
export class ActiveJobComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);
  private socket = inject(SocketService);
  private toast = inject(ToastService);

  navLinks = [
    { path: '/driver', label: 'Jobs' },
    { path: '/driver/earnings', label: 'Earnings' },
  ];

  loading = signal(true);
  order = signal<Order | null>(null);
  chatMessages = signal<any[]>([]);
  chatMsg = '';
  deliveryPhoto = '';
  deliveryNotes = '';
  trackingActive = signal(false);
  currentLocation = signal<{ lat: number; lng: number } | null>(null);

  private subs: Subscription[] = [];
  private locationInterval: any;

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.api.getOrder(id).subscribe({
      next: (o) => { this.order.set(o); this.loading.set(false); this.initSocket(id); },
      error: () => this.loading.set(false),
    });
  }

  initSocket(orderId: string) {
    this.socket.connect();
    this.socket.watchOrder(orderId);
    this.subs.push(
      this.socket.onOrderStatus().subscribe((d) => {
        if (d.orderId === orderId) this.order.update(o => o ? { ...o, status: d.status as any } : o);
      }),
      this.socket.onChatMessage().subscribe((m) => this.chatMessages.update(msgs => [...msgs, m])),
    );
  }

  updateStatus(status: any) {
    this.api.updateOrderStatus(this.order()!.id, status).subscribe({
      next: (o) => { this.order.set(o); this.toast.success(`Status updated: ${STATUS_LABELS[status]}`); },
      error: (e) => this.toast.error(e.error?.message || 'Failed'),
    });
  }

  markDelivered() {
    this.api.updateOrderStatus(this.order()!.id, 'DELIVERED', {
      deliveryPhotoUrl: this.deliveryPhoto || undefined,
      deliveryNotes: this.deliveryNotes || undefined,
    }).subscribe({
      next: (o) => { this.order.set(o); this.toast.success('Delivery marked! Awaiting customer confirmation.'); },
      error: (e) => this.toast.error(e.error?.message || 'Failed'),
    });
  }

  toggleTracking() {
    if (this.trackingActive()) {
      clearInterval(this.locationInterval);
      this.trackingActive.set(false);
    } else {
      this.trackingActive.set(true);
      this.pushLocation();
      this.locationInterval = setInterval(() => this.pushLocation(), 5000);
    }
  }

  pushLocation() {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        this.currentLocation.set({ lat, lng });
        this.socket.sendLocation(lat, lng, this.order()?.id);
        this.api.updateLocation(lat, lng).subscribe();
      });
    } else {
      // Demo: simulate movement
      const lat = 40.7128 + Math.random() * 0.01;
      const lng = -74.006 + Math.random() * 0.01;
      this.currentLocation.set({ lat, lng });
      this.socket.sendLocation(lat, lng, this.order()?.id);
    }
  }

  sendChat() {
    if (!this.chatMsg.trim() || !this.order()) return;
    this.socket.sendChatMessage(this.order()!.id, this.chatMsg);
    this.chatMessages.update(m => [...m, { role: 'DRIVER', message: this.chatMsg, timestamp: Date.now() }]);
    this.chatMsg = '';
  }

  mapsLink(lat: number, lng: number) {
    return `https://maps.google.com/?q=${lat},${lng}`;
  }

  statusLabel(s: any) { return STATUS_LABELS[s as keyof typeof STATUS_LABELS] || s; }
  materialLabel(m: string) { return MATERIAL_LABELS[m as keyof typeof MATERIAL_LABELS] || m; }

  ngOnDestroy() {
    this.subs.forEach(s => s.unsubscribe());
    clearInterval(this.locationInterval);
  }
}
