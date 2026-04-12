import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../services/api.service';
import { ToastService } from '../../../services/toast.service';
import { NavbarComponent } from '../../shared/navbar/navbar.component';
import { TRUCK_LABELS } from '../../../models';

@Component({
  selector: 'app-driver-profile',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent],
  template: `
    <app-navbar [links]="navLinks" brandLink="/driver" />

    <div class="page container">
      <h1 class="page-title">Driver Profile</h1>
      <p class="page-subtitle">Update your vehicle information and preferences</p>

      @if (loading()) {
        <div class="text-center" style="padding:48px"><div class="spinner" style="width:32px;height:32px;margin:0 auto"></div></div>
      } @else {
        <div class="profile-layout">
          <div class="card">
            <h3 class="section-title">Vehicle Information</h3>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Truck Type</label>
                <select class="form-control" [(ngModel)]="form.truckType">
                  @for (t of truckTypes; track t.value) {
                    <option [value]="t.value">{{ t.label }}</option>
                  }
                </select>
              </div>
              <div class="form-group">
                <label class="form-label">Capacity (tons)</label>
                <input type="number" class="form-control" [(ngModel)]="form.capacityTons" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">Vehicle Make & Model</label>
                <input type="text" class="form-control" [(ngModel)]="form.vehicleModel" placeholder="e.g. Kenworth T880" />
              </div>
              <div class="form-group">
                <label class="form-label">Vehicle Year</label>
                <input type="number" class="form-control" [(ngModel)]="form.vehicleYear" placeholder="2020" />
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label">License Plate</label>
                <input type="text" class="form-control" [(ngModel)]="form.plateNumber" placeholder="ABC-1234" />
              </div>
              <div class="form-group">
                <label class="form-label">CDL License Number</label>
                <input type="text" class="form-control" [(ngModel)]="form.licenseNumber" placeholder="DL12345678" />
              </div>
            </div>
            <div class="form-group">
              <label class="form-label">Service Radius (km)</label>
              <input type="number" class="form-control" [(ngModel)]="form.serviceRadiusKm" />
            </div>
            <button class="btn btn-primary" (click)="save()" [disabled]="saving()">
              @if (saving()) { <span class="spinner"></span> } Save Changes
            </button>
          </div>

          <div class="side-info">
            <div class="card">
              <h3 class="section-title">Verification Status</h3>
              @if (profile()?.isVerified) {
                <div class="verified-badge">
                  <span style="font-size:32px">✅</span>
                  <div>
                    <div class="font-semibold">Verified Driver</div>
                    <div class="text-sm text-muted">You can accept all job types</div>
                  </div>
                </div>
              } @else {
                <div class="pending-badge">
                  <span style="font-size:32px">⏳</span>
                  <div>
                    <div class="font-semibold">Pending Verification</div>
                    <div class="text-sm text-muted">Admin will review your profile</div>
                  </div>
                </div>
              }
            </div>

            <div class="card mt-4">
              <h3 class="section-title">Performance</h3>
              <div class="perf-stat"><span>Rating</span><strong>⭐ {{ profile()?.rating?.toFixed(1) || 'N/A' }}</strong></div>
              <div class="perf-stat"><span>Total Trips</span><strong>{{ profile()?.totalTrips || 0 }}</strong></div>
              <div class="perf-stat"><span>Total Earned</span><strong>\${{ profile()?.totalEarningsUsd?.toFixed(2) || '0.00' }}</strong></div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .profile-layout { display: grid; grid-template-columns: 1fr 280px; gap: 24px; }
    .form-row { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    .verified-badge, .pending-badge { display: flex; align-items: center; gap: 12px; }
    .perf-stat { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border); font-size: 14px; }
    .perf-stat:last-child { border-bottom: none; }
    @media (max-width: 900px) { .profile-layout { grid-template-columns: 1fr; } .form-row { grid-template-columns: 1fr; } }
  `],
})
export class DriverProfileComponent implements OnInit {
  private api = inject(ApiService);
  private toast = inject(ToastService);

  navLinks = [
    { path: '/driver', label: 'Jobs' },
    { path: '/driver/earnings', label: 'Earnings' },
    { path: '/driver/profile', label: 'Profile' },
  ];

  loading = signal(true);
  saving = signal(false);
  profile = signal<any>(null);
  form: any = {};
  truckTypes = Object.entries(TRUCK_LABELS).map(([value, label]) => ({ value, label }));

  ngOnInit() {
    this.api.getDriverProfile().subscribe({
      next: (p: any) => {
        this.profile.set(p);
        this.form = {
          truckType: p.truckType, capacityTons: p.capacityTons,
          vehicleModel: p.vehicleModel, vehicleYear: p.vehicleYear,
          plateNumber: p.plateNumber, licenseNumber: p.licenseNumber,
          serviceRadiusKm: p.serviceRadiusKm,
        };
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  save() {
    this.saving.set(true);
    this.api.updateDriverProfile(this.form).subscribe({
      next: () => { this.toast.success('Profile saved!'); this.saving.set(false); },
      error: (e) => { this.toast.error(e.error?.message || 'Failed'); this.saving.set(false); },
    });
  }
}
