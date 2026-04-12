import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../services/api.service';
import { ToastService } from '../../../services/toast.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';

@Component({
  selector: 'app-pricing',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent],
  template: `
    <app-navbar [links]="navLinks" brandLink="/admin" />

    <div class="page container">
      <h1 class="page-title">💲 Pricing Zones</h1>
      <p class="page-subtitle">Configure surge multipliers for high-demand areas</p>

      <div class="pricing-layout">
        <!-- Zone list -->
        <div class="zones-list">
          @if (loading()) {
            <div class="text-center" style="padding:48px"><div class="spinner" style="width:32px;height:32px;margin:0 auto"></div></div>
          } @else if (zones().length === 0) {
            <div class="empty-state card">
              <div class="empty-icon">🗺️</div>
              <div class="empty-title">No pricing zones</div>
              <div class="empty-desc">Create zones to apply surge pricing in high-demand areas</div>
            </div>
          } @else {
            @for (z of zones(); track z.id) {
              <div class="zone-card card">
                <div class="zone-header">
                  <div>
                    <div class="font-semibold">{{ z.name }}</div>
                    @if (z.description) { <div class="text-sm text-muted">{{ z.description }}</div> }
                  </div>
                  <div class="surge-badge" [class.surge-high]="z.surgeMultiplier > 1.5" [class.surge-med]="z.surgeMultiplier > 1">
                    {{ z.surgeMultiplier }}x
                  </div>
                </div>
                <div class="zone-info">
                  <span class="text-xs text-muted">📍 {{ z.centerLat | number:'1.2-2' }}, {{ z.centerLng | number:'1.2-2' }}</span>
                  <span class="text-xs text-muted">Radius: {{ z.radiusKm }} km</span>
                  <span class="badge" [class.badge-green]="z.isActive" [class.badge-gray]="!z.isActive">{{ z.isActive ? 'Active' : 'Inactive' }}</span>
                </div>
              </div>
            }
          }
        </div>

        <!-- Create/Edit zone -->
        <div class="card">
          <h3 class="section-title">{{ editMode ? 'Edit Zone' : 'New Pricing Zone' }}</h3>
          <div class="form-group">
            <label class="form-label">Zone Name *</label>
            <input type="text" class="form-control" [(ngModel)]="form.name" placeholder="Downtown Construction Hub" />
          </div>
          <div class="form-group">
            <label class="form-label">Description</label>
            <input type="text" class="form-control" [(ngModel)]="form.description" placeholder="High demand area during rush hours" />
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Center Latitude *</label>
              <input type="number" class="form-control" [(ngModel)]="form.centerLat" placeholder="40.7128" step="0.0001" />
            </div>
            <div class="form-group">
              <label class="form-label">Center Longitude *</label>
              <input type="number" class="form-control" [(ngModel)]="form.centerLng" placeholder="-74.0060" step="0.0001" />
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label">Radius (km) *</label>
              <input type="number" class="form-control" [(ngModel)]="form.radiusKm" placeholder="10" />
            </div>
            <div class="form-group">
              <label class="form-label">Surge Multiplier *</label>
              <input type="number" class="form-control" [(ngModel)]="form.surgeMultiplier" placeholder="1.5" step="0.1" min="1" max="5" />
              <div class="text-xs text-muted mt-1">1.0 = no surge · 2.0 = double price</div>
            </div>
          </div>
          <div class="form-group">
            <label class="check-label">
              <input type="checkbox" [(ngModel)]="form.isActive" />
              Zone is active
            </label>
          </div>
          <div class="form-actions">
            @if (editMode) {
              <button class="btn btn-ghost" (click)="resetForm()">Cancel</button>
            }
            <button class="btn btn-primary" (click)="save()" [disabled]="saving()">
              @if (saving()) { <span class="spinner"></span> }
              {{ editMode ? 'Update Zone' : 'Create Zone' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .pricing-layout { display: grid; grid-template-columns: 1fr 380px; gap: 24px; align-items: start; }
    .zones-list { display: flex; flex-direction: column; gap: 12px; }
    .zone-card { }
    .zone-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
    .surge-badge { font-size: 20px; font-weight: 900; color: var(--text-muted); }
    .surge-med { color: var(--warning); }
    .surge-high { color: var(--danger); }
    .zone-info { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .check-label { display: flex; align-items: center; gap: 8px; cursor: pointer; font-size: 14px; }
    .form-actions { display: flex; gap: 12px; justify-content: flex-end; margin-top: 8px; }
    @media (max-width: 900px) { .pricing-layout { grid-template-columns: 1fr; } .form-row { grid-template-columns: 1fr; } }
  `],
})
export class PricingComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);
  navLinks = [
    { path: '/admin', label: 'Dashboard' },
    { path: '/admin/fleet', label: 'Fleet' },
    { path: '/admin/orders', label: 'Orders' },
    { path: '/admin/pricing', label: 'Pricing' },
  ];
  loading = signal(true);
  saving = signal(false);
  zones = signal<any[]>([]);
  editMode = false;
  form: any = { name: '', description: '', centerLat: null, centerLng: null, radiusKm: 10, surgeMultiplier: 1.5, isActive: true };

  ngOnInit() { this.loadZones(); }

  loadZones() {
    this.loading.set(true);
    this.api.getPricingZones().subscribe({
      next: (z) => { this.zones.set(z); this.loading.set(false); },
      error: () => this.loading.set(false),
    });
  }

  save() {
    if (!this.form.name || !this.form.centerLat || !this.form.centerLng) {
      this.toast.error('Fill in all required fields'); return;
    }
    this.saving.set(true);
    this.api.upsertPricingZone(this.form).subscribe({
      next: () => {
        this.toast.success(this.editMode ? 'Zone updated!' : 'Zone created!');
        this.resetForm();
        this.loadZones();
        this.saving.set(false);
      },
      error: (e) => { this.toast.error(e.error?.message || 'Failed'); this.saving.set(false); },
    });
  }

  resetForm() {
    this.editMode = false;
    this.form = { name: '', description: '', centerLat: null, centerLng: null, radiusKm: 10, surgeMultiplier: 1.5, isActive: true };
  }
}
