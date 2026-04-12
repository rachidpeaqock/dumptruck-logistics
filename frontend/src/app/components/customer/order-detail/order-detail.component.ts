import { Component, inject, OnInit, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { SocketService } from '../../../services/socket.service';
import { ToastService } from '../../../services/toast.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { TrackingMapComponent } from '../../shared/tracking-map/tracking-map.component';
import { Order, Bid, STATUS_LABELS, STATUS_COLORS, MATERIAL_LABELS } from '../../../models';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-order-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent, TrackingMapComponent],
  template: `
    <app-navbar [links]="navLinks" brandLink="/customer" />

    <div class="page container">
      @if (loading()) {
        <div class="text-center" style="padding:80px">
          <div class="spinner" style="width:40px;height:40px;margin:0 auto"></div>
          <p class="text-muted mt-4">Loading order...</p>
        </div>
      } @else if (order()) {
        <div class="detail-layout">

          <!-- ═══ LEFT COLUMN ═══════════════════════════════════════════ -->
          <div class="order-info">

            <!-- Header card -->
            <div class="order-header card">
              <div class="flex items-center justify-between mb-4">
                <a routerLink="/customer/orders" class="btn btn-ghost btn-sm">← Back</a>
                <span class="badge badge-lg" [class]="statusColor(order()!.status)">
                  {{ statusLabel(order()!.status) }}
                </span>
              </div>
              <h1 class="page-title">Order #{{ order()!.id.slice(-8).toUpperCase() }}</h1>
              <p class="text-muted">{{ order()!.createdAt | date:'EEEE, MMMM d, y · h:mm a' }}</p>

              <!-- Progress tracker -->
              <div class="progress-track mt-4">
                @for (step of progressSteps; track step.status; let i = $index) {
                  <div class="prog-step"
                       [class.done]="isStepDone(step.status)"
                       [class.active]="order()!.status === step.status">
                    <div class="prog-dot">{{ isStepDone(step.status) ? '✓' : (i + 1) }}</div>
                    <div class="prog-label">{{ step.label }}</div>
                  </div>
                  @if (i < progressSteps.length - 1) {
                    <div class="prog-line" [class.done]="isStepDone(step.status)"></div>
                  }
                }
              </div>
            </div>

            <!-- ─── LIVE TRACKING MAP ────────────────────────────────── -->
            @if (showMap()) {
              <div class="card mt-4" style="padding: 0; overflow: hidden;">
                <div class="map-card-header">
                  <span class="font-semibold">📍 Live Tracking</span>
                  @if (driverLocation()) {
                    <span class="badge badge-green" style="font-size:11px">
                      <span class="live-dot-sm"></span> Live
                    </span>
                  } @else {
                    <span class="badge badge-gray" style="font-size:11px">Waiting for driver...</span>
                  }
                </div>
                <app-tracking-map
                  [pickup]="{ lat: order()!.pickupLat, lng: order()!.pickupLng, label: order()!.pickupAddress }"
                  [dropoff]="{ lat: order()!.dropoffLat, lng: order()!.dropoffLng, label: order()!.dropoffAddress }"
                  [driverLocation]="driverLocation()"
                  [height]="380"
                />
              </div>
            } @else {
              <!-- Static route card when driver not yet matched -->
              <div class="card mt-4">
                <div class="map-placeholder">
                  <div class="mp-icon">🗺️</div>
                  <p>Map will appear once a driver is matched</p>
                  <div class="mp-route">
                    <div class="mp-point"><span class="dot-g">●</span> {{ order()!.pickupAddress }}</div>
                    <div class="mp-arrow">↓ {{ order()!.estimatedDistanceKm | number:'1.0-1' }} km</div>
                    <div class="mp-point"><span class="dot-r">●</span> {{ order()!.dropoffAddress }}</div>
                  </div>
                </div>
              </div>
            }

            <!-- Delivery Details -->
            <div class="card mt-4">
              <h3 class="section-title">Delivery Details</h3>
              <div class="detail-grid">
                <div class="detail-item">
                  <span class="detail-label">Material</span>
                  <span>{{ materialLabel(order()!.materialType) }}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Quantity</span>
                  <span>{{ order()!.quantity }} {{ order()!.unit }}</span>
                </div>
                <div class="detail-item">
                  <span class="detail-label">Pricing</span>
                  <span>{{ order()!.pricingModel }}</span>
                </div>
                @if (order()!.acceptedPrice) {
                  <div class="detail-item">
                    <span class="detail-label">Price</span>
                    <strong class="price">\${{ order()!.acceptedPrice | number:'1.2-2' }}</strong>
                  </div>
                }
                @if (order()!.estimatedDistanceKm) {
                  <div class="detail-item">
                    <span class="detail-label">Distance</span>
                    <span>{{ order()!.estimatedDistanceKm | number:'1.0-1' }} km</span>
                  </div>
                }
                @if (order()!.isMultiTrip) {
                  <div class="detail-item">
                    <span class="detail-label">Trips</span>
                    <span>{{ order()!.tripCount }} trips</span>
                  </div>
                }
              </div>

              @if (order()!.materialNotes) {
                <div class="mt-3 text-sm text-muted">
                  📝 {{ order()!.materialNotes }}
                </div>
              }

              <hr class="divider" />

              <div class="route-display">
                <div class="route-stop">
                  <div class="stop-icon">📍</div>
                  <div>
                    <div class="stop-label">Pickup</div>
                    <div>{{ order()!.pickupAddress }}</div>
                  </div>
                </div>
                <div class="route-connector"></div>
                <div class="route-stop">
                  <div class="stop-icon">🏁</div>
                  <div>
                    <div class="stop-label">Drop-Off</div>
                    <div>{{ order()!.dropoffAddress }}</div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Driver info (if matched) -->
            @if (order()!.driver) {
              <div class="card mt-4">
                <h3 class="section-title">Your Driver</h3>
                <div class="driver-info">
                  <div class="avatar">{{ driverInitial() }}</div>
                  <div class="flex-1">
                    <div class="font-semibold">{{ order()!.driver!.user?.name }}</div>
                    <div class="text-sm text-muted">
                      {{ order()!.driver!.truckType }} · {{ order()!.driver!.capacityTons }}t
                    </div>
                    <div class="rating">⭐ {{ order()!.driver!.rating?.toFixed(1) || 'New' }}</div>
                  </div>
                  @if (driverLocation()) {
                    <div class="live-badge">
                      <span class="live-dot-sm"></span>
                      Live
                    </div>
                  }
                </div>

                <!-- ETA strip -->
                @if (driverLocation()) {
                  <div class="eta-strip mt-3">
                    <span>🕐 Updating location in real time</span>
                    <span class="text-xs text-muted">
                      Last: {{ driverLocation()!.lat | number:'1.4-4' }},
                      {{ driverLocation()!.lng | number:'1.4-4' }}
                    </span>
                  </div>
                }

                <!-- Chat -->
                <div class="chat-section mt-4">
                  <div class="chat-header">💬 Chat with driver</div>
                  <div class="chat-messages" #chatBox>
                    @for (m of chatMessages(); track m.timestamp) {
                      <div class="chat-msg" [class.mine]="m.role === 'CUSTOMER'">
                        <span class="chat-text">{{ m.message }}</span>
                        <span class="chat-time">{{ m.timestamp | date:'HH:mm' }}</span>
                      </div>
                    }
                    @if (chatMessages().length === 0) {
                      <div class="text-xs text-muted text-center" style="padding:16px">
                        No messages yet
                      </div>
                    }
                  </div>
                  <div class="chat-input">
                    <input
                      class="form-control"
                      [(ngModel)]="chatMsg"
                      placeholder="Message driver..."
                      (keyup.enter)="sendChat()"
                    />
                    <button class="btn btn-primary btn-sm" (click)="sendChat()">Send</button>
                  </div>
                </div>
              </div>
            }

            <!-- Proof of Delivery -->
            @if (order()!.deliveryPhotoUrl || order()!.deliveryNotes) {
              <div class="card mt-4">
                <h3 class="section-title">📸 Proof of Delivery</h3>
                @if (order()!.deliveryPhotoUrl) {
                  <img [src]="order()!.deliveryPhotoUrl" alt="Delivery" class="delivery-photo" />
                }
                @if (order()!.deliveryNotes) {
                  <p class="text-sm mt-2">{{ order()!.deliveryNotes }}</p>
                }
                @if (order()!.deliveredAt) {
                  <p class="text-xs text-muted mt-1">
                    Delivered at {{ order()!.deliveredAt | date:'h:mm a, MMM d' }}
                  </p>
                }
                @if (order()!.status === 'DELIVERED') {
                  <button class="btn btn-primary btn-full mt-4" (click)="confirmDelivery()">
                    ✅ Confirm Delivery Complete
                  </button>
                }
              </div>
            }

            <!-- Cancel -->
            @if (['PENDING','BIDDING','MATCHED'].includes(order()!.status)) {
              <div class="card mt-4">
                <button class="btn btn-danger btn-full" (click)="cancelOrder()">
                  Cancel Order
                </button>
              </div>
            }
          </div>

          <!-- ═══ RIGHT COLUMN ══════════════════════════════════════════ -->

          <!-- Bids panel (bidding model, open orders) -->
          @if (order()!.pricingModel === 'BIDDING' &&
               ['PENDING','BIDDING'].includes(order()!.status)) {
            <div class="bids-panel">
              <div class="card">
                <h3 class="section-title">
                  🤝 Driver Bids
                  @if (bids().length > 0) {
                    <span class="badge badge-orange ml-auto">{{ bids().length }}</span>
                  }
                </h3>

                @if (bids().length === 0) {
                  <div class="text-center text-muted" style="padding:40px 0">
                    <div style="font-size:36px;margin-bottom:12px">⏳</div>
                    <div class="font-semibold">Waiting for bids...</div>
                    <div class="text-sm mt-1">Drivers will bid on your job shortly</div>
                  </div>
                } @else {
                  @for (bid of bids(); track bid.id; let i = $index) {
                    <div class="bid-card" [class.best]="i === 0">
                      @if (i === 0) { <div class="best-label">⭐ Best offer</div> }
                      <div class="bid-top">
                        <div class="flex items-center gap-2">
                          <div class="avatar-sm">{{ bid.driver?.name?.[0] || 'D' }}</div>
                          <div>
                            <div class="font-semibold text-sm">{{ bid.driver?.name }}</div>
                            <div class="text-xs text-muted">
                              ⭐ {{ bid.driver?.driverProfile?.rating?.toFixed(1) || 'New' }} ·
                              {{ bid.driver?.driverProfile?.totalTrips || 0 }} trips ·
                              {{ bid.driver?.driverProfile?.truckType }}
                            </div>
                          </div>
                        </div>
                        <div class="bid-amount">\${{ bid.amount | number:'1.2-2' }}</div>
                      </div>
                      @if (bid.etaMinutes) {
                        <div class="text-xs text-muted mt-1">
                          🕐 ETA to pickup: ~{{ bid.etaMinutes }} min
                        </div>
                      }
                      @if (bid.note) {
                        <div class="bid-note">"{{ bid.note }}"</div>
                      }
                      <button
                        class="btn btn-primary btn-full btn-sm mt-3"
                        (click)="acceptBid(bid)"
                      >
                        Accept — \${{ bid.amount | number:'1.2-2' }}
                      </button>
                    </div>
                  }
                }
              </div>
            </div>
          }

        </div>
      }
    </div>
  `,
  styles: [`
    .detail-layout {
      display: grid;
      grid-template-columns: 1fr 320px;
      gap: 24px;
      align-items: start;
    }

    /* Header */
    .badge-lg { font-size: 14px; padding: 6px 16px; }

    /* Progress tracker */
    .progress-track {
      display: flex;
      align-items: center;
      overflow-x: auto;
      gap: 0;
      padding: 8px 0;
    }
    .prog-step {
      display: flex; flex-direction: column; align-items: center;
      gap: 4px; min-width: 56px;
    }
    .prog-dot {
      width: 32px; height: 32px; border-radius: 50%;
      background: var(--border); color: var(--text-muted);
      display: flex; align-items: center; justify-content: center;
      font-size: 12px; font-weight: 700;
    }
    .prog-step.done .prog-dot  { background: var(--success); color: white; }
    .prog-step.active .prog-dot {
      background: var(--primary); color: white;
      animation: pulse-ring 1.5s infinite;
    }
    .prog-label { font-size: 10px; color: var(--text-muted); text-align: center; }
    .prog-line { flex: 1; height: 2px; background: var(--border); min-width: 12px; margin-bottom: 20px; }
    .prog-line.done { background: var(--success); }
    @keyframes pulse-ring {
      0%, 100% { box-shadow: 0 0 0 0 rgba(249,115,22,.4); }
      50%       { box-shadow: 0 0 0 8px rgba(249,115,22,0); }
    }

    /* Map card header */
    .map-card-header {
      display: flex; align-items: center; justify-content: space-between;
      padding: 14px 20px;
      border-bottom: 1px solid var(--border);
      background: white;
    }
    .live-dot-sm {
      display: inline-block;
      width: 6px; height: 6px; border-radius: 50%;
      background: var(--success);
      animation: blink 1s infinite;
      margin-right: 4px;
    }
    @keyframes blink { 0%,100% { opacity:1; } 50% { opacity:0; } }

    /* Map placeholder */
    .map-placeholder {
      text-align: center; padding: 40px 24px; color: var(--text-muted);
    }
    .mp-icon { font-size: 48px; margin-bottom: 12px; }
    .mp-route { margin-top: 16px; text-align: left; display: inline-block; }
    .mp-point { display: flex; align-items: center; gap: 8px; font-size: 13px; padding: 3px 0; }
    .mp-arrow { font-size: 12px; color: var(--text-muted); padding: 2px 0 2px 6px; }
    .dot-g { color: var(--success); font-size: 10px; }
    .dot-r { color: var(--danger); font-size: 10px; }

    /* Detail grid */
    .detail-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .detail-item { display: flex; flex-direction: column; gap: 2px; }
    .detail-label { font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; }
    .price { font-size: 20px; color: var(--primary); }

    /* Route */
    .route-display { display: flex; flex-direction: column; }
    .route-stop { display: flex; align-items: flex-start; gap: 12px; padding: 10px 0; }
    .stop-icon { font-size: 20px; flex-shrink: 0; }
    .stop-label { font-size: 11px; font-weight: 600; color: var(--text-muted); text-transform: uppercase; margin-bottom: 2px; }
    .route-connector { height: 24px; width: 1px; background: var(--border); margin-left: 10px; }

    /* Driver card */
    .driver-info { display: flex; align-items: center; gap: 12px; }
    .avatar {
      width: 44px; height: 44px; border-radius: 50%;
      background: var(--primary-light); color: var(--primary-dark);
      font-size: 18px; font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .avatar-sm {
      width: 32px; height: 32px; border-radius: 50%;
      background: var(--primary-light); color: var(--primary-dark);
      font-size: 13px; font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    .rating { font-size: 13px; margin-top: 2px; }
    .live-badge {
      display: flex; align-items: center; gap: 5px;
      padding: 4px 10px; border-radius: 999px;
      background: #f0fdf4; color: #15803d;
      font-size: 12px; font-weight: 700;
      border: 1px solid #86efac;
      margin-left: auto;
    }
    .eta-strip {
      background: #fff7ed; border: 1px solid #fed7aa;
      border-radius: var(--radius-sm); padding: 8px 12px;
      display: flex; justify-content: space-between; align-items: center;
      font-size: 13px; font-weight: 500; color: var(--primary-dark);
    }

    /* Chat */
    .chat-section { border-top: 1px solid var(--border); padding-top: 14px; }
    .chat-header { font-size: 13px; font-weight: 700; margin-bottom: 10px; }
    .chat-messages {
      max-height: 200px; overflow-y: auto;
      display: flex; flex-direction: column; gap: 8px;
      margin-bottom: 10px;
      padding: 2px 0;
    }
    .chat-msg { display: flex; gap: 6px; align-items: flex-end; max-width: 85%; }
    .chat-msg.mine { flex-direction: row-reverse; align-self: flex-end; }
    .chat-text {
      background: var(--bg); padding: 8px 12px;
      border-radius: var(--radius-sm); font-size: 13px;
      border: 1px solid var(--border);
    }
    .chat-msg.mine .chat-text {
      background: var(--primary); color: white; border-color: var(--primary);
    }
    .chat-time { font-size: 10px; color: var(--text-muted); flex-shrink: 0; padding-bottom: 2px; }
    .chat-input { display: flex; gap: 8px; }

    /* Delivery */
    .delivery-photo { width: 100%; border-radius: var(--radius-sm); }

    /* Bids */
    .bids-panel { }
    .bid-card {
      border: 1px solid var(--border); border-radius: var(--radius-sm);
      padding: 14px; margin-bottom: 12px; position: relative;
    }
    .bid-card.best { border-color: var(--primary); background: #fff7ed; }
    .best-label {
      position: absolute; top: -11px; left: 12px;
      background: var(--primary); color: white;
      font-size: 11px; font-weight: 700;
      padding: 2px 10px; border-radius: 999px;
    }
    .bid-top { display: flex; align-items: center; justify-content: space-between; }
    .bid-amount { font-size: 22px; font-weight: 800; color: var(--primary); }
    .bid-note {
      margin-top: 6px; font-size: 12px; color: var(--text-muted);
      font-style: italic;
    }

    @media (max-width: 900px) {
      .detail-layout { grid-template-columns: 1fr; }
      .detail-grid { grid-template-columns: 1fr; }
      .bids-panel { order: -1; }
    }
  `],
})
export class OrderDetailComponent implements OnInit, OnDestroy {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);
  private socket = inject(SocketService);
  private toast = inject(ToastService);

  navLinks = [
    { path: '/customer', label: 'Dashboard' },
    { path: '/customer/orders', label: 'My Orders' },
  ];

  loading = signal(true);
  order = signal<Order | null>(null);
  bids = signal<Bid[]>([]);
  driverLocation = signal<{ lat: number; lng: number } | null>(null);
  chatMessages = signal<any[]>([]);
  chatMsg = '';

  private subs: Subscription[] = [];

  // Show map once driver is matched and order is active
  showMap = () => {
    const s = this.order()?.status;
    return s && ['MATCHED','EN_ROUTE_PICKUP','AT_PICKUP','IN_TRANSIT','DELIVERED','CONFIRMED'].includes(s);
  };

  progressSteps = [
    { status: 'PENDING',        label: 'Placed' },
    { status: 'MATCHED',        label: 'Matched' },
    { status: 'EN_ROUTE_PICKUP',label: 'En Route' },
    { status: 'IN_TRANSIT',     label: 'In Transit' },
    { status: 'CONFIRMED',      label: 'Done' },
  ];

  readonly statusOrder = [
    'PENDING','BIDDING','MATCHED','EN_ROUTE_PICKUP',
    'AT_PICKUP','IN_TRANSIT','DELIVERED','CONFIRMED',
  ];

  isStepDone(stepStatus: string): boolean {
    const o = this.order();
    if (!o) return false;
    return this.statusOrder.indexOf(o.status) > this.statusOrder.indexOf(stepStatus);
  }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.loadOrder(id);
    this.initSocket(id);
  }

  loadOrder(id: string) {
    this.api.getOrder(id).subscribe({
      next: (o) => {
        this.order.set(o);
        this.loading.set(false);
        if (o.pricingModel === 'BIDDING' && ['PENDING','BIDDING'].includes(o.status)) {
          this.loadBids(id);
        }
      },
      error: () => this.loading.set(false),
    });
  }

  loadBids(orderId: string) {
    this.api.getBidsForOrder(orderId).subscribe({
      next: (b) => this.bids.set(b),
      error: () => {},
    });
  }

  initSocket(orderId: string) {
    this.socket.connect();
    this.socket.watchOrder(orderId);

    this.subs.push(
      // ── Live GPS ──────────────────────────────────────────────────
      this.socket.onLocationUpdate().subscribe((d) => {
        if (d.orderId === orderId) {
          this.driverLocation.set({ lat: d.lat, lng: d.lng });
        }
      }),

      // ── Status changes ────────────────────────────────────────────
      this.socket.onOrderStatus().subscribe((d) => {
        if (d.orderId === orderId) {
          this.order.update((o) => o ? { ...o, status: d.status as any } : o);
          this.toast.info(`Order status: ${STATUS_LABELS[d.status as keyof typeof STATUS_LABELS] || d.status}`);
        }
      }),

      // ── New bid received ──────────────────────────────────────────
      this.socket.onNewBid().subscribe((bid) => {
        this.bids.update((b) => [bid, ...b]);
        this.toast.info(`New bid: $${bid.amount}`);
      }),

      // ── Chat messages ─────────────────────────────────────────────
      this.socket.onChatMessage().subscribe((m) => {
        this.chatMessages.update((msgs) => [...msgs, m]);
      }),
    );
  }

  sendChat() {
    if (!this.chatMsg.trim() || !this.order()) return;
    this.socket.sendChatMessage(this.order()!.id, this.chatMsg);
    this.chatMessages.update((m) => [
      ...m,
      { role: 'CUSTOMER', message: this.chatMsg, timestamp: Date.now() },
    ]);
    this.chatMsg = '';
  }

  acceptBid(bid: Bid) {
    this.api.acceptBid(bid.id, this.order()!.id).subscribe({
      next: () => {
        this.toast.success('Bid accepted! Driver is on the way.');
        this.loadOrder(this.order()!.id);
      },
      error: (e) => this.toast.error(e.error?.message || 'Failed to accept bid'),
    });
  }

  confirmDelivery() {
    this.api.updateOrderStatus(this.order()!.id, 'CONFIRMED').subscribe({
      next: () => {
        this.toast.success('Delivery confirmed! Thank you.');
        this.loadOrder(this.order()!.id);
      },
      error: (e) => this.toast.error(e.error?.message || 'Error'),
    });
  }

  cancelOrder() {
    if (!confirm('Cancel this order?')) return;
    this.api.cancelOrder(this.order()!.id).subscribe({
      next: () => { this.toast.info('Order cancelled'); this.loadOrder(this.order()!.id); },
      error: (e) => this.toast.error(e.error?.message || 'Cannot cancel'),
    });
  }

  statusLabel(s: any) { return STATUS_LABELS[s as keyof typeof STATUS_LABELS] || s; }
  statusColor(s: any) { return STATUS_COLORS[s as keyof typeof STATUS_COLORS] || 'badge-gray'; }
  materialLabel(m: string) { return MATERIAL_LABELS[m as keyof typeof MATERIAL_LABELS] || m; }
  driverInitial() { return (this.order()?.driver?.user?.name || 'D')[0].toUpperCase(); }

  ngOnDestroy() {
    this.subs.forEach((s) => s.unsubscribe());
    if (this.order()) this.socket.unwatchOrder(this.order()!.id);
  }
}
