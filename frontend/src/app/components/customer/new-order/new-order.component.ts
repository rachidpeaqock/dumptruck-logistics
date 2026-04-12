import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { ToastService } from '../../../services/toast.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { MATERIAL_LABELS, PriceEstimate } from '../../../models';

@Component({
  selector: 'app-new-order',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar [links]="navLinks" brandLink="/customer" />

    <div class="page container">
      <h1 class="page-title">🚛 Request a Truck</h1>
      <p class="page-subtitle">Tell us what you need hauled and where</p>

      <div class="order-form-layout">
        <div class="order-form card">

          <!-- Step 1: Material -->
          <div class="step-section">
            <div class="step-header"><span class="step-num">1</span> Material Details</div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Material Type *</label>
                <select class="form-control" [(ngModel)]="form.materialType" (change)="onFormChange()">
                  <option value="">— Select material —</option>
                  @for (m of materials; track m.value) {
                    <option [value]="m.value">{{ m.label }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Quantity *</label>
                <div class="qty-row">
                  <input type="number" class="form-control" [(ngModel)]="form.quantity" min="0.1" step="0.5" placeholder="0" (input)="onFormChange()" />
                  <select class="form-control unit-select" [(ngModel)]="form.unit" (change)="onFormChange()">
                    <option value="TONS">Tons</option>
                    <option value="CUBIC_METERS">m³</option>
                    <option value="LOADS">Loads</option>
                  </select>
                </div>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Notes (optional)</label>
              <input type="text" class="form-control" [(ngModel)]="form.materialNotes" placeholder="e.g. clean fill, no oversized rocks" />
            </div>
          </div>

          <!-- Step 2: Locations -->
          <div class="step-section">
            <div class="step-header"><span class="step-num">2</span> Pickup & Drop-Off</div>
            <div class="form-group">
              <label class="form-label">Pickup Address *</label>
              <input type="text" class="form-control" [(ngModel)]="form.pickupAddress" placeholder="123 Quarry Rd, Springfield" (input)="onFormChange()" />
              <div class="coords-hint text-xs text-muted mt-1">
                Coordinates (for demo):
                <span class="coord-btn" (click)="setPickupCoords(40.7128, -74.006)">New York</span>
                <span class="coord-btn" (click)="setPickupCoords(34.0522, -118.2437)">LA</span>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Drop-Off Address *</label>
              <input type="text" class="form-control" [(ngModel)]="form.dropoffAddress" placeholder="456 Construction Site Ave" (input)="onFormChange()" />
              <div class="coords-hint text-xs text-muted mt-1">
                Coordinates:
                <span class="coord-btn" (click)="setDropoffCoords(40.7589, -73.9851)">Midtown</span>
                <span class="coord-btn" (click)="setDropoffCoords(34.0195, -118.4912)">Santa Monica</span>
              </div>
            </div>
          </div>

          <!-- Step 3: Pricing & Schedule -->
          <div class="step-section">
            <div class="step-header"><span class="step-num">3</span> Pricing & Schedule</div>
            <div class="pricing-models">
              <button
                class="pricing-btn"
                [class.active]="form.pricingModel === 'FIXED'"
                (click)="form.pricingModel = 'FIXED'"
              >
                <strong>⚡ Fixed Price</strong>
                <p>Platform calculates price, match instantly</p>
              </button>
              <button
                class="pricing-btn"
                [class.active]="form.pricingModel === 'BIDDING'"
                (click)="form.pricingModel = 'BIDDING'"
              >
                <strong>🤝 Bidding</strong>
                <p>Set a budget, drivers bid on your job</p>
              </button>
            </div>

            @if (form.pricingModel === 'BIDDING') {
              <div class="form-group mt-4">
                <label class="form-label">Your Budget (USD)</label>
                <input type="number" class="form-control" [(ngModel)]="form.budgetAmount" placeholder="500" />
              </div>
            }

            <div class="form-row mt-4">
              <div class="form-group">
                <label class="form-label">Schedule</label>
                <select class="form-control" [(ngModel)]="scheduleType">
                  <option value="now">Immediate</option>
                  <option value="later">Scheduled</option>
                </select>
              </div>
              @if (scheduleType === 'later') {
                <div class="form-group">
                  <label class="form-label">Date & Time</label>
                  <input type="datetime-local" class="form-control" [(ngModel)]="form.scheduledFor" />
                </div>
              }
            </div>

            <div class="form-group">
              <label class="check-label">
                <input type="checkbox" [(ngModel)]="form.isMultiTrip" (change)="onMultiTripChange()" />
                Multi-trip order (large project)
              </label>
              @if (form.isMultiTrip) {
                <div class="mt-2">
                  <label class="form-label">Number of trips</label>
                  <input type="number" class="form-control" [(ngModel)]="form.tripCount" min="2" max="50" />
                </div>
              }
            </div>
          </div>

          <button
            class="btn btn-primary btn-full btn-lg"
            (click)="submitOrder()"
            [disabled]="submitting() || !isValid()"
          >
            @if (submitting()) { <span class="spinner"></span> Placing order... }
            @else { 🚛 Place Order }
          </button>
        </div>

        <!-- Price Estimate -->
        <div class="estimate-sidebar">
          <div class="card estimate-card">
            <h3 style="margin-bottom:16px">💰 Price Estimate</h3>
            @if (estimate()) {
              <div class="estimate-price">
                \${{ estimate()!.estimatedPrice | number:'1.2-2' }}
              </div>
              <div class="estimate-breakdown">
                <div class="est-row"><span>Distance</span><span>{{ estimate()!.distanceKm }} km</span></div>
                <div class="est-row"><span>Distance cost</span><span>\${{ estimate()!.breakdown.distanceCost }}</span></div>
                <div class="est-row"><span>Load cost</span><span>\${{ estimate()!.breakdown.loadCost }}</span></div>
                <div class="est-row commission"><span>Platform fee (15%)</span><span>\${{ estimate()!.breakdown.platformFee }}</span></div>
              </div>
              <p class="est-note text-xs text-muted">* Estimate for fixed pricing. Bids may vary.</p>
            } @else {
              <div class="est-placeholder">
                <div class="est-icon">📍</div>
                <p>Fill in material and locations to see a price estimate</p>
              </div>
            }
          </div>

          <div class="card" style="margin-top:16px; padding: 20px">
            <h4 style="margin-bottom:12px; font-size:14px">🏗️ Materials accepted</h4>
            <div class="material-chips">
              @for (m of materials.slice(0,6); track m.value) {
                <span class="chip">{{ m.label }}</span>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .order-form-layout {
      display: grid; grid-template-columns: 1fr 320px; gap: 24px; align-items: start;
    }
    .step-section { margin-bottom: 28px; padding-bottom: 28px; border-bottom: 1px solid var(--border); }
    .step-section:last-of-type { border-bottom: none; margin-bottom: 20px; }
    .step-header {
      display: flex; align-items: center; gap: 10px;
      font-size: 16px; font-weight: 700; margin-bottom: 16px;
    }
    .step-num {
      width: 28px; height: 28px; border-radius: 50%;
      background: var(--primary); color: white; font-size: 13px; font-weight: 800;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .qty-row { display: flex; gap: 8px; }
    .unit-select { width: 120px; flex-shrink: 0; }
    .pricing-models { display: flex; gap: 12px; }
    .pricing-btn {
      flex: 1; border: 2px solid var(--border); border-radius: var(--radius); padding: 16px;
      background: white; cursor: pointer; text-align: left; transition: all 0.15s;
    }
    .pricing-btn.active { border-color: var(--primary); background: #fff7ed; }
    .pricing-btn strong { display: block; font-size: 14px; margin-bottom: 4px; }
    .pricing-btn p { font-size: 12px; color: var(--text-muted); margin: 0; }
    .check-label { display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 14px; }
    .coords-hint { margin-top: 4px; }
    .coord-btn {
      display: inline-block; padding: 2px 8px; margin-left: 4px;
      background: var(--border); border-radius: 4px; cursor: pointer; font-size: 11px;
    }
    .coord-btn:hover { background: var(--primary-light); }

    .estimate-card { padding: 24px; }
    .estimate-price { font-size: 42px; font-weight: 900; color: var(--primary); text-align: center; margin-bottom: 16px; }
    .estimate-breakdown { font-size: 13px; }
    .est-row { display: flex; justify-content: space-between; padding: 6px 0; border-bottom: 1px solid var(--border); }
    .commission { color: var(--text-muted); }
    .est-note { margin-top: 12px; }
    .est-placeholder { text-align: center; padding: 32px 16px; }
    .est-icon { font-size: 36px; margin-bottom: 12px; }
    .est-placeholder p { font-size: 13px; color: var(--text-muted); }
    .material-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip { padding: 4px 10px; background: var(--bg); border: 1px solid var(--border); border-radius: 999px; font-size: 12px; }

    @media (max-width: 900px) {
      .order-form-layout { grid-template-columns: 1fr; }
      .estimate-sidebar { order: -1; }
      .form-row { grid-template-columns: 1fr; }
      .pricing-models { flex-direction: column; }
    }
  `],
})
export class NewOrderComponent {
  private api = inject(ApiService);
  private router = inject(Router);
  private toast = inject(ToastService);

  navLinks = [
    { path: '/customer', label: 'Dashboard' },
    { path: '/customer/orders', label: 'My Orders' },
    { path: '/customer/new-order', label: 'New Order' },
  ];

  submitting = signal(false);
  estimate = signal<PriceEstimate | null>(null);
  scheduleType = 'now';

  form = {
    materialType: '',
    quantity: null as number | null,
    unit: 'TONS',
    materialNotes: '',
    pickupAddress: '',
    pickupLat: 40.7128,
    pickupLng: -74.006,
    dropoffAddress: '',
    dropoffLat: 40.7589,
    dropoffLng: -73.9851,
    pricingModel: 'FIXED' as 'FIXED' | 'BIDDING',
    budgetAmount: null as number | null,
    scheduledFor: '',
    isMultiTrip: false,
    tripCount: 2,
  };

  materials = Object.entries(MATERIAL_LABELS).map(([value, label]) => ({ value, label }));

  setPickupCoords(lat: number, lng: number) { this.form.pickupLat = lat; this.form.pickupLng = lng; this.onFormChange(); }
  setDropoffCoords(lat: number, lng: number) { this.form.dropoffLat = lat; this.form.dropoffLng = lng; this.onFormChange(); }
  onMultiTripChange() { if (!this.form.isMultiTrip) this.form.tripCount = 2; }

  isValid() {
    return this.form.materialType && this.form.quantity && this.form.pickupAddress && this.form.dropoffAddress;
  }

  private estimateTimer: any;
  onFormChange() {
    clearTimeout(this.estimateTimer);
    if (!this.form.materialType || !this.form.quantity) return;
    this.estimateTimer = setTimeout(() => this.fetchEstimate(), 500);
  }

  fetchEstimate() {
    this.api.getEstimate({
      materialType: this.form.materialType,
      quantity: this.form.quantity,
      unit: this.form.unit,
      pickupLat: this.form.pickupLat,
      pickupLng: this.form.pickupLng,
      dropoffLat: this.form.dropoffLat,
      dropoffLng: this.form.dropoffLng,
      pricingModel: this.form.pricingModel,
    }).subscribe({ next: (e) => this.estimate.set(e), error: () => {} });
  }

  submitOrder() {
    if (!this.isValid()) return;
    this.submitting.set(true);
    const payload: any = {
      materialType: this.form.materialType,
      quantity: this.form.quantity,
      unit: this.form.unit,
      materialNotes: this.form.materialNotes || undefined,
      pickupAddress: this.form.pickupAddress,
      pickupLat: this.form.pickupLat,
      pickupLng: this.form.pickupLng,
      dropoffAddress: this.form.dropoffAddress,
      dropoffLat: this.form.dropoffLat,
      dropoffLng: this.form.dropoffLng,
      pricingModel: this.form.pricingModel,
      isMultiTrip: this.form.isMultiTrip,
      tripCount: this.form.tripCount,
    };
    if (this.form.pricingModel === 'BIDDING' && this.form.budgetAmount) payload.budgetAmount = this.form.budgetAmount;
    if (this.scheduleType === 'later' && this.form.scheduledFor) payload.scheduledFor = this.form.scheduledFor;

    this.api.createOrder(payload).subscribe({
      next: (order) => {
        this.toast.success('Order placed! Matching you with a driver...');
        this.router.navigate(['/customer/orders', order.id]);
      },
      error: (e) => {
        this.toast.error(e.error?.message || 'Failed to place order');
        this.submitting.set(false);
      },
    });
  }
}
